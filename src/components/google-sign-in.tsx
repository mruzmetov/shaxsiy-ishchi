"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { googleSignIn, startGoogleSignIn } from "@/app/(auth)/actions";

type CredentialResponse = { credential?: string };
type GoogleId = {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
  prompt: () => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

/**
 * Google bilan bir bosishda kirish yoki ro'yxatdan o'tish.
 * Sahifa ochilganda One Tap oynasi chiqadi, yonida "Google bilan kirish" tugmasi ham bor.
 */
export function GoogleSignIn({
  clientId,
  context = "signin",
}: {
  clientId: string;
  context?: "signin" | "signup";
}) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const onCredential = useCallback((res: CredentialResponse) => {
    if (!res.credential) return;
    const credential = res.credential;
    setError(undefined);
    startTransition(async () => {
      const state = await googleSignIn(credential);
      if (state?.error) setError(state.error);
    });
  }, []);

  useEffect(() => {
    const gid = window.google?.accounts.id;
    if (!scriptReady || !gid || !buttonRef.current) return;
    let cancelled = false;
    startGoogleSignIn().then((nonce) => {
      if (cancelled || !buttonRef.current) return;
      gid.initialize({
        client_id: clientId,
        nonce,
        callback: onCredential,
        auto_select: true,
        cancel_on_tap_outside: true,
        context,
        ux_mode: "popup",
        itp_support: true,
        use_fedcm_for_prompt: true,
        use_fedcm_for_button: true,
      });
      gid.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "pill",
        text: context === "signup" ? "signup_with" : "signin_with",
        locale: "uz",
        width: 320,
      });
      gid.prompt();
    });
    return () => {
      cancelled = true;
    };
  }, [scriptReady, clientId, context, onCredential]);

  return (
    <div className="grid gap-2">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div ref={buttonRef} className="flex min-h-11 justify-center" aria-busy={pending} />
      {pending && <p className="text-center text-sm text-zinc-500">Kirilmoqda...</p>}
      {error && (
        <p role="alert" className="text-center text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-4 flex items-center gap-3 text-xs text-zinc-400">
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      yoki
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}
