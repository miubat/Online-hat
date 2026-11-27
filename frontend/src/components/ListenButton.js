"use client";
// FR-29: 🔊 reads the page aloud in Bangla, for people who find reading hard.
// Uses the phone's own voice (no extra library). Tap again to stop.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";

export default function ListenButton({ labels }) {
  const locale = useLocale();
  const path = usePathname();
  const [speaking, setSpeaking] = useState(false);
  const [message, setMessage] = useState("");

  // Stop talking when the page changes
  useEffect(() => () => window.speechSynthesis?.cancel(), [path]);

  function toggle() {
    const synth = window.speechSynthesis;
    if (!synth) return setMessage(labels.noVoice);
    if (speaking) {
      synth.cancel();
      return setSpeaking(false);
    }

    // Read the main part of the page (not the menus)
    const text = document.querySelector("main")?.innerText.replace(/\s+/g, " ").trim();
    if (!text) return;

    const lang = locale === "bn" ? "bn" : "en";
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 1500));
    utterance.lang = lang === "bn" ? "bn-BD" : "en-US";
    // Pick a voice for the language if the phone has one (bn-BD or bn-IN)
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) utterance.voice = voice;
    else if (lang === "bn") setMessage(labels.noVoice);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  }

  return (
    <>
      <button
        onClick={toggle}
        aria-label={speaking ? labels.stop : labels.listen}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl ${speaking ? "bg-gur" : "bg-white/20"}`}
      >
        {speaking ? "⏹" : "🔊"}
      </button>
      {message && (
        <button onClick={() => setMessage("")} className="fixed inset-x-4 top-20 z-30 rounded-xl bg-stone-800 p-3 text-left text-white shadow-lg">
          {message} ✕
        </button>
      )}
    </>
  );
}
