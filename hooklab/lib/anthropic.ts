import Anthropic from "@anthropic-ai/sdk";
import { DEFAULT_MODEL } from "./config";

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function getAnthropicClient(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export function getModel(): string {
  const explicit = process.env.HOOKLAB_MODEL?.trim();
  if (explicit) return explicit;

  // Some environments set ANTHROPIC_MODEL for their own tooling. Only honor it
  // when it names a Claude model; otherwise fall back to the app default.
  const inherited = process.env.ANTHROPIC_MODEL?.trim();
  if (inherited?.startsWith("claude-")) return inherited;

  return DEFAULT_MODEL;
}
