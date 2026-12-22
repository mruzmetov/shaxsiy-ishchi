import { SignIn } from "@clerk/nextjs";
import { LegalLinks } from "@/components/legal-links";

export const metadata = { title: "Kirish" };

/** Kirish usullari (faqat Google) Clerk panelida sozlanadi: docs/JOYLASH.md. */
export default function LoginPage() {
  return (
    <div className="flex flex-col items-center">
      <SignIn withSignUp fallbackRedirectUrl="/olam" signUpFallbackRedirectUrl="/olam" />
      <p className="mt-4 text-center text-xs text-zinc-500">
        Kirish orqali siz foydalanish shartlari va maxfiylik siyosatiga rozilik bildirasiz.
      </p>
      <LegalLinks className="mt-2" />
    </div>
  );
}
