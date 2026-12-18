import Link from "next/link";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav className={`flex gap-4 text-xs text-zinc-500 ${className}`}>
      <Link href="/maxfiylik" className="hover:underline">
        Maxfiylik siyosati
      </Link>
      <Link href="/shartlar" className="hover:underline">
        Foydalanish shartlari
      </Link>
    </nav>
  );
}
