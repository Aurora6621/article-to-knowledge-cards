import type { Language } from "./types";

export function countChars(text: string): number {
  return Array.from(text).length;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function countUnits(text: string, language: Language): number {
  return language === "en" ? countWords(text) : countChars(text);
}
