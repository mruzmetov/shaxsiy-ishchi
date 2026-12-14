import { describe, expect, it } from "vitest";
import { parseAmount, parseDemo } from "../src/lib/ai/demo";
import { layoutWorld } from "../src/lib/world/layout";
import { bankKey, flowKey } from "../src/lib/world/types";

describe("parseAmount", () => {
  it("raqamlar va ko'paytiruvchilar", () => {
    expect(parseAmount("1000000 so'm")).toEqual({ amount: 1_000_000, currency: "UZS" });
    expect(parseAmount("1 000 000 so'm")).toEqual({ amount: 1_000_000, currency: "UZS" });
    expect(parseAmount("1,5 mln")).toEqual({ amount: 1_500_000, currency: "UZS" });
    expect(parseAmount("500 ming so'm")).toEqual({ amount: 500_000, currency: "UZS" });
    expect(parseAmount("$300")).toEqual({ amount: 300, currency: "USD" });
    expect(parseAmount("200 dollar")).toEqual({ amount: 200, currency: "USD" });
  });
});

describe("parseDemo", () => {
  it("omonat → bank", () => {
    const [i] = parseDemo("Men Kapitalbankka 1000000 so'm omonat qo'ydim, 20% foiz bilan");
    expect(i.type).toBe("omonat");
    if (i.type !== "omonat") return;
    expect(i.data.bank).toBe("Kapitalbank");
    expect(i.data.amount).toBe(1_000_000);
    expect(i.data.rate).toBe(20);
  });
  it("nomsiz bank", () => {
    const [i] = parseDemo("omonatga 1000000 so'm qo'ydim");
    expect(i.type).toBe("omonat");
    if (i.type === "omonat") expect(i.data.bank).toBe("Bank");
  });
  it("xarajat toifasi", () => {
    const [i] = parseDemo("Taksiga 25 ming so'm to'ladim");
    expect(i).toMatchObject({ type: "tranzaksiya", data: { kind: "xarajat", amount: 25_000, category: "transport" } });
  });
  it("daromad", () => {
    const [i] = parseDemo("Bu oy 8 mln maosh oldim");
    expect(i).toMatchObject({ type: "tranzaksiya", data: { kind: "daromad", category: "maosh" } });
  });
  it("maqsad, ko'nikma, g'oya, orzu, loyiha", () => {
    const res = parseDemo(
      "3 yilda uy sotib olmoqchiman. Python ni yaxshi bilaman. G'oya: Toshkentda kofe do'koni. Orzuim Yaponiyaga borish. Yangi loyiha boshladim: shaxsiy panel.",
    );
    expect(res.map((r) => r.type)).toEqual(["maqsad", "konikma", "goya", "orzu", "loyiha"]);
    expect(res[0]).toMatchObject({ data: { horizon: "orta" } });
    expect(res[1]).toMatchObject({ data: { name: "Python", level: 4 } });
    expect(res[4]).toMatchObject({ data: { status: "jarayonda" } });
  });
  it("tushunilmagan matn bo'sh qaytadi", () => {
    expect(parseDemo("salom")).toEqual([]);
  });
});

describe("olam", () => {
  it("kalitlar barqaror", () => {
    expect(bankKey(" Kapitalbank ")).toBe("bank:kapitalbank");
    expect(flowKey("xarajat", "Oziq-ovqat")).toBe("bozor:oziq-ovqat");
    expect(flowKey("daromad", null)).toBe("ishxona:boshqa");
  });
  it("joylashuv deterministik va ustma-ust tushmaydi", () => {
    const objs = Array.from({ length: 9 }, (_, i) => ({
      key: `goya:${i}`,
      kind: "goya" as const,
      title: `${i}`,
      level: 1,
      details: [],
      links: [],
      createdAt: new Date(2026, 0, i + 1).toISOString(),
    }));
    const a = layoutWorld(objs);
    const b = layoutWorld([...objs].reverse());
    expect(a.placed.map((p) => [p.key, p.x, p.z])).toEqual(
      [...b.placed].sort((x, y) => x.createdAt.localeCompare(y.createdAt)).map((p) => [p.key, p.x, p.z]),
    );
    expect(new Set(a.placed.map((p) => `${p.x},${p.z}`)).size).toBe(9);
  });
});

