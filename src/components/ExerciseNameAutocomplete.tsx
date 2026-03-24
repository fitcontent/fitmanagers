"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  className?: string;
  placeholder?: string;
};

export function ExerciseNameAutocomplete({
  value,
  onChange,
  suggestions,
  className = "",
  placeholder,
}: Props) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return suggestions.slice(0, 12);
    return suggestions.filter((s) => s.toLowerCase().includes(q)).slice(0, 12);
  }, [suggestions, value]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const pick = (text: string) => {
    onChange(text);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        className={className}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={listId}
        autoComplete="off"
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            setOpen(true);
            return;
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) =>
              Math.min(h + 1, Math.max(filtered.length - 1, 0))
            );
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter" && open && filtered.length > 0) {
            e.preventDefault();
            pick(filtered[highlight] ?? filtered[0]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && filtered.length > 0 ? (
        <ul
          id={listId}
          className="absolute left-0 right-0 top-full z-20 mt-0.5 max-h-48 overflow-auto rounded-lg border border-border bg-white py-1 text-sm shadow-[0_12px_32px_rgba(17,24,39,0.12)]"
          role="listbox"
        >
          {filtered.map((label, i) => (
            <li key={`${label}-${i}`}>
              <button
                type="button"
                className={`w-full px-2 py-1.5 text-left hover:bg-zinc-50 ${
                  i === highlight ? "bg-zinc-100" : ""
                }`}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(label)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
