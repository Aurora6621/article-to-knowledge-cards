"use client";

import { useState } from "react";
import { CONTENT_TYPES } from "@/lib/content-types";
import { defaultLanguageFor, PLATFORMS } from "@/lib/platforms";
import { countChars } from "@/lib/text";
import type {
  ContentType,
  GenerationBrief,
  Language,
  Platform,
} from "@/lib/types";
import { OptionChips } from "./option-chips";

const LANGUAGES: readonly { id: Language; name: string }[] = [
  { id: "zh", name: "中文" },
  { id: "en", name: "English" },
];

export interface TopicFormProps {
  onSubmit: (brief: GenerationBrief) => void;
  disabled?: boolean;
}

export function TopicForm({ onSubmit, disabled = false }: TopicFormProps) {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState<Platform>("xiaohongshu");
  const [contentType, setContentType] = useState<ContentType>("video");
  const [language, setLanguage] = useState<Language>("zh");
  const [context, setContext] = useState("");
  const [contextOpen, setContextOpen] = useState(false);

  const count = countChars(topic.trim());
  const valid = count >= 2 && count <= 120;

  function changePlatform(next: Platform) {
    setPlatform(next);
    setLanguage(defaultLanguageFor(next));
  }

  function submit() {
    if (!valid || disabled) return;
    const trimmedContext = context.trim();
    onSubmit({
      topic: topic.trim(),
      platform,
      contentType,
      language,
      ...(contextOpen && trimmedContext ? { context: trimmedContext } : {}),
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <label
          htmlFor="topic"
          className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted"
        >
          Topic
        </label>
        <div className="rounded-2xl border border-line bg-white/60 p-4 transition focus-within:border-ink">
          <textarea
            id="topic"
            aria-label="主题"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                submit();
              }
            }}
            rows={2}
            placeholder="今天想讲什么？例如：如何早起不痛苦"
            className="w-full resize-none bg-transparent text-xl leading-relaxed outline-none placeholder:text-muted/70"
          />
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setContextOpen((open) => !open)}
              className="text-xs text-muted transition hover:text-ink"
            >
              补充一句（可选）
            </button>
            <span
              className={
                count > 120
                  ? "font-mono text-xs text-accent"
                  : "font-mono text-xs text-muted"
              }
            >
              {count}/120
            </span>
          </div>
        </div>

        {contextOpen ? (
          <textarea
            aria-label="补充信息"
            value={context}
            onChange={(event) => setContext(event.target.value)}
            rows={2}
            placeholder="角度、目标读者、产品卖点……不填也可以"
            className="resize-none rounded-xl border border-line bg-white/60 px-4 py-3 text-sm outline-none placeholder:text-muted/70 focus:border-ink"
          />
        ) : null}
      </div>

      <OptionChips
        label="平台"
        options={PLATFORMS}
        value={platform}
        onChange={changePlatform}
      />
      <OptionChips
        label="内容类型"
        options={CONTENT_TYPES}
        value={contentType}
        onChange={setContentType}
      />
      <OptionChips
        label="语言"
        options={LANGUAGES}
        value={language}
        onChange={setLanguage}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          {valid ? "⌘ / Ctrl + Enter 直接生成" : "主题至少 2 个字"}
        </p>
        <button
          type="submit"
          disabled={!valid || disabled}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-7 text-sm font-medium text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          生成 10 个开头
        </button>
      </div>
    </form>
  );
}
