import Link from "next/link";
import { LegalLinks } from "@/components/legal-links";
import { site } from "@/config/site";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
      <Link href="/" className="text-xl font-semibold text-emerald-700">
        {site.name}
      </Link>
      <article className="mt-6 space-y-4 text-sm leading-6 text-zinc-700 dark:text-zinc-300 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:text-zinc-900 dark:[&_h1]:text-zinc-100 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-zinc-900 dark:[&_h2]:text-zinc-100 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </article>
      <LegalLinks className="mt-10" />
    </main>
  );
}
