import { hasApiKey } from "@/lib/anthropic";
import { createHookStream } from "@/lib/hook-stream";
import { generateRequestSchema } from "@/lib/schema";

export const maxDuration = 60;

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

  const parsed = generateRequestSchema.safeParse(body);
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

  const stream = createHookStream({ brief: parsed.data });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
