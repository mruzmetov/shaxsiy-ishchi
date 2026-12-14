"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ModelKey, ModelOption } from "@/lib/ai/models";
import type { Quota } from "@/config/tarif";
import { KIND_ZONE, type BuildingKind, type WorldObject, type Zone } from "@/lib/world/types";
import { isFuture } from "@/lib/world/field-layout";
import { MODEL_ICON } from "@/lib/world/models";
import { ChatBox } from "./chat-box";
import { DetailsCard } from "./details-card";
import { DataTree, KIND_ICON } from "./tree";

const loading = () => <div className="grid h-full place-items-center text-sm text-zinc-500">Olam yuklanmoqda…</div>;
const FieldCanvas = dynamic(() => import("./field-canvas"), { ssr: false, loading });
const SceneCanvas = dynamic(() => import("./scene-canvas"), { ssr: false, loading });
const WorldCanvas = dynamic(() => import("./world-canvas"), { ssr: false, loading });

type Msg = { role: "user" | "assistant"; content: string; error?: boolean };

const SUGGESTIONS = [
  {
    title: "Orzularim",
    text: "Mening shunday orzularim bor: iPhone 18 Pro Max olish, Yaponiyaga sayohat va Tesla mashinasi",
  },
  { title: "Maqsad", text: "3 yilda o'z uyimni quraman" },
  { title: "Moliya", text: "Kapitalbankka 1 000 000 so'm omonat qo'ydim, 20% foiz bilan" },
  { title: "Ko'nikma", text: "Python ni yaxshi bilaman" },
];

