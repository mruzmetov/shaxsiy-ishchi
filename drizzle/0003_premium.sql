CREATE TYPE "public"."purchase_kind" AS ENUM('paket', 'premium_oy', 'premium_yil');--> statement-breakpoint
ALTER TABLE "credit_purchases" ALTER COLUMN "messages" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "credit_purchases" ADD COLUMN "kind" "purchase_kind" DEFAULT 'paket' NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_purchases" ADD COLUMN "months" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "premium_until" timestamp with time zone;