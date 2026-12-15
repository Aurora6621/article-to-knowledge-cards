import { hasApiKey } from "@/lib/anthropic";
import {
  CardGenerationError,
  generateOne,
  type GenerateErrorCode,
} from "@/lib/generate";
import { regenerateRequestSchema } from "@/lib/schema";

export const maxDuration = 60;

const STATUS_BY_CODE: Record<GenerateErrorCode, number> = {
  INVALID_API_KEY: 401,
  RATE_LIMITED: 429,
  TIMEOUT: 504,
  MODEL_ERROR: 502,
  INVALID_OUTPUT: 502,
};

function jsonError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "BAD_REQUEST", "请求体必须是合法的 JSON");
  }

  const parsed = regenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "BAD_REQUEST", "请求参数不合法");
  }

  if (!hasApiKey()) {
    return jsonError(
      500,
      "MISSING_API_KEY",
      "还没有配置 ANTHROPIC_API_KEY",
    );
  }

  const { context, ...rest } = parsed.data;

  try {
    const card = await generateOne({
      ...rest,
      ...(context ? { context } : {}),
    });
    return Response.json({ card });
  } catch (error) {
    const code: GenerateErrorCode =
      error instanceof CardGenerationError ? error.code : "MODEL_ERROR";
    return jsonError(
      STATUS_BY_CODE[code],
      code,
      error instanceof Error ? error.message : "生成失败",
    );
  }
}
