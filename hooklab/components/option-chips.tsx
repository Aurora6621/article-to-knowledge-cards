"use client";

export interface OptionChipsProps<T extends string> {
  label: string;
  options: readonly { id: T; name: string }[];
  value: T;
  onChange: (id: T) => void;
}

export function OptionChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: OptionChipsProps<T>) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        {label}
      </span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.id)}
              className={
                selected
                  ? "rounded-full border border-ink bg-ink px-3.5 py-1.5 text-sm text-paper transition"
                  : "rounded-full border border-line bg-transparent px-3.5 py-1.5 text-sm text-muted transition hover:border-ink hover:text-ink"
              }
            >
              {option.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
