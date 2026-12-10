# Shaxsiy panel (ishchi nom)

Ko'p foydalanuvchili shaxsiy hayot paneli: loyihalar, maqsadlar, shifrlangan kundalik,
uchrashuvlar, orzular va moliya (daromad/xarajat) bir joyda. Har bir foydalanuvchi
ro'yxatdan o'tadi va faqat o'z ma'lumotlarini ko'radi.

> Brend nomi hali tanlanmagan. Nomni `NEXT_PUBLIC_APP_NAME` muhit o'zgaruvchisi
> yoki `src/config/site.ts` orqali o'zgartiring.

## Olam (3D)

Kirgandan keyin asosiy sahifa `/olam`: chapda chat (model tanlash, ovozli kiritish) va ma'lumotlar
ierarxiyasi, qolgan qismda izometrik 3D olam. Chatga yozilgan har bir fakt (omonat, xarajat, maqsad,
ko'nikma, g'oya, loyiha, orzu) bazaga yoziladi va olamda bino bo'lib paydo bo'ladi. API kalitlari
bo'lmasa "Demo" rejim oddiy qoidalar bilan ishlaydi. Arxitektura: [docs/ARXITEKTURA.md](docs/ARXITEKTURA.md).

## Texnologiyalar

- **Next.js 16** (App Router, Server Actions) + TypeScript + Tailwind CSS 4
- **three.js + React Three Fiber** (3D olam), **Vercel AI SDK** (Claude, ChatGPT, Gemini; ovoz → matn)
- **PostgreSQL** + **Drizzle ORM** (migratsiyalar `drizzle/` papkasida)
- **O'z autentifikatsiya tizimi**: Argon2id parol xeshi, bazada saqlanadigan sessiyalar
  (cookie'da tasodifiy token, bazada faqat uning SHA-256 xeshi)
- **Shifrlash**: kundalik matni AES-256-GCM bilan, har bir foydalanuvchi uchun alohida kalit (HKDF)
- Docker / docker compose bilan istalgan VPS'ga joylash mumkin

## Ishga tushirish (lokal)

```bash
npm install
cp .env.example .env.local
# .env.local ichida ENCRYPTION_KEY ni to'ldiring:  openssl rand -base64 32
docker compose up -d db        # yoki o'zingizning PostgreSQL
npm run db:migrate
npm run dev                    # http://localhost:3000
```

## Production (Docker)

```bash
export ENCRYPTION_KEY=$(openssl rand -base64 32)   # xavfsiz joyda saqlang!
export POSTGRES_PASSWORD=$(openssl rand -hex 16)
docker compose --profile app up -d --build
```

Konteyner ishga tushganda migratsiyalar avtomatik qo'llanadi.

## Buyruqlar

| Buyruq | Vazifasi |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build va ishga tushirish |
| `npm run lint` / `npm run typecheck` | Tekshiruvlar |
| `npm test` | Unit testlar (vitest) |
| `npm run db:generate` | Sxema o'zgargach yangi migratsiya yaratish |
| `npm run db:migrate` | Migratsiyalarni qo'llash |

## Tuzilma

```
src/
  app/
    (auth)/kirish, (auth)/royxat   Kirish va ro'yxatdan o'tish
    panel/                         Himoyalangan panel (har bir modul o'z papkasida)
      loyihalar, maqsadlar, kundalik, uchrashuvlar, orzular, moliya
  db/schema.ts                     Barcha jadvallar
  lib/dal.ts                       Joriy foydalanuvchini olish (requireUser)
  lib/session.ts                   Sessiyalar
  lib/crypto.ts, lib/vault.ts      Shifrlash
  proxy.ts                         /panel uchun tezkor cookie tekshiruvi
```

## Maxfiylik qoidalari

1. Har bir sahifa va server action foydalanuvchini `requireUser()` orqali oladi.
2. Har bir so'rov `userId = joriy foydalanuvchi` sharti bilan filtrlanadi; tahrirlash va
   o'chirishda ham `id` **va** `userId` birga tekshiriladi.
3. Foydalanuvchi id'si hech qachon formadan olinmaydi, faqat sessiyadan.
4. Maxfiy matnlar `seal()` / `open()` (`src/lib/vault.ts`) orqali shifrlanadi.
5. `ENCRYPTION_KEY` yo'qolsa, shifrlangan yozuvlarni tiklab bo'lmaydi.

## Keyingi qadamlar

- Kirish urinishlarini cheklash (rate limit), email tasdiqlash, parolni tiklash
- Yozuvlarni tahrirlash, qidiruv, teglar
- Yangi modullar: uy qurilishi rejasi (bosqichlar va smeta), o'tmish xronologiyasi, ko'nikmalar
- PostgreSQL Row-Level Security qo'shimcha himoya qatlami sifatida
- Ma'lumotlarni eksport qilish va hisobni o'chirish
