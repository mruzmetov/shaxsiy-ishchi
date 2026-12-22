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
- **Supabase** (Postgres) + **Drizzle ORM** (migratsiyalar `drizzle/` papkasida)
- **Clerk**: kirish faqat Google orqali, sessiyalarni Clerk boshqaradi
- **Amazon S3**: fayllar yopiq bucket'da, qisqa muddatli imzolangan havolalar bilan
- **Stripe Checkout**: to'lov (kalitlar qo'shilgandagina yoqiladi)
- **Shifrlash**: kundalik matni AES-256-GCM bilan, har bir foydalanuvchi uchun alohida kalit (HKDF)
- **Vercel** ga joylanadi: [docs/JOYLASH.md](docs/JOYLASH.md)

## Ishga tushirish (lokal)

```bash
npm install
cp .env.example .env.local
# .env.local ichida DATABASE_URL, Clerk kalitlari va ENCRYPTION_KEY ni to'ldiring
npm run db:migrate             # bazaga jadvallarni yaratadi
npm run dev                    # http://localhost:3000
```

## Production

Qadamlar: [docs/JOYLASH.md](docs/JOYLASH.md).

## Buyruqlar

| Buyruq | Vazifasi |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build va ishga tushirish |
| `npm run lint` / `npm run typecheck` | Tekshiruvlar |
| `npm test` | Unit testlar (vitest) |
| `npm run db:generate` | Sxema o'zgargach yangi migratsiya yaratish |
| `npm run db:migrate` | Migratsiyalarni `DATABASE_URL` dagi bazaga qo'llash (Vercel'da o'zi bajariladi) |
| `npm run db:import-d1 -- d1.sql` | Eski Cloudflare D1 ma'lumotlarini ko'chirish (bir marta) |

## Tuzilma

```
src/
  app/
    (auth)/kirish                  Google bilan kirish (hisob avtomatik yaratiladi)
    (legal)/maxfiylik, shartlar    Maxfiylik siyosati va foydalanish shartlari
    panel/                         Himoyalangan panel (har bir modul o'z papkasida)
      loyihalar, maqsadlar, kundalik, uchrashuvlar, orzular, moliya, fayllar
  db/schema.ts                     Barcha jadvallar
  lib/dal.ts                       Joriy foydalanuvchini olish (requireUser)
  lib/s3.ts                        Fayl ombori (Amazon S3)
  lib/payments/                    To'lov tizimlari
  lib/crypto.ts, lib/vault.ts      Shifrlash
  proxy.ts                         /panel va /olam uchun tezkor sessiya tekshiruvi
```

## Maxfiylik qoidalari

1. Har bir sahifa va server action foydalanuvchini `requireUser()` orqali oladi.
2. Har bir so'rov `userId = joriy foydalanuvchi` sharti bilan filtrlanadi; tahrirlash va
   o'chirishda ham `id` **va** `userId` birga tekshiriladi.
3. Foydalanuvchi id'si hech qachon formadan olinmaydi, faqat sessiyadan.
4. Maxfiy matnlar `seal()` / `open()` (`src/lib/vault.ts`) orqali shifrlanadi.
5. `ENCRYPTION_KEY` yo'qolsa, shifrlangan yozuvlarni tiklab bo'lmaydi.

## Keyingi qadamlar

- Yozuvlarni tahrirlash, qidiruv, teglar
- Yangi modullar: uy qurilishi rejasi (bosqichlar va smeta), o'tmish xronologiyasi, ko'nikmalar
- Ma'lumotlarni eksport qilish va hisobni o'chirish