const kindOf = (key: string) => key.split(":")[0] as BuildingKind;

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
  const [tab, setTab] = useState<"chat" | "ierarxiya">("chat");
  const [view, setView] = useState<"maydon" | "sahna" | "shahar">("maydon");
  const [opened, setOpened] = useState<Zone[]>([]);
  const [focusZone, setFocusZone] = useState<Zone | null>(null);
  const [freshZones, setFreshZones] = useState<Zone[]>([]);
  const [text, setText] = useState("");
  const send = useRef<((t: string) => void) | null>(null);
  const sel = objects.find((o) => o.key === selected);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [messages, tab]);

  const empty = objects.length === 0 && opened.length === 0;

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-100 md:grid md:h-dvh md:grid-cols-[400px_minmax(0,1fr)] md:overflow-hidden dark:bg-zinc-950">
      {/* Chap panel: chat (matn yoki ovoz) */}
      <aside className="z-10 flex flex-col bg-zinc-50 md:min-h-0 dark:bg-zinc-900">
        <header className="flex items-center gap-2 px-4 pt-3">
          <span className="text-lg font-semibold text-emerald-700">{appName}</span>
          <span className="truncate text-sm text-zinc-500">· {userName}</span>
          <nav className="ml-auto flex items-center gap-0.5 text-sm">
            {[
              ["/panel", "Jadval"],
              ["/panel/tarif", "Tarif"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {label}
              </Link>
            ))}
            <form action={logout}>
              <button className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800">
                Chiqish
              </button>
            </form>
          </nav>
        </header>
        <div className="mx-4 mt-3 flex gap-1 rounded-xl bg-zinc-200/60 p-1 text-sm dark:bg-zinc-800">
          {(
            [
              ["chat", "Suhbat"],
              ["ierarxiya", "Mening olamim"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`flex-1 rounded-lg px-3 py-1.5 ${tab === k ? "bg-white font-medium shadow-sm dark:bg-zinc-700" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          ref={log}
          className="order-last max-h-[38dvh] min-h-0 flex-1 overflow-y-auto px-4 py-3 md:order-none md:max-h-none"
        >
          {tab === "ierarxiya" ? (
            <DataTree objects={objects} selected={selected} onSelect={setSelected} />
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-6 text-center">
              <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-400 text-2xl text-white shadow">
                ✦
              </div>
              <div>
                <p className="text-xl font-semibold">Bugun nimani quramiz?</p>
                <p className="mt-1 text-sm text-zinc-500">
                  Gapiring yoki yozing: aytganlaringiz o&apos;ng tomonda 3D bo&apos;lib shakllanadi.
                </p>
              </div>
              <div className="grid w-full grid-cols-2 gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => send.current?.(s.text)}
                    className="rounded-2xl border border-zinc-200 bg-white p-3 text-left text-sm shadow-sm transition hover:border-violet-300 hover:shadow dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <p className="font-medium">{s.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{s.text}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 text-sm">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <p
                    key={i}
                    className="ml-8 justify-self-end rounded-2xl rounded-br-md bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-700"
                  >
                    {m.content}
                  </p>
                ) : (
                  <div key={i} className="mr-6 flex gap-2">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-400 text-xs text-white">
                      ✦
                    </span>
                    <p className={m.error ? "text-red-600" : "text-zinc-800 dark:text-zinc-100"}>{m.content}</p>
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        <div className="px-4 pt-3 md:pt-0 md:pb-4">
          <ChatBox
            models={models}
            initialModel={initialModel}
            serverVoice={serverVoice}
            quota={quota}
            text={text}
            setText={setText}
            sendRef={send}
            onResult={(r) => {
              setTab("chat");
              setMessages((m) =>
                [
                  ...m,
                  ...(r.error ? [] : [{ role: "user" as const, content: r.text }]),
                  { role: "assistant" as const, content: r.error ?? r.reply ?? "", error: Boolean(r.error) },
                ].slice(-40),
              );
              if (r.error) return;
              const built = r.built ?? [];
              const zones = [...new Set([...(r.zone ? [r.zone] : []), ...built.map((k) => KIND_ZONE[kindOf(k)])])];
              const present = new Set<Zone>([...objects.map((o) => KIND_ZONE[o.kind]), ...opened]);
              setFreshZones(zones.filter((z) => !present.has(z)));
              if (r.zone) setOpened((o) => (o.includes(r.zone!) ? o : [...o, r.zone!]));
              setFresh(built);
              if (built.length === 1) {
                setSelected(built[0]);
              } else {
                setSelected(null);
                setFocusZone(zones[0] ?? null);
              }
            }}
          />
        </div>
      </aside>

      {/* O'ng tomon: gapga qarab shakllanadigan 3D olam */}
      <section
        className={`relative h-[62dvh] shrink-0 overflow-hidden md:m-2 md:ml-0 md:h-auto md:rounded-2xl md:border md:border-zinc-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,.06)] dark:md:border-zinc-800 ${
          view === "maydon" ? "bg-[radial-gradient(120%_90%_at_50%_0%,#fffdf8_0%,#f6f2e9_55%,#eee8dc_100%)]" : ""
        }`}
      >
        {view === "maydon" ? (
          <FieldCanvas
            objects={objects}
            selected={selected}
            onSelect={setSelected}
            fresh={fresh}
            showLinks={showLinks}
          />
        ) : view === "sahna" ? (
          <SceneCanvas
            objects={objects}
            selected={selected}
            onSelect={setSelected}
            fresh={fresh}
            showLinks={showLinks}
            opened={opened}
            focusZone={focusZone}
            freshZones={freshZones}
          />
        ) : (
          <WorldCanvas
            objects={objects}
            selected={selected}
            onSelect={setSelected}
            fresh={fresh}
            showLinks={showLinks}
          />
        )}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap justify-end gap-2">
          <div className="pointer-events-auto flex rounded-full bg-white/90 p-0.5 text-xs font-medium shadow dark:bg-zinc-800/90">
            {(
              [
                ["maydon", "Maydon"],
                ["sahna", "Orollar"],
                ["shahar", "Shahar"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setView(k)}
                className={`rounded-full px-3 py-1.5 ${view === k ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "text-zinc-600 dark:text-zinc-300"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {view !== "shahar" && !empty && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setFocusZone(null);
                setFresh([]);
              }}
              className="pointer-events-auto rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-zinc-700 shadow dark:bg-zinc-800/90 dark:text-zinc-200"
            >
              Umumiy ko&apos;rinish
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLinks((v) => !v)}
            className={`pointer-events-auto rounded-full px-3 py-1.5 text-xs font-medium shadow ${
              showLinks ? "bg-violet-600 text-white" : "bg-white/90 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            }`}
          >
            Bog&apos;lanishlar
          </button>
        </div>
        {view === "maydon" && !empty && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 hidden w-64 rounded-2xl border border-zinc-200/80 bg-white/80 p-3 text-xs text-zinc-700 shadow-[0_8px_24px_-12px_rgba(15,23,42,.25)] backdrop-blur-md md:block">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">Mening olamim</p>
            <p className="mt-2 flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-md bg-violet-50 text-[11px] ring-1 ring-violet-200">
                ☁️
              </span>
              <span>
                <b className="font-medium text-zinc-900">Bulutlar</b> · orzu, maqsad, g&apos;oya
              </span>
            </p>
            <p className="mt-1.5 flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-md bg-emerald-50 text-[11px] ring-1 ring-emerald-200">
                ▦
              </span>
              <span>
                <b className="font-medium text-zinc-900">Yer</b> · hozirgi hayotim
              </span>
            </p>
            <p className="mt-2 border-t border-zinc-100 pt-2 text-[11px] text-zinc-400">
              Sudrang — aylantirish, g&apos;ildirak — yaqinlashtirish
            </p>
          </div>
        )}
        {view === "maydon" && objects.length > 0 && (
          <Timeline objects={objects} selected={selected} onSelect={setSelected} />
        )}
        {empty && view !== "shahar" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
            <div className="rounded-2xl bg-white/70 px-5 py-4 shadow-sm backdrop-blur dark:bg-zinc-900/70">
              <p className="font-medium">Olamingiz hali bo&apos;sh</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                Hozirgi hayotingiz (pul, ko&apos;nikma, ishlar) yerda, orzu va maqsadlaringiz bulutlarda quriladi.
              </p>
            </div>
          </div>
        )}
        {sel && (
          <div className="absolute inset-x-3 bottom-3 z-30 flex justify-end md:inset-x-auto md:right-4 md:bottom-4">
            <DetailsCard object={sel} all={objects} onClose={() => setSelected(null)} onSelect={setSelected} />
          </div>
        )}
      </section>
    </div>
  );
}

