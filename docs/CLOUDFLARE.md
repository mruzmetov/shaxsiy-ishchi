# Cloudflare'ga joylash

Ilova [OpenNext](https://opennext.js.org/cloudflare) adapteri orqali Cloudflare Workers'da ishlaydi, baza esa Cloudflare D1 (SQLite).

## 1. D1 bazasini yaratish (bir marta)

Cloudflare paneli: **Storage & Databases → D1 SQL Database → Create**, nomi `shaxsiy-ishchi`.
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
- `GOOGLE_CLIENT_ID`: Google bilan kirish uchun (pastga qarang). Maxfiy emas, oddiy o'zgaruvchi bo'lishi ham mumkin.
- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`: ixtiyoriy.

## Google bilan kirish (One Tap)

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create credentials → OAuth client ID**, turi **Web application**.
2. **Authorized JavaScript origins** ga saytning manzilini qo'shing (masalan `https://shaxsiy-ishchi.<akkaunt>.workers.dev` va o'z domeningiz), lokal sinov uchun `http://localhost` va `http://localhost:3000`. Redirect URI kerak emas.
3. **OAuth consent screen** da ilova nomi va email'ni to'ldiring (scope'lar: `openid`, `email`, `profile`).
4. Hosil bo'lgan Client ID ni Worker'ga `GOOGLE_CLIENT_ID` sifatida qo'shing va `npm run db:migrate:remote` (deploy buyrug'i buni o'zi bajaradi).

Shu email bilan parol orqali ochilgan hisob bo'lsa, Google hisobi unga avtomatik bog'lanadi.

## Lokal

- `npm run db:migrate`, keyin `npm run dev`: lokal D1 nusxasi bilan ishlaydi.
- `npm run preview`: Workers muhitida (workerd) sinash; `.dev.vars` ga `ENCRYPTION_KEY` yozing.

## Workers uchun qilingan moslashlar

- Parol xeshlash: Web Crypto PBKDF2-SHA256, 100 000 iteratsiya.
- D1 interaktiv tranzaksiyani qo'llamaydi: to'lovni tasdiqlash holatni atomar o'zgartirish va bitta SQL bilan muddat qo'shish orqali qilinadi (`src/lib/billing.ts`).
- `proxy.ts` Node middleware sifatida ishlaydi; OpenNext buni hozircha "eksperimental" deb belgilaydi.
