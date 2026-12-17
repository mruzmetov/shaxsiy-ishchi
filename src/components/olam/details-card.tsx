"use client";

import Link from "next/link";
import { KIND_LABEL, type WorldObject } from "@/lib/world/types";
import { KIND_ICON } from "./tree";

export function DetailsCard({
  object,
  all,
  onClose,
  onSelect,
}: {
  object: WorldObject;
  all: WorldObject[];
  onClose: () => void;
  onSelect: (k: string) => void;
}) {
  const related = [
    ...object.links.map((k) => all.find((o) => o.key === k)),
    ...all.filter((o) => o.links.includes(object.key)),
  ].filter((o): o is WorldObject => Boolean(o));

  return (
    <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-xl backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          {KIND_ICON[object.kind]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-wide text-zinc-500">{KIND_LABEL[object.kind]}</p>
          <h2 className="truncate text-lg font-semibold">{object.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="rounded-full px-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          ✕
        </button>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
        {object.details.map((d, i) => (
          <div key={i} className="contents">
            <dt className="text-zinc-500">{d.label}</dt>
            <dd className="break-words">{d.value}</dd>
          </div>
        ))}
      </dl>
      {related.length > 0 && (
        <div className="mt-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <p className="mb-1 text-xs uppercase tracking-wide text-zinc-500">Bog&apos;lanishlar</p>
          <div className="flex flex-wrap gap-1">
            {related.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => onSelect(r.key)}
                className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-100 dark:bg-violet-950 dark:text-violet-200"
              >
                {KIND_ICON[r.kind]} {r.title}
              </button>
            ))}
          </div>
        </div>
      )}
      {object.href && (
        <Link href={object.href} className="mt-3 inline-block text-sm text-emerald-700 hover:underline">
          Batafsil boshqarish →
        </Link>
      )}
    </div>
  );
}
