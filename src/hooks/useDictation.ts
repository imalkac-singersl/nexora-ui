"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Minimal typings for the browser Web Speech API (not in lib.dom yet). */
interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionErrorEvent {
  error: string;
}
interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getCtor(): SpeechRecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Brave exposes `navigator.brave.isBrave()`; it isn't in lib.dom. */
type BraveNavigator = Navigator & { brave?: { isBrave?: () => Promise<boolean> } };

const NETWORK_ERROR =
  "Can't reach the speech service. Check your network, VPN or firewall, or try Chrome or Edge.";
const BRAVE_ERROR =
  "Brave blocks browser dictation (it sends audio to Google). Try Chrome or Edge instead.";

/**
 * Chromium reports `network` when its speech backend is unreachable. Brave blocks that
 * backend on purpose, so tell Brave users that rather than blaming their connection.
 */
function explainNetworkError(): Promise<string> {
  const isBrave = (navigator as BraveNavigator).brave?.isBrave?.();
  if (!isBrave) return Promise.resolve(NETWORK_ERROR);
  return isBrave.then(
    (yes) => (yes ? BRAVE_ERROR : NETWORK_ERROR),
    () => NETWORK_ERROR,
  );
}

const noopSubscribe = () => () => {};

interface Options {
  /** Called with finalized text chunks. */
  onFinal: (text: string) => void;
}

export function useDictation({ onFinal }: Options) {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => Boolean(getCtor()),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor || recRef.current) return;

    const rec = new Ctor();
    rec.lang = navigator.language || "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0].transcript;
        if (result.isFinal) onFinalRef.current(text.trim());
        else interimText += text;
      }
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (e.error === "network") {
        void explainNetworkError().then(setError);
        return;
      }
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone access was denied."
          : `Dictation error: ${e.error}`,
      );
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      setInterim("");
    };

    setError(null);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
    }
  }, []);

  const toggle = useCallback(() => {
    if (recRef.current) stop();
    else start();
  }, [start, stop]);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported, listening, interim, error, start, stop, toggle };
}
