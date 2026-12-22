"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/olam", "Olam (3D)"],
  ["/panel", "Bosh sahifa"],
  ["/panel/loyihalar", "Loyihalar"],
  ["/panel/maqsadlar", "Maqsadlar"],
  ["/panel/kundalik", "Kundalik"],
  ["/panel/uchrashuvlar", "Uchrashuvlar"],
  ["/panel/orzular", "Orzular"],
  ["/panel/moliya", "Moliya"],
  ["/panel/fayllar", "Fayllar"],
  ["/panel/tarif", "Tarif"],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {links.map(([href, label]) => {
        const active = href === "/panel" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
              active
                ? "bg-emerald-50 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
