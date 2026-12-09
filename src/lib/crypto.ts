import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Foydalanuvchi ma'lumotlarini shifrlash (AES-256-GCM).
 * Har bir foydalanuvchi uchun alohida kalit asosiy kalitdan HKDF orqali olinadi,
 * shuning uchun bir foydalanuvchining shifrlangan matnini boshqasining kaliti bilan ochib bo'lmaydi.
 * Format: v1.<iv>.<tag>.<ciphertext> (base64url)
 */
const VERSION = "v1";

export function parseMasterKey(raw: string | undefined): Buffer {
  if (!raw) throw new Error("ENCRYPTION_KEY o'rnatilmagan");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("ENCRYPTION_KEY 32 baytlik base64 qiymat bo'lishi kerak");
  }
  return key;
}

function userKey(master: Buffer, userId: string): Buffer {
  return Buffer.from(hkdfSync("sha256", master, userId, "user-data-v1", 32));
}

export function encryptForUser(master: Buffer, userId: string, plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", userKey(master, userId), iv);
  cipher.setAAD(Buffer.from(userId));
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv, tag, ct]
    .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
    .join(".");
}

export function decryptForUser(master: Buffer, userId: string, payload: string): string {
  const [version, iv, tag, ct] = payload.split(".");
  if (version !== VERSION || !iv || !tag || ct === undefined) {
    throw new Error("Shifrlangan ma'lumot formati noto'g'ri");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    userKey(master, userId),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ct, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