describe("linkGoal", () => {
  const goals = [
    { id: "g1", title: "3 yilda uy sotib olish" },
    { id: "g2", title: "Yaponiyaga sayohat" },
  ];
  it("'uchun' bo'lsa mos maqsadni topadi", async () => {
    const { linkGoal } = await import("../src/lib/ai/demo");
    expect(linkGoal("Uy uchun Kapitalbankka 1 mln omonat qo'ydim", goals)).toBe("g1");
    expect(linkGoal("Yaponiyaga sayohat uchun yapon tilini o'rganyapman", goals)).toBe("g2");
    expect(linkGoal("Kapitalbankka 1 mln omonat qo'ydim", goals)).toBeUndefined();
  });
});

describe("tarif", () => {
  it("bepul limit, keyin sotib olingan xabarlar", async () => {
    const { quotaFrom, TARIF } = await import("../src/config/tarif");
    expect(quotaFrom("2026-12", 0, 0)).toMatchObject({ freeLeft: TARIF.freeMonthly, paidLeft: 0, left: 100 });
    expect(quotaFrom("2026-12", 100, 0).left).toBe(0);
    expect(quotaFrom("2026-12", 100, 100)).toMatchObject({ freeLeft: 0, paidLeft: 100, left: 100 });
    expect(quotaFrom("2026-12", 120, -1).left).toBe(0);
  });
  it("Premium: oyiga 1000 ta, muddat oxiridan uzayadi", async () => {
    const { quotaFrom, extendPremium, isPremium } = await import("../src/config/tarif");
    expect(quotaFrom("2026-12", 150, 0, true)).toMatchObject({ monthly: 1000, freeLeft: 850, left: 850 });
    const now = new Date("2026-12-10T00:00:00Z");
    expect(extendPremium(null, 1, now).toISOString()).toBe("2027-01-10T00:00:00.000Z");
    expect(extendPremium(new Date("2026-12-20T00:00:00Z"), 12, now).toISOString()).toBe("2027-12-20T00:00:00.000Z");
    expect(extendPremium(new Date("2026-11-01T00:00:00Z"), 1, now).toISOString()).toBe("2027-01-10T00:00:00.000Z");
    expect(isPremium(new Date("2026-12-09T00:00:00Z"), now)).toBe(false);
    expect(isPremium(null, now)).toBe(false);
  });
  it("davr Toshkent vaqti bo'yicha", async () => {
    const { periodOf } = await import("../src/config/tarif");
    // 31-dekabr 20:30 UTC = 1-yanvar 01:30 Toshkent
    expect(periodOf(new Date("2026-12-31T20:30:00Z"))).toBe("2027-01");
  });
});

describe("orzular va maketlar", () => {
  it("ro'yxat va kontekst", async () => {
    const { parseDemo } = await import("../src/lib/ai/demo");
    const a = parseDemo("Mening shunday orzularim bor: iPhone 18 Pro Max olish, Yaponiyaga borish va uy qurish");
    expect(a.map((i) => [i.type, "title" in i.data && i.data.title])).toEqual([
      ["orzu", "iPhone 18 Pro Max"],
      ["orzu", "Yaponiyaga borish"],
      ["orzu", "Uy qurish"],
    ]);
    const b = parseDemo("Mening shunday orzularim bor. iPhone 18 Pro Max olaman. Tesla sotib olaman.");
    expect(b.map((i) => i.type)).toEqual(["orzu", "orzu"]);
    expect(b[0]).toMatchObject({ data: { title: "iPhone 18 Pro Max" } });
    const c = parseDemo("iPhone 18 pro max olaman");
    expect(c[0]).toMatchObject({ type: "maqsad", data: { title: "iPhone 18 pro max" } });
  });
  it("pickModel", async () => {
    const { pickModel } = await import("../src/lib/world/models");
    expect(pickModel("iPhone 18 Pro Max")).toBe("telefon");
    expect(pickModel("Yaponiyaga borish")).toBe("samolyot");
    expect(pickModel("Uy qurish")).toBe("uy");
    expect(pickModel("Uylanish")).toBe("uzuk");
    expect(pickModel("Tesla Model Y")).toBe("mashina");
    expect(pickModel("Apple Watch")).toBe("soat");
    expect(pickModel("O'z startapimni ochish")).toBe("raketa");
    expect(pickModel("Baxtli bo'lish")).toBe("yurak");
    expect(pickModel("Nimadir")).toBeUndefined();
  });
});

