import "server-only";
import { decryptForUser, encryptForUser, parseMasterKey } from "./crypto";

let master: Buffer | undefined;
const key = () => (master ??= parseMasterKey(process.env.ENCRYPTION_KEY));

export const seal = (userId: string, text: string) => encryptForUser(key(), userId, text);
export const open = (userId: string, payload: string) => decryptForUser(key(), userId, payload);
