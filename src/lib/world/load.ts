import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dreams, goals, ideas, projects, savings, skills, transactions } from "@/db/schema";
import { formatDate, formatMoney } from "@/lib/format";
import { isModelKey3D, pickModel, type ModelKey3D } from "./models";
import { bankKey, flowKey, type WorldObject } from "./types";

const modelFor = (visual: string | null | undefined, ...text: (string | null | undefined)[]): ModelKey3D | undefined =>
  isModelKey3D(visual) ? visual : pickModel(text.filter(Boolean).join(" "));

const HORIZON: Record<string, string> = { qisqa: "Qisqa muddat", orta: "O'rta muddat", uzoq: "Uzoq muddat" };
const STATUS: Record<string, string> = { rejada: "Rejada", jarayonda: "Jarayonda", tugallangan: "Tugallangan" };
const TO_UZS: Record<string, number> = { UZS: 1, USD: 12_700, EUR: 13_500, RUB: 140 };

/** Summaga qarab bino kattaligi (1..5), taxminiy so'mda. */
export function moneyLevel(totals: Map<string, number>) {
  let uzs = 0;
  for (const [cur, v] of totals) uzs += v * (TO_UZS[cur] ?? 1);
  if (uzs < 1e6) return 1;
  return Math.min(5, Math.floor(Math.log10(uzs)) - 4);
}

const sumText = (totals: Map<string, number>) =>
  [...totals].map(([c, v]) => formatMoney(v, c)).join(", ");

const iso = (d: Date) => d.toISOString();
const opt = (label: string, value?: string | null) => (value ? [{ label, value }] : []);

type Group = {
  key: string;
  title: string;
  totals: Map<string, number>;
  items: string[];
  links: Set<string>;
  first: Date;
  count: number;
  rate?: string | null;
};

function addTo(map: Map<string, Group>, key: string, title: string, created: Date) {
  let g = map.get(key);
  if (!g) {
    g = { key, title, totals: new Map(), items: [], links: new Set(), first: created, count: 0 };
    map.set(key, g);
  }
  g.count++;
  if (created < g.first) g.first = created;
  return g;
}

