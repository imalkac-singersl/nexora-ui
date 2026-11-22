"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDictation } from "@/hooks/useDictation";
import { MicIcon, SendIcon, StopIcon } from "./icons";

interface Props {
  pending: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  /** Changing this re-focuses the input. */
  focusKey?: string | null;
}

const MAX_HEIGHT = 200;

export function Composer({ pending, onSend, onStop, focusKey }: Props) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  const appendDictated = useCallback((chunk: string) => {
    if (!chunk) return;
    setText((prev) => (prev && !/\s$/.test(prev) ? `${prev} ${chunk}` : prev + chunk));
  }, []);

  const dictation = useDictation({ onFinal: appendDictated });

  // Auto-grow the textarea with its content.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
    el.style.overflowY = el.scrollHeight > MAX_HEIGHT ? "auto" : "hidden";
  }, [text]);

  // Focus on chat switch, but only with a fine pointer so mobile keyboards don't pop up.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) ref.current?.focus();
  }, [focusKey]);

  const canSend = text.trim().length > 0 && !pending;

  const submit = () => {
    if (!canSend) return;
    if (dictation.listening) dictation.stop();
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      {dictation.listening && (
        <div className="mb-2 flex items-center gap-2 px-2 text-xs text-ink-300" aria-live="polite">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-red-500" />
          <span className="truncate">
            {dictation.interim ? (
              <span className="italic text-ink-200">{dictation.interim}</span>
            ) : (
              "Listening… speak now"
            )}
          </span>
        </div>
      )}
      {dictation.error && !dictation.listening && (
        <p className="mb-2 px-2 text-xs text-red-300" role="alert">
          {dictation.error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2 rounded-3xl border border-ink-700 bg-ink-800 p-2 pl-4 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)] transition-colors focus-within:border-ink-600"
      >
        <textarea
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Message Nexora…"
          aria-label="Message Nexora"
          className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-ink-50 placeholder:text-ink-400 focus:outline-none"
        />

        {dictation.supported && (
          <button
            type="button"
            onClick={dictation.toggle}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
              dictation.listening
                ? "mic-live bg-red-500/90 text-white hover:bg-red-500"
                : "text-ink-300 hover:bg-ink-700 hover:text-ink-50"
            }`}
            aria-label={dictation.listening ? "Stop dictation" : "Dictate"}
            aria-pressed={dictation.listening}
            title={dictation.listening ? "Stop dictation" : "Dictate"}
          >
            <MicIcon />
          </button>
        )}

        {pending ? (
          <button
            type="button"
            onClick={onStop}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-900 transition-colors hover:bg-white"
            aria-label="Stop generating"
            title="Stop"
          >
            <StopIcon />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:bg-ink-700 disabled:text-ink-500"
            aria-label="Send message"
            title="Send"
          >
            <SendIcon />
          </button>
        )}
      </form>
      <p className="mt-2 hidden text-center text-[11px] text-ink-500 sm:block">
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}
