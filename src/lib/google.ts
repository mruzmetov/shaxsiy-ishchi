import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/**
 * Google Identity Services (One Tap va "Google bilan kirish" tugmasi) qaytargan
 * ID token'ni tekshirish. Imzo Google'ning ochiq kalitlari bilan, `aud` bizning
 * Client ID, `iss` Google, muddat va bir martalik `nonce` tekshiriladi.
 */
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

let googleKeys: JWTVerifyGetKey | undefined;
const defaultKeys = () =>
  (googleKeys ??= createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs")));

export type GoogleProfile = { sub: string; email: string; name: string };

export async function verifyGoogleIdToken(
  token: string,
  opts: { clientId: string; nonce: string; keys?: JWTVerifyGetKey },
): Promise<GoogleProfile> {
  const { payload } = await jwtVerify(token, opts.keys ?? defaultKeys(), {
    issuer: GOOGLE_ISSUERS,
    audience: opts.clientId,
    algorithms: ["RS256"],
    clockTolerance: 30,
  });
  if (!opts.nonce || payload.nonce !== opts.nonce) throw new Error("nonce mos emas");
  if (payload.email_verified !== true) throw new Error("email tasdiqlanmagan");
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!sub || !email) throw new Error("token'da sub yoki email yo'q");
  const rawName = typeof payload.name === "string" ? payload.name.trim() : "";
  return { sub, email, name: (rawName || email.split("@")[0]).slice(0, 80) };
}
