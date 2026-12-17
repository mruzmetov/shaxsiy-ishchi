# Cloudflare Workers'ga joylash

Ilova [OpenNext](https://opennext.js.org/cloudflare) adapteri orqali Cloudflare Workers'da ishlaydi. Docker/Node varianti ham o'zgarishsiz ishlayveradi.

## Kerakli narsalar

| Nima | Qayerda |
| --- | --- |
| Postgres bazasi (masalan Neon) | `DATABASE_URL` |
| Shifrlash kaliti (`openssl rand -base64 32`) | `ENCRYPTION_KEY` |
| AI kalitlari (ixtiyoriy) | `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` |
| Cloudflare API token ("Edit Cloudflare Workers" shabloni) | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |

## Qadamlar

```bash
# 1. Bazaga jadvallarni yaratish
DATABASE_URL=... npm run db:migrate

# 2. Worker'ni yig'ish va yuklash
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npm run deploy

# 3. Maxfiy qiymatlarni Worker'ga qo'shish (yoki Cloudflare paneli > Workers > shaxsiy-panel > Settings > Variables)
npx wrangler secret put DATABASE_URL
npx wrangler secret put ENCRYPTION_KEY
npx wrangler secret put ANTHROPIC_API_KEY
```

Lokal sinov: `.dev.vars` faylga `DATABASE_URL` va `ENCRYPTION_KEY` yozib, `npm run preview`.

## Workers uchun qilingan moslashlar

- Parol xeshlash Argon2 (native modul) o'rniga Web Crypto PBKDF2-SHA256 (100 000 iteratsiya).
- Baza ulanishi Workers'da har bir so'rov uchun alohida ochiladi (`src/db/index.ts`), Node'da umumiy pool.
- `proxy.ts` Node middleware sifatida ishlaydi; OpenNext buni hozircha "eksperimental" deb belgilaydi.
