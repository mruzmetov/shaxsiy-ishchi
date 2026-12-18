import { index, integer, numeric, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Cloudflare D1 (SQLite). Vaqt ustunlari millisekundlarda saqlanadi va Date bo'lib qaytadi,
// sana ustunlari "YYYY-MM-DD" matni, pul miqdorlari numeric (matn ko'rinishida qaytadi).
const uuid = (name: string) => text(name);
const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const date = (name: string) => text(name);
const boolean = (name: string) => integer(name, { mode: "boolean" });
const newId = () => crypto.randomUUID();

const createdAt = () =>
  timestamp("created_at")
    .notNull()
    .$defaultFn(() => new Date());

/** Har bir foydalanuvchiga tegishli jadvallar uchun umumiy ustunlar. */
const owned = () => ({
  id: uuid("id").primaryKey().$defaultFn(newId),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const users = sqliteTable("users", {
  id: uuid("id").primaryKey().$defaultFn(newId),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  /** Faqat Google orqali kirgan foydalanuvchida bo'sh satr (parol bilan kirib bo'lmaydi). */
  passwordHash: text("password_hash").notNull(),
  /** Google hisobining doimiy id'si ("sub"), Google bilan kirish uchun. */
  googleSub: text("google_sub").unique(),
  /** Sotib olingan, hali ishlatilmagan AI xabarlari (oy o'tsa ham yonmaydi). */
  paidCredits: integer("paid_credits").notNull().default(0),
  /** Premium obuna shu vaqtgacha amal qiladi (null yoki o'tgan sana = bepul tarif). */
  premiumUntil: timestamp("premium_until"),
  createdAt: createdAt(),
});

/** Sessiya: cookie'dagi tokenning SHA-256 xeshi saqlanadi, tokenning o'zi emas. */
export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const projectStatus = [
  "rejada",
  "jarayonda",
  "tugallangan",
] as const;

export const projects = sqliteTable(
  "projects",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: projectStatus }).notNull().default("rejada"),
  },
  (t) => [index("projects_user_idx").on(t.userId)],
);

export const goalHorizon = ["qisqa", "orta", "uzoq"] as const;

export const goals = sqliteTable(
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
);

/** Kundalik matni AES-256-GCM bilan shifrlangan holda saqlanadi. */
export const journalEntries = sqliteTable(
  "journal_entries",
  {
    ...owned(),
    entryDate: date("entry_date").notNull(),
    mood: text("mood"),
    contentEnc: text("content_enc").notNull(),
  },
  (t) => [index("journal_user_idx").on(t.userId, t.entryDate)],
);

export const meetings = sqliteTable(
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
);

export const dreams = sqliteTable(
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
);

export const transactionKind = [
  "daromad",
  "xarajat",
] as const;

export const transactions = sqliteTable(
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
);

/** Omonat (bank depoziti). Olamda bank binosi bo'lib ko'rinadi. */
export const savings = sqliteTable(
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
);

/** Ko'nikma: 1-5 daraja. Olamda akademiya binosi (qavatlar = daraja). */
export const skills = sqliteTable(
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
);

/** G'oya. Olamda yonib turgan chiroq ko'rinishida. */
export const ideas = sqliteTable(
  "ideas",
  {
    ...owned(),
    title: text("title").notNull(),
    note: text("note"),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  },
  (t) => [index("ideas_user_idx").on(t.userId)],
);

export const chatRole = ["user", "assistant"] as const;

/** Chat tarixi. Matn shifrlangan holda saqlanadi (seal). */
export const chatMessages = sqliteTable(
  "chat_messages",
  {
    ...owned(),
    role: text("role", { enum: chatRole }).notNull(),
    contentEnc: text("content_enc").notNull(),
    model: text("model"),
  },
  (t) => [index("chat_user_idx").on(t.userId, t.createdAt)],
);

/** Oylik bepul AI so'rovlari hisoblagichi. period = "YYYY-MM" (Toshkent vaqti). */
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    period: text("period").notNull(),
    used: integer("used").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.period] })],
);

export const purchaseKind = ["paket", "premium_oy", "premium_yil"] as const;

export const purchaseStatus = ["kutilmoqda", "tolangan", "bekor"] as const;

/** Xarid: xabar paketi yoki Premium obuna. To'lov tizimi (Payme/Click/Uzum) providerRef orqali bog'lanadi. */
export const creditPurchases = sqliteTable(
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
);

export type User = typeof users.$inferSelect;
