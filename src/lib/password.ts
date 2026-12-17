import "server-only";

// Cloudflare Workers'da native modullar (argon2) ishlamaydi, shuning uchun
// Web Crypto'dagi PBKDF2-SHA256 ishlatiladi. 100 000 iteratsiya Workers
// ruxsat bergan eng yuqori qiymat. Format: pbkdf2$<iter>$<salt>$<hash> (base64)
const ITER = 100_000;
const enc = new TextEncoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iter: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await derive(password, salt, ITER))}`;
}

export async function verifyPassword(hashed: string, password: string) {
  const [alg, iter, salt, hash] = hashed.split("$");
  if (alg !== "pbkdf2" || !iter || !salt || !hash) return false;
  try {
    const a = await derive(password, unb64(salt), Number(iter));
    const b = unb64(hash);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  } catch {
    return false;
  }
}
