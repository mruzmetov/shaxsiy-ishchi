"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/forms";
import { Button } from "./ui";

export function ActionForm({
  action,
  children,
  submitLabel = "Saqlash",
  className = "grid gap-3",
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saqlanmoqda..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