/** Pastki vaqt chizig'i: olam qanday o'sgani, bosilganda shu joyga yaqinlashadi */
function Timeline({
  objects,
  selected,
  onSelect,
}: {
  objects: WorldObject[];
  selected: string | null;
  onSelect: (k: string) => void;
}) {
  const list = [...objects].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-14);
  return (
    <div className={`absolute inset-x-4 bottom-3 z-20 hidden md:block ${selected ? "md:right-[18rem]" : ""}`}>
      <div className="relative flex items-start gap-1 overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white/75 px-2 pt-2 pb-1.5 shadow-[0_8px_24px_-14px_rgba(15,23,42,.3)] backdrop-blur-md">
        <div className="absolute top-[17px] right-6 left-6 h-px bg-gradient-to-r from-zinc-200 via-zinc-300 to-zinc-200" />
        {list.map((o, i) => {
          const active = o.key === selected;
          const future = isFuture(o);
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => onSelect(o.key)}
              className="group relative flex w-24 shrink-0 flex-col items-center gap-1 rounded-lg py-0.5 text-center font-mono text-[10px] text-zinc-500 hover:bg-zinc-100/70"
              title={o.title}
            >
              <span
                className={`grid size-[18px] place-items-center rounded-full border-[1.5px] text-[9px] ${
                  active
                    ? "border-emerald-600 bg-emerald-500 text-white"
                    : future
                      ? "border-violet-500 bg-white text-violet-600"
                      : "border-zinc-400 bg-white text-zinc-600"
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`w-full truncate px-1 leading-tight ${active ? "font-semibold text-zinc-900" : "group-hover:text-zinc-800"}`}
              >
                {o.model ? MODEL_ICON[o.model] : KIND_ICON[o.kind]} {o.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
