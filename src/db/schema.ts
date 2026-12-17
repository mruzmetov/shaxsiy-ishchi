import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  primaryKey,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Har bir foydalanuvchiga tegishli jadvallar uchun umumiy ustunlar. */
const owned = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Sotib olingan, hali ishlatilmagan AI xabarlari (oy o'tsa ham yonmaydi). */
  paidCredits: integer("paid_credits").notNull().default(0),
  /** Premium obuna shu vaqtgacha amal qiladi (null yoki o'tgan sana = bepul tarif). */
  premiumUntil: timestamp("premium_until", { withTimezone: true }),
  createdAt: createdAt(),
});

/** Sessiya: cookie'dagi tokenning SHA-256 xeshi saqlanadi, tokenning o'zi emas. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const projectStatus = pgEnum("project_status", [
  "rejada",
  "jarayonda",
  "tugallangan",
]);

export const projects = pgTable(
  "projects",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    status: projectStatus("status").notNull().default("rejada"),
  },
  (t) => [index("projects_user_idx").on(t.userId)],
);

export const goalHorizon = pgEnum("goal_horizon", ["qisqa", "orta", "uzoq"]);

export const goals = pgTable(
  "goals",
  {
    ...owned(),
    title: text("title").notNull(),
    description: text("description"),
    horizon: goalHorizon("horizon").notNull().default("orta"),
    targetDate: date("target_date"),
    done: boolean("done").notNull().default(false),
    /** 3D maket kaliti (src/lib/world/models.ts), bo'sh bo'lsa nomdan tanlanadi */
    visual: text("visual"),
  },
  (t) => [index("goals_user_idx").on(t.userId)],
);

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
);

export const meetings = pgTable(
  "meetings",
  {
    ...owned(),
    title: text("title").notNull(),
    withWhom: text("with_whom"),
    location: text("location"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    notes: text("notes"),
  },
  (t) => [index("meetings_user_idx").on(t.userId, t.startsAt)],
);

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
);

export const transactionKind = pgEnum("transaction_kind", [
  "daromad",
  "xarajat",
]);

export const transactions = pgTable(
  "transactions",
  {
    ...owned(),
    kind: transactionKind("kind").notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("UZS"),
    category: text("category"),
    note: text("note"),
    occurredOn: date("occurred_on").notNull(),
  },
  (t) => [index("transactions_user_idx").on(t.userId, t.occurredOn)],
);

/** Omonat (bank depoziti). Olamda bank binosi bo'lib ko'rinadi. */
export const savings = pgTable(
  "savings",
  {
    ...owned(),
    bank: text("bank").notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("UZS"),
    rate: numeric("rate", { precision: 5, scale: 2 }),
    note: text("note"),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
    depositedOn: date("deposited_on").notNull(),
  },
  (t) => [index("savings_user_idx").on(t.userId)],
);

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
);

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
);

export const chatRole = pgEnum("chat_role", ["user", "assistant"]);

/** Chat tarixi. Matn shifrlangan holda saqlanadi (seal). */
export const chatMessages = pgTable(
  "chat_messages",
  {
    ...owned(),
    role: chatRole("role").notNull(),
    contentEnc: text("content_enc").notNull(),
    model: text("model"),
  },
  (t) => [index("chat_user_idx").on(t.userId, t.createdAt)],
);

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
);

export const purchaseKind = pgEnum("purchase_kind", ["paket", "premium_oy", "premium_yil"]);

export const purchaseStatus = pgEnum("purchase_status", ["kutilmoqda", "tolangan", "bekor"]);

/** Xarid: xabar paketi yoki Premium obuna. To'lov tizimi (Payme/Click/Uzum) providerRef orqali bog'lanadi. */
export const creditPurchases = pgTable(
  "credit_purchases",
  {
    ...owned(),
    kind: purchaseKind("kind").notNull().default("paket"),
    messages: integer("messages").notNull().default(0),
    /** Premium uchun: necha oy qo'shiladi */
    months: integer("months").notNull().default(0),
    amountUzs: integer("amount_uzs").notNull(),
    status: purchaseStatus("status").notNull().default("kutilmoqda"),
    provider: text("provider"),
    providerRef: text("provider_ref"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("purchases_user_idx").on(t.userId, t.createdAt)],
);

export type User = typeof users.$inferSelect;
