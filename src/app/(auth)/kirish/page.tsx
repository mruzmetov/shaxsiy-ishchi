import Link from "next/link";
import { connection } from "next/server";
import { ActionForm } from "@/components/action-form";
import { GoogleSignIn, OrDivider } from "@/components/google-sign-in";
import { Card, Input, Label } from "@/components/ui";
import { login } from "../actions";

export const metadata = { title: "Kirish" };

export default async function LoginPage() {
  // Client ID production'da Cloudflare o'zgaruvchisidan so'rov vaqtida o'qiladi.
  await connection();
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  return (
    <Card>
      <h1 className="mb-4 text-lg font-semibold">Kirish</h1>
      {googleClientId && (
        <>
          <GoogleSignIn clientId={googleClientId} context="signin" />
          <OrDivider />
        </>
      )}
      <ActionForm action={login} submitLabel="Kirish">
        <Label text="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Label>
        <Label text="Parol">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Label>
      </ActionForm>
      <p className="mt-4 text-sm text-zinc-500">
        Hisobingiz yo&apos;qmi?{" "}
        <Link href="/royxat" className="text-emerald-700 hover:underline">
          Ro&apos;yxatdan o&apos;ting
        </Link>
      </p>
    </Card>
  );
}
