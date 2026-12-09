import Link from "next/link";
import { site } from "@/config/site";

const modules = [
  ["Loyihalar", "Ishlaringiz va ularning holati"],
  ["Maqsadlar", "Qisqa, o'rta va uzoq muddatli maqsadlar"],
  ["Kundalik", "Shifrlangan shaxsiy yozuvlar"],
  ["Uchrashuvlar", "Kim bilan, qachon, qayerda"],
  ["Orzular", "Katta orzular ro'yxati"],
  ["Moliya", "Daromad va xarajatlar hisobi"],
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-emerald-700">{site.name}</h1>
        <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-400">{site.tagline}</p>
        <div className="mt-6 flex gap-3">
          <Link href="/royxat" className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">
            Boshlash
          </Link>
          <Link href="/kirish" className="rounded-lg px-4 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800">
            Kirish
          </Link>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map(([title, text]) => (
          <li key={title} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="font-medium">{title}</p>
            <p className="text-sm text-zinc-500">{text}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-zinc-500">
        Ma&apos;lumotlaringiz faqat sizga ko&apos;rinadi. Kundalik yozuvlari bazada shifrlangan holda saqlanadi.
      </p>
    </main>
  );
}
