"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type Dispatch, type SetStateAction } from "react";
import { sendMessage } from "@/app/olam/actions";
import type { ModelKey, ModelOption } from "@/lib/ai/models";
import type { Quota } from "@/config/tarif";
import type { Zone } from "@/lib/world/types";

const EXAMPLES = [
  "Kapitalbankka 1 000 000 so'm omonat qo'ydim, 20% foiz bilan",
  "Bugun taksiga 30 ming so'm to'ladim",
  "Bu oy 8 mln so'm maosh oldim",
  "Maqsadim: 3 yilda uy sotib olish",
  "Python ni yaxshi bilaman",
  "G'oya: mahalla uchun kitob almashish ilovasi",
];

type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function browserRecognizer(): SR | null {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

export function ChatBox({
  models,
  initialModel,
  serverVoice,
  quota: initialQuota,
  onResult,
  sendRef,
  text,
  setText,
}: {
  text: string;
  setText: Dispatch<SetStateAction<string>>;
  models: ModelOption[];
  initialModel: ModelKey;
  serverVoice: boolean;
  quota: Quota;
  onResult: (r: { reply?: string; built?: string[]; error?: string; text: string; zone?: Zone }) => void;
  /** Tashqaridan darhol yuborish (masalan, tavsiya kartasi bosilganda) */
  sendRef?: React.RefObject<((t: string) => void) | null>;
}) {
  const [model, setModel] = useState<ModelKey>(initialModel);
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState(false);
  const [rec, setRec] = useState<"off" | "on" | "busy">("off");
  const [voiceError, setVoiceError] = useState<string>();
  const [quota, setQuota] = useState(initialQuota);
  const stopRef = useRef<() => void>(() => {});
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);

  function submit(override?: string) {
    const msg = (override ?? text).trim();
    if (!msg || pending) return;
    start(async () => {
      const res = await sendMessage({ text: msg, model });
      if (res.quota) setQuota(res.quota);
      if (!res.error) setText("");
      onResult({ ...res, text: msg });
    });
  }

  useEffect(() => {
    if (sendRef) sendRef.current = (t: string) => submit(t);
  });

  async function startVoice() {
    setVoiceError(undefined);
    if (serverVoice && typeof MediaRecorder !== "undefined") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks: Blob[] = [];
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        mr.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          setRec("busy");
          const fd = new FormData();
          fd.append("audio", new Blob(chunks, { type: mr.mimeType }), "ovoz.webm");
          const res = await fetch("/api/ovoz", { method: "POST", body: fd }).catch(() => null);
          const data = (await res?.json().catch(() => null)) as { text?: string; error?: string } | null;
          if (data?.text) setText((t) => (t ? `${t} ${data.text}` : data.text!));
          else setVoiceError(data?.error ?? "Ovozni tanib bo'lmadi");
          setRec("off");
        };
        mr.start();
        stopRef.current = () => mr.stop();
        setRec("on");
      } catch {
        setVoiceError("Mikrofonga ruxsat berilmadi");
      }
      return;
    }
    const sr = browserRecognizer();
    if (!sr) {
      setVoiceError("Bu brauzer ovozni tanimaydi. Chrome'dan foydalaning yoki OPENAI_API_KEY ulang.");
      return;
    }
    const base = text ? `${text} ` : "";
    sr.lang = "uz-UZ";
    sr.interimResults = true;
    sr.continuous = true;
    sr.onresult = (e) => {
      let s = "";
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      setText(base + s);
    };
    sr.onend = () => setRec("off");
    sr.onerror = () => {
      setVoiceError("Ovozni tanishda xato");
      setRec("off");
    };
    sr.start();
    stopRef.current = () => sr.stop();
    setRec("on");
  }

  const current = models.find((m) => m.key === model);
  const metered = model !== "demo";
  const empty = metered && quota.left <= 0;

  return (
    <div className="relative">
      <div className="rounded-3xl border border-zinc-200 bg-white p-3 shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:border-zinc-700 dark:bg-zinc-900">
        <textarea
          ref={area}
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Orzu, maqsad, pul, ko'nikma… yozing yoki ayting"
          aria-label="Xabar"
          className="w-full resize-none bg-transparent px-1 text-[15px] leading-relaxed outline-none placeholder:text-zinc-400"
        />
        <div className="mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-label="Namunalar"
            className="grid size-8 place-items-center rounded-full border border-zinc-200 text-lg text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            +
          </button>
          <div className="flex-1" />
          <label className="relative flex items-center gap-1 rounded-full px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
            <span>{current?.label ?? "Model"}</span>
            <span aria-hidden className="text-xs">
              ▾
            </span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as ModelKey)}
              aria-label="Model"
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {models.map((m) => (
                <option key={m.key} value={m.key} disabled={!m.available}>
                  {m.label}
                  {m.available ? "" : m.premiumOnly ? " (Premium)" : " (kalit yo'q)"}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => (rec === "on" ? stopRef.current() : startVoice())}
            disabled={rec === "busy"}
            aria-label={rec === "on" ? "Yozishni to'xtatish" : "Ovoz bilan yozish"}
            className={`grid size-8 place-items-center rounded-full transition ${
              rec === "on"
                ? "animate-pulse bg-red-500 text-white"
                : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {rec === "busy" ? <span className="text-xs">…</span> : <MicIcon />}
          </button>
          <button
            type="button"
            onClick={() => submit()}
            disabled={pending || !text.trim() || empty}
            aria-label="Yuborish"
            className="grid size-8 place-items-center rounded-full bg-zinc-900 text-white transition hover:bg-zinc-700 disabled:bg-zinc-300 dark:bg-white dark:text-zinc-900 dark:disabled:bg-zinc-700"
          >
            {pending ? (
              <span className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              "↑"
            )}
          </button>
        </div>
      </div>
      {voiceError && <p className="mt-1 px-2 text-xs text-red-600">{voiceError}</p>}
      <div className="mt-1.5 flex items-center gap-2 px-2 text-xs text-zinc-500">
        {!metered ? (
          <span>Demo rejim bepul va cheksiz</span>
        ) : empty ? (
          <span className="text-red-600">Bu oygi bepul xabarlar tugadi</span>
        ) : (
          <span>
            {quota.premium && <span className="mr-1 font-medium text-amber-600">Premium ·</span>}
            Bu oy: {quota.freeLeft}/{quota.monthly} {quota.premium ? "xabar" : "bepul"}
            {quota.paidLeft > 0 && ` · +${quota.paidLeft} sotib olingan`}
          </span>
        )}
        {metered && (quota.left <= 10 || empty) && (
          <Link href="/panel/tarif" className="ml-auto font-medium text-emerald-700 hover:underline">
            Xabar olish
          </Link>
        )}
      </div>
      {menu && (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-2xl md:top-auto md:bottom-full md:mt-0 md:mb-2 border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <p className="px-3 py-1.5 text-xs text-zinc-500">Namunalar</p>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setText(ex);
                setMenu(false);
                area.current?.focus();
              }}
              className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}
