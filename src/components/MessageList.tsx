"use client";

import { memo, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/types";
import { LogoMark } from "./Logo";
import { AlertIcon, CheckIcon, CopyIcon } from "./icons";

export function MessageList({
  messages,
  pending,
}: {
  messages: Message[];
  pending: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, pending]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-6 pt-4 sm:px-6">
      <ul className="space-y-6">
        {messages.map((m) => (
          <MessageItem key={m.id} message={m} />
        ))}
        {pending && (
          <li className="flex gap-3 sm:gap-4">
            <AssistantAvatar />
            <div
              className="flex h-8 items-center gap-1.5"
              role="status"
              aria-label="Nexora is typing"
            >
              <span className="typing-dot h-2 w-2 rounded-full bg-ink-300" />
              <span className="typing-dot h-2 w-2 rounded-full bg-ink-300" />
              <span className="typing-dot h-2 w-2 rounded-full bg-ink-300" />
            </div>
          </li>
        )}
      </ul>
      <div ref={endRef} />
    </div>
  );
}

function AssistantAvatar() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink-700 bg-ink-800">
      <LogoMark size={22} />
    </div>
  );
}

const MessageItem = memo(function MessageItem({
  message,
}: {
  message: Message;
}) {
  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-ink-750 px-4 py-2.5 text-[15px] leading-relaxed text-ink-50 sm:max-w-[75%]">
          {message.content}
        </div>
      </li>
    );
  }

  return (
    <li className="group flex gap-3 sm:gap-4">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 pt-1">
        {message.error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
            <AlertIcon width={18} height={18} className="mt-0.5 shrink-0" />
            <span className="break-words">{message.content}</span>
          </div>
        ) : (
          <>
            <div className="prose-nexora text-[15px] text-ink-100">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: (props) => (
                    <a {...props} target="_blank" rel="noopener noreferrer" />
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
            <CopyButton text={message.content} />
          </>
        )}
      </div>
    </li>
  );
});

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="mt-2 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-ink-400 transition hover:bg-ink-800 hover:text-ink-100 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
      aria-label="Copy reply"
    >
      {copied ? (
        <CheckIcon width={14} height={14} />
      ) : (
        <CopyIcon width={14} height={14} />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
