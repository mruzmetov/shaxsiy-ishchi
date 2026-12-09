import "server-only";
import { hash, verify } from "@node-rs/argon2";

// OWASP tavsiyasi: Argon2id, 19 MiB xotira, 2 iteratsiya
const opts = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string) => hash(password, opts);
export const verifyPassword = (hashed: string, password: string) =>
  verify(hashed, password).catch(() => false);
