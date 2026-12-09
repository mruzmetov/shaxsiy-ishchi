import {
  boolean,
  date,
  index,
  numeric,
  pgEnum,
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

export type User = typeof users.$inferSelect;