/** Foydalanuvchining barcha ma'lumotlarini olam obyektlariga aylantiradi. */
export async function loadWorld(userId: string): Promise<WorldObject[]> {
  const [gs, sv, tx, sk, ids, ps, ds] = await Promise.all([
    db.select().from(goals).where(eq(goals.userId, userId)).orderBy(asc(goals.createdAt)),
    db.select().from(savings).where(eq(savings.userId, userId)).orderBy(asc(savings.createdAt)),
    db.select().from(transactions).where(eq(transactions.userId, userId)).orderBy(asc(transactions.createdAt)),
    db.select().from(skills).where(eq(skills.userId, userId)),
    db.select().from(ideas).where(eq(ideas.userId, userId)),
    db.select().from(projects).where(eq(projects.userId, userId)),
    db.select().from(dreams).where(eq(dreams.userId, userId)),
  ]);

  const out: WorldObject[] = [];
  const linked = new Map<string, number>();
  const goalLink = (id: string | null) => {
    if (!id) return [];
    const k = `maqsad:${id}`;
    linked.set(k, (linked.get(k) ?? 0) + 1);
    return [k];
  };

  // Banklar: bir bankdagi barcha omonatlar bitta binoda
  const banks = new Map<string, Group>();
  for (const s of sv) {
    const g = addTo(banks, bankKey(s.bank), s.bank, s.createdAt);
    g.totals.set(s.currency, (g.totals.get(s.currency) ?? 0) + Number(s.amount));
    g.items.push(`${formatDate(s.depositedOn)}: ${formatMoney(s.amount, s.currency)}${s.rate ? ` (${Number(s.rate)}%)` : ""}`);
    if (s.rate) g.rate = s.rate;
    goalLink(s.goalId).forEach((l) => g.links.add(l));
  }
  for (const g of banks.values()) {
    out.push({
      key: g.key,
      kind: "bank",
      title: g.title,
      subtitle: sumText(g.totals),
      level: moneyLevel(g.totals),
      details: [
        { label: "Jami omonat", value: sumText(g.totals) },
        { label: "Omonatlar soni", value: String(g.count) },
        ...opt("Foiz stavkasi", g.rate ? `${Number(g.rate)}% yillik` : null),
        ...g.items.slice(-5).map((v, i) => ({ label: i === 0 ? "Oxirgilari" : "", value: v })),
      ],
      links: [...g.links],
      createdAt: iso(g.first),
    });
  }

  // Bozor (xarajat) va ishxona (daromad): toifa bo'yicha
  const flows = new Map<string, Group>();
  for (const t of tx) {
    const cat = t.category || "boshqa";
    const g = addTo(flows, flowKey(t.kind, t.category), cat, t.createdAt);
    g.totals.set(t.currency, (g.totals.get(t.currency) ?? 0) + Number(t.amount));
    g.items.push(`${formatDate(t.occurredOn)}: ${formatMoney(t.amount, t.currency)}${t.note ? ` · ${t.note}` : ""}`);
  }
  for (const g of flows.values()) {
    const expense = g.key.startsWith("bozor:");
    out.push({
      key: g.key,
      kind: expense ? "bozor" : "ishxona",
      title: `${g.title[0].toUpperCase()}${g.title.slice(1)}`,
      subtitle: `${expense ? "−" : "+"}${sumText(g.totals)}`,
      level: moneyLevel(g.totals),
      details: [
        { label: expense ? "Jami xarajat" : "Jami daromad", value: sumText(g.totals) },
        { label: "Yozuvlar soni", value: String(g.count) },
        ...g.items.slice(-5).map((v, i) => ({ label: i === 0 ? "Oxirgilari" : "", value: v })),
      ],
      links: [],
      href: "/panel/moliya",
      createdAt: iso(g.first),
    });
  }

  for (const s of sk) {
    out.push({
      key: `konikma:${s.id}`,
      kind: "konikma",
      title: s.name,
      subtitle: `${s.level}/5 daraja`,
      level: s.level,
      details: [
        { label: "Daraja", value: `${"★".repeat(s.level)}${"☆".repeat(5 - s.level)}` },
        ...opt("Toifa", s.category),
        ...opt("Izoh", s.note),
      ],
      links: goalLink(s.goalId),
      createdAt: iso(s.createdAt),
    });
  }

  for (const i of ids) {
    out.push({
      key: `goya:${i.id}`,
      kind: "goya",
      title: i.title,
      level: 1,
      details: [...opt("Izoh", i.note), { label: "Qo'shilgan", value: formatDate(i.createdAt) }],
      links: goalLink(i.goalId),
      createdAt: iso(i.createdAt),
      model: modelFor(null, i.title, i.note),
    });
  }

  for (const p of ps) {
    out.push({
      key: `loyiha:${p.id}`,
      kind: "loyiha",
      title: p.title,
      subtitle: STATUS[p.status],
      level: p.status === "rejada" ? 1 : p.status === "jarayonda" ? 2 : 3,
      done: p.status === "tugallangan",
      details: [{ label: "Holati", value: STATUS[p.status] }, ...opt("Tavsif", p.description)],
      links: [],
      href: "/panel/loyihalar",
      createdAt: iso(p.createdAt),
      model: modelFor(null, p.title, p.description),
    });
  }

  for (const d of ds) {
    out.push({
      key: `orzu:${d.id}`,
      kind: "orzu",
      title: d.title,
      subtitle: d.achieved ? "Amalga oshdi" : undefined,
      level: 3,
      done: d.achieved,
      details: [...opt("Toifa", d.category), ...opt("Tavsif", d.description)],
      links: [],
      href: "/panel/orzular",
      createdAt: iso(d.createdAt),
      model: modelFor(d.visual, d.title, d.description, d.category),
    });
  }

  for (const g of gs) {
    const k = `maqsad:${g.id}`;
    out.push({
      key: k,
      kind: "maqsad",
      title: g.title,
      subtitle: g.targetDate ? `${formatDate(g.targetDate)} gacha` : HORIZON[g.horizon],
      level: g.horizon === "qisqa" ? 2 : g.horizon === "orta" ? 3 : 4,
      done: g.done,
      details: [
        { label: "Muddat", value: HORIZON[g.horizon] },
        ...opt("Sana", g.targetDate ? formatDate(g.targetDate) : null),
        ...opt("Tavsif", g.description),
        { label: "Bog'langan", value: `${linked.get(k) ?? 0} ta obyekt` },
        { label: "Holati", value: g.done ? "Bajarildi" : "Jarayonda" },
      ],
      links: [],
      href: "/panel/maqsadlar",
      createdAt: iso(g.createdAt),
      model: modelFor(g.visual, g.title, g.description),
    });
  }

  return out;
}
