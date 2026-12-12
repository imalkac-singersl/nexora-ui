"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MODELS } from "@/lib/models";
import { CheckIcon, ChevronDownIcon } from "./icons";

interface Props {
  value: string;
  onChange: (modelId: string) => void;
}

export function ModelSelector({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  // Close on outside click or Escape while the menu is open.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Nothing to choose between.
  if (MODELS.length < 2) return null;

  const current = MODELS.find((m) => m.id === value) ?? MODELS[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex max-w-[45vw] items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-ink-200 transition-colors hover:bg-ink-800 hover:text-ink-50 sm:max-w-xs"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        title="Choose model"
      >
        <span className="truncate">{current.label}</span>
        <ChevronDownIcon
          width={16}
          height={16}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Model"
          className="absolute right-0 z-20 mt-1 w-72 max-w-[90vw] overflow-hidden rounded-2xl border border-ink-700 bg-ink-800 p-1.5 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.7)]"
        >
          {MODELS.map((m) => {
            const selected = m.id === current.id;
            return (
              <li key={m.id} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-ink-750"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-100">
                      {m.label}
                    </span>
                    {m.description && (
                      <span className="mt-0.5 block text-xs text-ink-400">{m.description}</span>
                    )}
                  </span>
                  {selected && (
                    <CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-brand-cyan" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
