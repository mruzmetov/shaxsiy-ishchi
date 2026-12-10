"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ModelKey, ModelOption } from "@/lib/ai/models";
import type { Quota } from "@/config/tarif";
import type { WorldObject } from "@/lib/world/types";
import { ChatBox } from "./chat-box";
import { DetailsCard } from "./details-card";
import { DataTree } from "./tree";

const WorldCanvas = dynamic(() => import("./world-canvas"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-zinc-500">Olam yuklanmoqda…</div>,
});

type Msg = { role: "user" | "assistant"; content: string; error?: boolean };

export function OlamShell({
  appName,
  userName,
  objects,
  history,
  models,
  initialModel,
  serverVoice,
  logout,
  quota,
}: {
  appName: string;
  userName: string;
  objects: WorldObject[];
  history: Msg[];
  models: ModelOption[];
  initialModel: ModelKey;
  serverVoice: boolean;
  logout: () => Promise<void>;
  quota: Quota;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [showLinks, setShowLinks] = useState(true);
  const [messages, setMessages] = useState<Msg[]>(history);
  const sel = objects.find((o) => o.key === selected);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages]);

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50 md:grid md:h-dvh md:grid-cols-[400px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:overflow-hidden dark:bg-zinc-950">
      {/* Yuqori: brend + chat */}
      <section className="z-10 flex flex-col gap-3 border-b border-zinc-200 bg-white/80 p-3 backdrop-blur md:col-start-1 md:row-start-1 md:border-r md:border-b-0 md:p-4 dark:border-zinc-800 dark:bg-zinc-900/80">
        <header className="flex items-center gap-2">
          <span className="text-lg font-semibold text-emerald-700">{appName}</span>
          <span className="truncate text-sm text-zinc-500">· {userName}</span>
          <div className="ml-auto flex items-center gap-1 text-sm">
            <Link href="/panel" className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
              Jadval ko&apos;rinishi
            </Link>
            <form action={logout}>
              <button className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">Chiqish</button>
            </form>
          </div>
        </header>
        <ChatBox
          models={models}
          initialModel={initialModel}
          serverVoice={serverVoice}
          quota={quota}
          onResult={(r) => {
            setMessages((m) => [
              ...m,
              ...(r.error ? [] : [{ role: "user" as const, content: r.text }]),
              { role: "assistant" as const, content: r.error ?? r.reply ?? "", error: Boolean(r.error) },
            ].slice(-12));
            if (r.built?.length) {
              setFresh(r.built);
              setSelected(r.built[r.built.length - 1]);
            }
          }}
        />
        {messages.length > 0 && (
          <div ref={log} className="max-h-32 overflow-y-auto rounded-xl bg-zinc-50 p-2 text-sm md:max-h-44 dark:bg-zinc-950">
            {messages.slice(-6).map((m, i) => (
              <p
                key={i}
                className={`px-1 py-0.5 ${m.role === "user" ? "text-zinc-500" : m.error ? "text-red-600" : "text-zinc-800 dark:text-zinc-100"}`}
              >
                {m.role === "user" ? "Siz: " : "✦ "}
                {m.content}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Olam */}
      <section className="relative h-[60dvh] shrink-0 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto">
        <WorldCanvas objects={objects} selected={selected} onSelect={setSelected} fresh={fresh} showLinks={showLinks} />
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex justify-end">
          <button
            type="button"
            onClick={() => setShowLinks((v) => !v)}
            className={`pointer-events-auto rounded-full px-3 py-1.5 text-xs font-medium shadow ${
              showLinks ? "bg-violet-600 text-white" : "bg-white text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            }`}
          >
            Bog&apos;lanishlar {showLinks ? "yoqilgan" : "o'chiq"}
          </button>
        </div>
        {sel && (
          <div className="absolute inset-x-3 bottom-3 z-20 flex justify-end md:inset-x-auto md:right-4 md:bottom-4">
            <DetailsCard object={sel} all={objects} onClose={() => setSelected(null)} onSelect={setSelected} />
          </div>
        )}
      </section>

      {/* Ierarxiya */}
      <section className="overflow-y-auto border-t border-zinc-200 bg-white p-3 md:col-start-1 md:row-start-2 md:max-h-none md:border-t-0 md:border-r md:p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Mening olamim</p>
        <DataTree objects={objects} selected={selected} onSelect={setSelected} />
      </section>
    </div>
  );
}
