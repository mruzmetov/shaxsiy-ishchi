import Link from "next/link";
import { site } from "@/config/site";
import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/dal";
import { Nav } from "./nav";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:flex-row md:p-6">
      <aside className="flex flex-col gap-4 md:w-56 md:shrink-0">
        <Link href="/panel" className="px-3 text-xl font-semibold text-emerald-700">
          {site.name}
        </Link>
        <Nav />
        <div className="px-3 text-sm text-zinc-500">
          <p className="truncate font-medium text-zinc-700 dark:text-zinc-300">{user.name}</p>
          <p className="truncate">{user.email}</p>
          <LogoutButton className="-mx-3 mt-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800" />
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
