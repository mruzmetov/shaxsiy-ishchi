"use client";

import { DISTRICTS, KIND_DISTRICT, KIND_LABEL, type BuildingKind, type WorldObject } from "@/lib/world/types";

const ICON: Record<BuildingKind, string> = {
  bank: "🏦",
  bozor: "🛒",
  ishxona: "🏢",
  maqsad: "🗼",
  orzu: "🏰",
  konikma: "🎓",
  goya: "💡",
  loyiha: "🛠️",
};

/** Ma'lumotlarning ierarxik ko'rinishi: tuman → tur → obyekt. */
export function DataTree({
  objects,
  selected,
  onSelect,
}: {
  objects: WorldObject[];
  selected: string | null;
  onSelect: (k: string) => void;
}) {
  if (!objects.length) {
    return (
      <p className="px-2 py-6 text-center text-sm text-zinc-500">
        Hali hech narsa qurilmagan. Chatga yozing, masalan: &quot;Bankka 1 mln so&apos;m omonat qo&apos;ydim&quot;.
      </p>
    );
  }
  return (
    <div className="grid gap-1 text-sm">
      {DISTRICTS.map((d) => {
        const inD = objects.filter((o) => KIND_DISTRICT[o.kind] === d.key);
        if (!inD.length) return null;
        const kinds = [...new Set(inD.map((o) => o.kind))];
        return (
          <details key={d.key} open className="group">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <span className="text-xs text-zinc-400 transition group-open:rotate-90">▶</span>
              <span className="size-2.5 rounded-sm" style={{ background: d.color }} />
              {d.label}
              <span className="ml-auto text-xs text-zinc-400">{inD.length}</span>
            </summary>
            <div className="ml-4 border-l border-zinc-200 pl-2 dark:border-zinc-800">
              {kinds.map((k) => (
                <div key={k} className="py-0.5">
                  <p className="px-2 py-1 text-xs uppercase tracking-wide text-zinc-400">{KIND_LABEL[k]}</p>
                  {inD
                    .filter((o) => o.kind === k)
                    .map((o) => (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => onSelect(o.key)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${
                          selected === o.key
                            ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span aria-hidden>{ICON[o.kind]}</span>
                        <span className="min-w-0 flex-1 truncate">{o.title}</span>
                        {o.subtitle && <span className="shrink-0 truncate text-xs text-zinc-500">{o.subtitle}</span>}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

export { ICON as KIND_ICON };
