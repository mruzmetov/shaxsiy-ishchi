import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp as pgTimestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Supabase (Postgres). Vaqt ustunlari timestamptz (Date bo'lib qaytadi), sana ustunlari "YYYY-MM-DD"
// matni, pul miqdorlari numeric (matn ko'rinishida qaytadi).
//
// Har bir jadvalda RLS yoqilgan va policy yo'q: Supabase'ning ochiq (anon) API'si orqali hech kim
// hech narsa o'qiy olmaydi. Ilova bazaga faqat serverdan, DATABASE_URL orqali ulanadi.
// Yangi jadval qo'shsangiz, .enableRLS() ni unutmang.
const timestamp = (name: string) => pgTimestamp(name, { withTimezone: true });

const createdAt = () =>
  timestamp("created_at")
    .notNull()
    .defaultNow();

/** Har bir foydalanuvchiga tegishli jadvallar uchun umumiy ustunlar. */
const owned = () => ({
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  /** Clerk'dagi foydalanuvchi id'si ("user_..."). Birinchi kirishda bog'lanadi (src/lib/dal.ts). */
  clerkId: text("clerk_id").unique(),
  /** Sotib olingan, hali ishlatilmagan AI xabarlari (oy o'tsa ham yonmaydi). */
  paidCredits: integer("paid_credits").notNull().default(0),
  /** Premium obuna shu vaqtgacha amal qiladi (null yoki o'tgan sana = bepul tarif). */
  premiumUntil: timestamp("premium_until"),
  createdAt: createdAt(),
}).enableRLS();

export const projectStatus = [
  "rejada",
  "jarayonda",
  "tugallangan",
] as const;

export const projects = pgTable(
  "projects",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: projectStatus }).notNull().default("rejada"),
  },
  (t) => [index("projects_user_idx").on(t.userId)],
).enableRLS();

export const goalHorizon = ["qisqa", "orta", "uzoq"] as const;

export const goals = pgTable(
  "goals",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    horizon: text("horizon", { enum: goalHorizon }).notNull().default("orta"),
    targetDate: date("target_date"),
    done: boolean("done").notNull().default(false),
    /** 3D maket kaliti (src/lib/world/models.ts), bo'sh bo'lsa nomdan tanlanadi */
    visual: text("visual"),
  },
  (t) => [index("goals_user_idx").on(t.userId)],
).enableRLS();

/** Kundalik matni AES-256-GCM bilan shifrlangan holda saqlanadi. */
export const journalEntries = pgTable(
  "journal_entries",
  {
    ...owned(),
    entryDate: date("entry_date").notNull(),
    mood: text("mood"),
    contentEnc: text("content_enc").notNull(),
  },
  (t) => [index("journal_user_idx").on(t.userId, t.entryDate)],
).enableRLS();

export const meetings = pgTable(
  "meetings",
  {
    ...owned(),
    title: text("title").notNull(),
    withWhom: text("with_whom"),
    location: text("location"),
    startsAt: timestamp("starts_at").notNull(),
    notes: text("notes"),
  },
  (t) => [index("meetings_user_idx").on(t.userId, t.startsAt)],
).enableRLS();

export const dreams = pgTable(
  "dreams",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category"),
    achieved: boolean("achieved").notNull().default(false),
    visual: text("visual"),
  },
  (t) => [index("dreams_user_idx").on(t.userId)],
).enableRLS();

export const transactionKind = [
  "daromad",
  "xarajat",
] as const;

export const transactions = pgTable(
  "transactions",
  {
    ...owned(),
    kind: text("kind", { enum: transactionKind }).notNull(),
    amount: numeric("amount").notNull(),
    currency: text("currency").notNull().default("UZS"),
    category: text("category"),
    note: text("note"),
    occurredOn: date("occurred_on").notNull(),
  },
  (t) => [index("transactions_user_idx").on(t.userId, t.occurredOn)],
).enableRLS();

/** Omonat (bank depoziti). Olamda bank binosi bo'lib ko'rinadi. */
export const savings = pgTable(
  "savings",
  {
    ...owned(),
    bank: text("bank").notNull(),
    amount: numeric("amount").notNull(),
    currency: text("currency").notNull().default("UZS"),
    rate: numeric("rate"),
    note: text("note"),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
    depositedOn: date("deposited_on").notNull(),
  },
  (t) => [index("savings_user_idx").on(t.userId)],
).enableRLS();

/** Ko'nikma: 1-5 daraja. Olamda akademiya binosi (qavatlar = daraja). */
export const skills = pgTable(
  "skills",
  {
    ...owned(),
    name: text("name").notNull(),
    level: integer("level").notNull().default(1),
    category: text("category"),
    note: text("note"),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  },
  (t) => [index("skills_user_idx").on(t.userId)],
).enableRLS();

/** G'oya. Olamda yonib turgan chiroq ko'rinishida. */
export const ideas = pgTable(
  "ideas",
  {
    ...owned(),
    title: text("title").notNull(),
    note: text("note"),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  },
  (t) => [index("ideas_user_idx").on(t.userId)],
).enableRLS();

export const chatRole = ["user", "assistant"] as const;

/** Chat tarixi. Matn shifrlangan holda saqlanadi (seal). */
export const chatMessages = pgTable(
  "chat_messages",
  {
    ...owned(),
    role: text("role", { enum: chatRole }).notNull(),
    contentEnc: text("content_enc").notNull(),
    model: text("model"),
  },
  (t) => [index("chat_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

/** Oylik bepul AI so'rovlari hisoblagichi. period = "YYYY-MM" (Toshkent vaqti). */
export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    period: text("period").notNull(),
    used: integer("used").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.period] })],
).enableRLS();

export const purchaseKind = ["paket", "premium_oy", "premium_yil"] as const;

export const purchaseStatus = ["kutilmoqda", "tolangan", "bekor"] as const;

/** Xarid: xabar paketi yoki Premium obuna. To'lov tizimi (Stripe, Payme, Click, Uzum) providerRef orqali bog'lanadi. */
export const creditPurchases = pgTable(
  "credit_purchases",
  {
    ...owned(),
    kind: text("kind", { enum: purchaseKind }).notNull().default("paket"),
    messages: integer("messages").notNull().default(0),
    /** Premium uchun: necha oy qo'shiladi */
    months: integer("months").notNull().default(0),
    amountUzs: integer("amount_uzs").notNull(),
    status: text("status", { enum: purchaseStatus }).notNull().default("kutilmoqda"),
    provider: text("provider"),
    providerRef: text("provider_ref"),
    paidAt: timestamp("paid_at"),
  },
  (t) => [index("purchases_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

/** Foydalanuvchi fayli. Faylning o'zi Amazon S3'da, bu yerda faqat ma'lumoti. */
export const files = pgTable(
  "files",
  {
    ...owned(),
    /** S3'dagi manzil: u/<userId>/<uuid> */
    objectKey: text("object_key").notNull().unique(),
    /** Fayl nomi shifrlangan holda (seal) */
    nameEnc: text("name_enc").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    /** Brauzer S3'ga yuklab bo'lgach va server tekshirgach true bo'ladi */
    ready: boolean("ready").notNull().default(false),
  },
  (t) => [index("files_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

export type User = typeof users.$inferSelect;
