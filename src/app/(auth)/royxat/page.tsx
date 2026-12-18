import Link from "next/link";
import { connection } from "next/server";
import { ActionForm } from "@/components/action-form";
import { GoogleSignIn, OrDivider } from "@/components/google-sign-in";
import { Card, Input, Label } from "@/components/ui";
import { register } from "../actions";

export const metadata = { title: "Ro'yxatdan o'tish" };

export default async function RegisterPage() {
  // Client ID production'da Cloudflare o'zgaruvchisidan so'rov vaqtida o'qiladi.
  await connection();
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  return (
    <Card>
      <h1 className="mb-4 text-lg font-semibold">Ro&apos;yxatdan o&apos;tish</h1>
      {googleClientId && (
        <>
          <GoogleSignIn clientId={googleClientId} context="signup" />
          <OrDivider />
        </>
      )}
      <ActionForm action={register} submitLabel="Hisob yaratish">
        <Label text="Ism">
          <Input name="name" autoComplete="name" required />
        </Label>
        <Label text="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Label>
        <Label text="Parol (kamida 10 belgi)">
          <Input name="password" type="password" autoComplete="new-password" minLength={10} required />
        </Label>
      </ActionForm>
      <p className="mt-4 text-sm text-zinc-500">
        Hisobingiz bormi?{" "}
        <Link href="/kirish" className="text-emerald-700 hover:underline">
          Kirish
        </Link>
      </p>
    </Card>
  );
}