describe("sahna", () => {
  it("orollar faqat ma'lumot yoki chaqiruv bo'lsa ko'rinadi, narsalar ustma-ust tushmaydi", async () => {
    const { sceneLayout } = await import("../src/lib/world/scene-layout");
    expect(sceneLayout([])).toEqual([]);
    expect(sceneLayout([], ["orzular"]).map((i) => i.zone)).toEqual(["orzular"]);
    const objs = Array.from({ length: 14 }, (_, i) => ({
      key: `orzu:${i}`,
      kind: "orzu" as const,
      title: `${i}`,
      level: 3,
      details: [],
      links: [],
      createdAt: new Date(2026, 0, i + 1).toISOString(),
    }));
    const [island] = sceneLayout(objs);
    const pts = island.items.map((p) => p.pos);
    for (let a = 0; a < pts.length; a++)
      for (let b = a + 1; b < pts.length; b++)
        expect(Math.hypot(pts[a][0] - pts[b][0], pts[a][2] - pts[b][2])).toBeGreaterThan(1.9);
    expect(island.radius).toBeGreaterThan(Math.max(...pts.map((p) => Math.hypot(p[0] - island.center[0], p[2] - island.center[2]))));
  });
});

describe("kontekst", () => {
  it("'qilaman' va 'uyimni'", async () => {
    const { parseDemo } = await import("../src/lib/ai/demo");
    const { pickModel } = await import("../src/lib/world/models");
    expect(parseDemo("Yaponiyaga sayohat qilaman. O'z uyimni quraman.", "orzu").map((i) => i.type)).toEqual(["orzu", "orzu"]);
    expect(pickModel("O'z uyimni quraman")).toBe("uy");
  });
});

describe("maydon", () => {
  it("hozirgi narsalar yerda, kelajak bulutlarda", async () => {
    const { fieldLayout, SKY_Y } = await import("../src/lib/world/field-layout");
    const mk = (key: string, kind: string, extra = {}) => ({
      key,
      kind: kind as never,
      title: key,
      level: 2,
      details: [],
      links: [],
      createdAt: new Date(2026, 0, key.length).toISOString(),
      ...extra,
    });
    const res = fieldLayout([
      mk("bank:a", "bank"),
      mk("konikma:1", "konikma"),
      mk("orzu:1", "orzu"),
      mk("maqsad:1", "maqsad"),
      mk("maqsad:22", "maqsad", { done: true }),
      mk("loyiha:1", "loyiha", { level: 1 }),
      mk("loyiha:22", "loyiha", { level: 2 }),
      mk("goya:1", "goya"),
    ]);
    const layer = Object.fromEntries(res.items.map((i) => [i.key, i.layer]));
    expect(layer).toEqual({
      "bank:a": "yer",
      "konikma:1": "yer",
      "loyiha:22": "yer",
      "maqsad:22": "yer",
      "orzu:1": "bulut",
      "maqsad:1": "bulut",
      "loyiha:1": "bulut",
      "goya:1": "bulut",
    });
    expect(res.items.filter((i) => i.layer === "bulut").every((i) => i.pos[1] >= SKY_Y)).toBe(true);
    expect(res.zones.map((z) => z.key)).toEqual(["moliya", "bilim", "ishlar", "yutuqlar"]);
    const pts = res.items.map((i) => i.pos);
    for (let a = 0; a < pts.length; a++)
      for (let b = a + 1; b < pts.length; b++)
        expect(Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2])).toBeGreaterThan(2);
  });
});
