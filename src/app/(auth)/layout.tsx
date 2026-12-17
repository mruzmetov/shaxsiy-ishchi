import Link from "next/link";
import { site } from "@/config/site";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-6 block text-center text-2xl font-semibold text-emerald-700">
          {site.name}
        </Link>
        {children}
      </div>
    </main>
  );
}
