# Cloudflare'ga joylash

Ilova [OpenNext](https://opennext.js.org/cloudflare) adapteri orqali Cloudflare Workers'da ishlaydi, baza esa Cloudflare D1 (SQLite).

## 1. D1 bazasini yaratish (bir marta)

Cloudflare paneli: **Storage & Databases → D1 SQL Database → Create**, nomi `shaxsiy-panel-db`.
Yaratilgan bazaning **Database ID** sini `wrangler.jsonc` dagi `database_id` ga yozing (bu maxfiy emas).

## 2. Workers Builds (GitHub orqali avtomatik)

**Workers & Pages → Create → Import a repository**, `shaxsiy-ishchi`:

| Sozlama | Qiymat |
| --- | --- |
| Worker nomi | `shaxsiy-ishchi` (wrangler.jsonc dagi `name` bilan bir xil) |
| Branch | `main` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npm run db:migrate:remote && npx opennextjs-cloudflare deploy` |

## 3. Maxfiy qiymatlar

Worker → **Settings → Variables and Secrets** (Runtime):

- `ENCRYPTION_KEY`: `openssl rand -base64 32`. Yo'qolsa, shifrlangan yozuvlarni tiklab bo'lmaydi.
- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`: ixtiyoriy.

## Lokal

- `npm run db:migrate`, keyin `npm run dev`: lokal D1 nusxasi bilan ishlaydi.
- `npm run preview`: Workers muhitida (workerd) sinash; `.dev.vars` ga `ENCRYPTION_KEY` yozing.

## Workers uchun qilingan moslashlar

- Parol xeshlash: Web Crypto PBKDF2-SHA256, 100 000 iteratsiya.
- D1 interaktiv tranzaksiyani qo'llamaydi: to'lovni tasdiqlash holatni atomar o'zgartirish va bitta SQL bilan muddat qo'shish orqali qilinadi (`src/lib/billing.ts`).
- `proxy.ts` Node middleware sifatida ishlaydi; OpenNext buni hozircha "eksperimental" deb belgilaydi.
