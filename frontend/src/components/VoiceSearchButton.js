"use client";
// FR-14: 🎤 search by speaking Bangla ("গুড়") instead of typing.
// Uses the browser's speech recognition (Chrome on Android has it). Hidden where it isn't available.
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

const getRecognition = () => (typeof window === "undefined" ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);

// true when this browser can listen (false on the server and first paint)
const noop = () => () => {};
const useCanListen = () => useSyncExternalStore(noop, () => Boolean(getRecognition()), () => false);

export default function VoiceSearchButton({ labels }) {
  const router = useRouter();
  const locale = useLocale();
  const canListen = useCanListen();
  const [listening, setListening] = useState(false);

  if (!canListen) return null;

  function listen() {
    const Recognition = getRecognition();
    const rec = new Recognition();
    rec.lang = locale === "bn" ? "bn-BD" : "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const words = e.results[0][0].transcript.trim();
      if (words) router.push(`/products?q=${encodeURIComponent(words)}`);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    setListening(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={listen}
        aria-label={labels.speak}
        className={`absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-lg ${listening ? "animate-pulse bg-red-600" : "bg-brand-light"}`}
      >
        🎤
      </button>
      {listening && (
        <p className="fixed inset-x-4 top-24 z-30 rounded-xl bg-stone-800 p-4 text-center text-lg text-white shadow-lg">🎤 {labels.listening}</p>
      )}
    </>
  );
}
