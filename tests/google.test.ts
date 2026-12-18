import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyGoogleIdToken } from "../src/lib/google";

const clientId = "test-client.apps.googleusercontent.com";
const nonce = "bir-martalik-nonce";
let privateKey: CryptoKey;
let keys: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256" };
  keys = createLocalJWKSet({ keys: [jwk] });
});

function token(claims: Record<string, unknown> = {}, opts: { iss?: string; aud?: string } = {}) {
  return new SignJWT({ email: "Ali@Gmail.com", email_verified: true, name: "Ali", nonce, ...claims })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setSubject("1234567890")
    .setIssuer(opts.iss ?? "https://accounts.google.com")
    .setAudience(opts.aud ?? clientId)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
}

const verify = async (t: Promise<string>, n = nonce) =>
  verifyGoogleIdToken(await t, { clientId, nonce: n, keys });

describe("Google ID token tekshiruvi", () => {
  it("to'g'ri token'dan profilni oladi", async () => {
    await expect(verify(token())).resolves.toEqual({
      sub: "1234567890",
      email: "ali@gmail.com",
      name: "Ali",
    });
  });

  it("ism bo'lmasa emaildan oladi", async () => {
    await expect(verify(token({ name: undefined }))).resolves.toMatchObject({ name: "ali" });
  });

  it("boshqa ilova uchun berilgan token'ni rad etadi", async () => {
    await expect(verify(token({}, { aud: "boshqa" }))).rejects.toThrow();
  });

  it("boshqa issuer'ni rad etadi", async () => {
    await expect(verify(token({}, { iss: "https://evil.example" }))).rejects.toThrow();
  });

  it("nonce mos kelmasa rad etadi", async () => {
    await expect(verify(token(), "boshqa-nonce")).rejects.toThrow();
    await expect(verify(token(), "")).rejects.toThrow();
  });

  it("tasdiqlanmagan emailni rad etadi", async () => {
    await expect(verify(token({ email_verified: false }))).rejects.toThrow();
  });

  it("boshqa kalit bilan imzolangan token'ni rad etadi", async () => {
    const other = await generateKeyPair("RS256");
    const forged = new SignJWT({ email: "a@b.c", email_verified: true, nonce })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setSubject("1")
      .setIssuer("https://accounts.google.com")
      .setAudience(clientId)
      .setExpirationTime("5m")
      .sign(other.privateKey);
    await expect(verify(forged)).rejects.toThrow();
  });
});
