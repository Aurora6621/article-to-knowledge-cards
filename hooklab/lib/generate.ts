import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropicClient, getModel } from "./anthropic";
import { CARD_TIMEOUT_MS, EFFORT, MAX_TOKENS } from "./config";
import { getLengthRange } from "./platforms";
import {
  buildJsonInstruction,
  buildSystemPrompt,
  buildUserPrompt,
} from "./prompt";
import { hookCardModelSchema, type HookCardModel } from "./schema";
import { getStyle } from "./styles";
import { countUnits } from "./text";
import type { GenerationBrief, HookCard, StyleId } from "./types";

export type GenerateErrorCode =
  | "INVALID_API_KEY"
  | "RATE_LIMITED"
  | "MODEL_ERROR"
  | "INVALID_OUTPUT"
  | "TIMEOUT";

export class CardGenerationError extends Error {
  constructor(
    public readonly code: GenerateErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "CardGenerationError";
  }
}

export interface GenerateOneInput extends GenerationBrief {
  styleId: StyleId;
  avoid?: string[];
}

export interface GenerateMessageBody {
  model: string;
  max_tokens: number;
  system: Array<{
    type: "text";
    text: string;
    cache_control: { type: "ephemeral" };
  }>;
  messages: Array<{ role: "user"; content: string }>;
  output_config: { effort: "low"; format: unknown };
}

export interface GenerateTextBody {
  model: string;
  max_tokens: number;
  system: Array<{
    type: "text";
    text: string;
    cache_control: { type: "ephemeral" };
  }>;
  messages: Array<{ role: "user"; content: string }>;
}

export interface GenerateClient {
  messages: {
    parse?: (
      body: GenerateMessageBody,
      options?: { signal?: AbortSignal },
    ) => Promise<{ parsed_output: HookCardModel | null }>;
    create?: (
      body: GenerateTextBody,
      options?: { signal?: AbortSignal },
    ) => Promise<{ content: Array<{ type: string; text?: string }> }>;
  };
}

export interface GenerateOneDeps {
  client?: GenerateClient;
  sleep?: (ms: number) => Promise<void>;
  signal?: AbortSignal;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function classify(error: unknown): GenerateErrorCode {
  if (error instanceof CardGenerationError) return error.code;
  const status = (error as { status?: number } | undefined)?.status;
  if (status === 401) return "INVALID_API_KEY";
  if (status === 429 || status === 529) return "RATE_LIMITED";
  if (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return "TIMEOUT";
  }
  return "MODEL_ERROR";
}

function isOverLength(input: GenerateOneInput, hook: string): boolean {
  const [, max] = getLengthRange(input.platform, input.language);
  return countUnits(hook, input.language) > max * 1.3;
}

export function usesStructuredOutput(): boolean {
  const override = process.env.HOOKLAB_STRUCTURED_OUTPUT?.trim().toLowerCase();
  if (override === "on" || override === "true") return true;
  if (override === "off" || override === "false") return false;

  const baseUrl = process.env.ANTHROPIC_BASE_URL?.trim();
  return !baseUrl || baseUrl.includes("api.anthropic.com");
}

function extractJsonObject(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const source = fenced?.[1] ?? text;
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  return source.slice(start, end + 1);
}

export function parseTextOutput(
  content: Array<{ type: string; text?: string }>,
): HookCardModel | null {
  const text = content
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text ?? "")
    .join("\n")
    .trim();
  if (!text) return null;

  const candidate = extractJsonObject(text);
  if (!candidate) return null;

  try {
    const parsed = hookCardModelSchema.safeParse(JSON.parse(candidate));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function toCard(
  parsed: HookCardModel,
  input: GenerateOneInput,
  styleName: string,
): HookCard {
  return {
    id: crypto.randomUUID(),
    styleId: input.styleId,
    styleName,
    text: parsed.hook.trim(),
    score: parsed.score,
    reason: parsed.reason.trim(),
    language: input.language,
    platform: input.platform,
    contentType: input.contentType,
    topic: input.topic.trim(),
    createdAt: Date.now(),
  };
}

export async function generateOne(
  input: GenerateOneInput,
  deps: GenerateOneDeps = {},
): Promise<HookCard> {
  const style = getStyle(input.styleId);
  const structured = usesStructuredOutput();
  const basePrompt = buildUserPrompt({ ...input, style });
  const prompt = structured
    ? basePrompt
    : `${basePrompt}\n\n${buildJsonInstruction()}`;
  const client =
    deps.client ?? (getAnthropicClient() as unknown as GenerateClient);
  const sleep = deps.sleep ?? defaultSleep;
  const timeoutSignal = AbortSignal.timeout(CARD_TIMEOUT_MS);
  const signal = deps.signal
    ? AbortSignal.any([timeoutSignal, deps.signal])
    : timeoutSignal;

  if (deps.signal?.aborted) {
    throw new CardGenerationError("TIMEOUT", "请求已中止");
  }

  let attempt = 0;

  while (true) {
    attempt += 1;
    try {
      const system: GenerateTextBody["system"] = [
        {
          type: "text",
          text: buildSystemPrompt(),
          cache_control: { type: "ephemeral" },
        },
      ];
      const messages: GenerateTextBody["messages"] = [
        { role: "user", content: prompt },
      ];

      let parsed: HookCardModel | null;

      // Call through the resource object: the SDK methods depend on `this`.
      const api = client.messages;

      if (structured) {
        if (!api.parse) {
          throw new CardGenerationError(
            "MODEL_ERROR",
            "客户端不支持结构化输出",
          );
        }

        const body: GenerateMessageBody = {
          model: getModel(),
          max_tokens: MAX_TOKENS,
          system,
          messages,
          output_config: {
            effort: EFFORT,
            format: zodOutputFormat(hookCardModelSchema),
          },
        };

        const response = await api.parse(body, { signal });
        parsed = response.parsed_output;
      } else {
        if (!api.create) {
          throw new CardGenerationError(
            "MODEL_ERROR",
            "客户端不支持文本输出",
          );
        }

        const body: GenerateTextBody = {
          model: getModel(),
          max_tokens: MAX_TOKENS,
          system,
          messages,
        };

        const response = await api.create(body, { signal });
        parsed = parseTextOutput(response.content);
      }

      if (!parsed) {
        if (attempt < 2) continue;
        throw new CardGenerationError(
          "INVALID_OUTPUT",
          "模型没有返回可用的结果",
        );
      }

      if (isOverLength(input, parsed.hook)) {
        throw new CardGenerationError(
          "INVALID_OUTPUT",
          "输出长度不符合要求",
        );
      }

      return toCard(parsed, input, style.name);
    } catch (error) {
      const code: GenerateErrorCode = signal.aborted
        ? "TIMEOUT"
        : classify(error);
      const status = (error as { status?: number } | undefined)?.status;
      const retryable =
        (code === "RATE_LIMITED" && attempt < 3) ||
        ((code === "MODEL_ERROR" || code === "INVALID_OUTPUT") &&
          attempt < 2 &&
          (status === undefined || status >= 500));

      if (!retryable) {
        throw new CardGenerationError(
          code,
          error instanceof Error ? error.message : undefined,
        );
      }

      if (code === "RATE_LIMITED") {
        await sleep(attempt === 1 ? 500 : 1500);
      }
    }
  }
}
