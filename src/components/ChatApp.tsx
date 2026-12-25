"use client";

import { startTransition, useEffect, useRef, useState, ViewTransition } from "react";
import { isAbortError, sendMessage } from "@/lib/api";
import { DEFAULT_MODEL_ID } from "@/lib/models";
import { clearHistory, fetchHistory, isAbortError, sendMessage } from "@/lib/api";
import type { Message } from "@/lib/types";
import { Composer } from "./Composer";
import { LogoMark, Wordmark } from "./Logo";
import { MessageList } from "./MessageList";
import { ModelSelector } from "./ModelSelector";
import { EditIcon } from "./icons";

const SUGGESTIONS = [
  { title: "What is an AI agent?", prompt: "How is an AI agent different from a chatbot?" },
  { title: "Tool calling", prompt: "How do LLMs decide when to call a tool?" },
  { title: "Agent memory", prompt: "How do agents remember across long tasks?" },
  { title: "Multi-agent systems", prompt: "When do multiple agents beat a single agent?" },
]

const newId = () => crypto.randomUUID();

/**
 * The centered logo and the header logo share this name, so starting a chat (or
 * clearing it) morphs one into the other with the browser's View Transitions API.
 */
const LOGO_TRANSITION = "nexora-logo";

export function ChatApp() {
  const [messages, setMessages] = useState<Message[]>([]);
  // Which layout is shown (centered welcome vs. chat). It only ever changes inside
  // startTransition, separate from `messages`, so the urgent message/pending updates
  // that follow can't pull it out of the view transition.
  const [started, setStarted] = useState(false);
  const [pending, setPending] = useState(false);
  // Bedrock model used for the *next* message; changing it mid-chat is fine.
  const [modelId, setModelId] = useState(DEFAULT_MODEL_ID);
  // False until the saved history has been checked, so the welcome screen doesn't
  // flash before an existing conversation appears.
  const [loaded, setLoaded] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  // On load, resume the saved conversation if there is one; otherwise show the welcome screen.
  useEffect(() => {
    const ac = new AbortController();
    fetchHistory(ac.signal)
      .then((history) => {
        if (history.length > 0) {
          setMessages(history);
          setStarted(true);
        }
      })
      .catch(() => {
        /* harness unreachable or no history: fall back to the welcome screen */
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoaded(true);
      });
    return () => ac.abort();
  }, []);

  const append = (message: Message) => setMessages((prev) => [...prev, message]);

  const send = async (text: string) => {
    if (!started) startTransition(() => setStarted(true));
    append({ id: newId(), role: "user", content: text });
    const current = new AbortController();
    controller.current = current;
    setPending(true);
    try {
      const reply = await sendMessage(text, modelId, current.signal);
      append({ id: newId(), role: "assistant", content: reply || "_(empty response)_" });
    } catch (err) {
      if (isAbortError(err)) return;
      append({
        id: newId(),
        role: "assistant",
        content: err instanceof Error ? err.message : "Something went wrong.",
        error: true,
      });
    } finally {
      if (controller.current === current) {
        controller.current = null;
        setPending(false);
      }
    }
  };

  const stop = () => {
    controller.current?.abort();
    controller.current = null;
    setPending(false);
  };

  const reset = async () => {
    stop();
    // Clear the conversation on the harness first, so a reload doesn't bring it back.
    try {
      await clearHistory();
    } catch (err) {
      append({
        id: newId(),
        role: "assistant",
        content: err instanceof Error ? err.message : "Couldn't start a new chat.",
        error: true,
      });
      return;
    }
    startTransition(() => {
      setStarted(false);
      setMessages([]);
    });
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-ink-900">
      <header
        className={`flex h-14 shrink-0 items-center justify-between border-b px-3 transition-colors duration-500 sm:px-5 ${
          started ? "border-ink-700/50" : "border-transparent"
        }`}
      >
        {started ? (
          <div className="flex items-center gap-2">
            <ViewTransition name={LOGO_TRANSITION} share="logo-morph" default="none">
              <LogoMark size={28} priority />
            </ViewTransition>
            <Wordmark className="wordmark-enter inline-block text-base" />
          </div>
        ) : (
          // Keeps the right-hand group pinned right while the welcome screen has no logo here.
          <div />
        )}
        <div className="flex items-center gap-1">
          <ModelSelector value={modelId} onChange={setModelId} />
          {started && (
            <button
              onClick={reset}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink-300 hover:bg-ink-800 hover:text-ink-50"
              title="Start over"
            >
              <EditIcon width={18} height={18} />
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}
        </div>
      </header>

      {!loaded ? (
        <div className="flex-1" aria-busy="true" />
      ) : started ? (
        <>
          <div className="flex-1 overflow-y-auto">
            <MessageList messages={messages} pending={pending} />
          </div>
          <Composer pending={pending} onSend={send} onStop={stop} />
        </>
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-8">
            <ViewTransition name={LOGO_TRANSITION} share="logo-morph" default="none">
              <LogoMark size={88} priority className="mb-5 drop-shadow-[0_0_28px_rgba(107,63,245,0.35)]" />
            </ViewTransition>
            <h2 className="text-center text-xl font-semibold text-ink-50 sm:text-2xl">
              How can I help you today?
            </h2>
            <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.title}
                  onClick={() => send(s.prompt)}
                  className="rounded-2xl border border-ink-700 bg-ink-900 px-4 py-3 text-left transition-colors hover:border-ink-600 hover:bg-ink-800"
                >
                  <span className="block text-sm font-medium text-ink-100">{s.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-ink-400">{s.prompt}</span>
                </button>
              ))}
            </div>
          </div>
          <Composer pending={false} onSend={send} onStop={stop} />
        </div>
      )}
    </div>
  );
}