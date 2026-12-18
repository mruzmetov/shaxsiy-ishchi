import { connection } from "next/server";
import { GoogleSignIn } from "@/components/google-sign-in";
import { LegalLinks } from "@/components/legal-links";
import { Card } from "@/components/ui";

export const metadata = { title: "Kirish" };

export default async function LoginPage() {
  // Client ID production'da Cloudflare o'zgaruvchisidan so'rov vaqtida o'qiladi.
  await connection();
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  return (
    <Card>
      <h1 className="mb-1 text-lg font-semibold">Kirish</h1>
      <p className="mb-4 text-sm text-zinc-500">
        Google hisobingiz bilan bir bosishda kiring. Hisobingiz bo&apos;lmasa, avtomatik yaratiladi.
      </p>
      {googleClientId ? (
        <GoogleSignIn clientId={googleClientId} />
      ) : (
        <p role="alert" className="text-sm text-red-600">
          Google bilan kirish hali sozlanmagan (GOOGLE_CLIENT_ID).
        </p>
      )}
      <p className="mt-4 text-xs text-zinc-500">
        Kirish orqali siz foydalanish shartlari va maxfiylik siyosatiga rozilik bildirasiz.
      </p>
      <LegalLinks className="mt-2" />
    </Card>
  );
}
