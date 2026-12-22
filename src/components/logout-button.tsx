"use client";

import { useClerk } from "@clerk/nextjs";

export function LogoutButton({ className }: { className?: string }) {
  const { signOut } = useClerk();
  return (
    <button type="button" className={className} onClick={() => signOut({ redirectUrl: "/kirish" })}>
      Chiqish
    </button>
  );
}
