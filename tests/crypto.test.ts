import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptForUser, encryptForUser, parseMasterKey } from "../src/lib/crypto";

const master = randomBytes(32);
const alice = "11111111-1111-4111-8111-111111111111";
const bob = "22222222-2222-4222-8222-222222222222";

describe("foydalanuvchi bo'yicha shifrlash", () => {
  it("shifrlab, qayta ochadi", () => {
    const sealed = encryptForUser(master, alice, "Salom, kundalik! ✨");
    expect(sealed).not.toContain("Salom");
    expect(decryptForUser(master, alice, sealed)).toBe("Salom, kundalik! ✨");
  });

  it("bir xil matn har safar boshqacha shifrlanadi", () => {
    expect(encryptForUser(master, alice, "x")).not.toBe(encryptForUser(master, alice, "x"));
  });

  it("boshqa foydalanuvchi ocha olmaydi", () => {
    const sealed = encryptForUser(master, alice, "maxfiy");
    expect(() => decryptForUser(master, bob, sealed)).toThrow();
  });

  it("o'zgartirilgan ma'lumotni rad etadi", () => {
    const parts = encryptForUser(master, alice, "maxfiy").split(".");
    parts[3] = Buffer.from("buzilgan").toString("base64url");
    expect(() => decryptForUser(master, alice, parts.join("."))).toThrow();
  });

  it("noto'g'ri uzunlikdagi kalitni qabul qilmaydi", () => {
    expect(() => parseMasterKey(randomBytes(16).toString("base64"))).toThrow();
    expect(() => parseMasterKey(undefined)).toThrow();
  });
});
