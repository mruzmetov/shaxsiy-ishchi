# Joylash: Vercel, Supabase, Clerk, Amazon S3, Stripe

| Servis | Vazifasi | Kodda |
| --- | --- | --- |
| Vercel | Hosting | `vercel.json`, `package.json` dagi `vercel-build` |
| Supabase | Baza (Postgres) | `src/db/`, `drizzle/`, `scripts/migrate.ts` |
| Clerk | Kirish (faqat Google) | `src/proxy.ts`, `src/lib/dal.ts`, `/kirish` |
| Amazon S3 | Fayllar | `src/lib/s3.ts`, `/panel/fayllar` |
| Stripe | To'lov | `src/lib/payments/stripe.ts`, `/api/tolov/stripe` |

Kalitlarni hech qachon chatga yoki GitHub'ga yozmang, ular faqat Vercel'ning **Environment Variables** bo'limida turadi.
S3 va Stripe kalitlari bo'lmasa ham sayt ishlaydi: Fayllar bo'limida "hali ulanmagan" yozuvi chiqadi, to'lov tugmasi ko'rinmaydi.

## 1. Supabase

1. [Loyihani oching](https://supabase.com/dashboard/project/iakqodjxhxrrizoqvdar) (`shaxsiy-panel`, Frankfurt).
2. **Project Settings → Database → Reset database password**, yangi parolni saqlab qo'ying.
3. Yuqoridagi **Connect** tugmasi → **Transaction pooler** (6543-port) manzilini oling, `[YOUR-PASSWORD]` o'rniga parolni yozing.
   Parolda `@ : / # ?` kabi belgilar bo'lsa manzil buziladi, faqat harf va raqamli parol tanlang.

→ `DATABASE_URL`

Jadvallarni qo'lda yaratish shart emas: Vercel har bir production build oldidan yangi migratsiyalarni o'zi qo'llaydi.
Bepul tarifda uzoq vaqt ishlatilmagan loyiha pauza qilinadi, uni Supabase panelidan qayta yoqish mumkin.

## 2. Clerk

1. [dashboard.clerk.com](https://dashboard.clerk.com) → **Create application**, nomi `Panel`, kirish usullaridan faqat **Google** ni qoldiring
   (Email, Phone, Password o'chirilgan bo'lsin).
2. **API keys** bo'limidan ikkita kalitni oling.

→ `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`

Bu **development** kalitlari: 100 tagacha foydalanuvchi, `*.vercel.app` manzilida ishlaydi. Clerk'ning **production** muhiti
`vercel.app` da ishlamaydi, o'z domeningiz kerak. Domen olgach: Clerk'da production instance yarating, DNS yozuvlarini qo'shing,
**SSO connections → Google → Use custom credentials** ga Google Cloud'dagi Client ID va Client Secret ni kiriting va Clerk bergan
**Authorized Redirect URI** ni Google Cloud'ga qo'shing. Foydalanuvchilar yangi muhitda tasdiqlangan email orqali eski hisobiga
o'zi bog'lanadi.

## 3. Amazon S3

1. [S3](https://s3.console.aws.amazon.com/s3/) → **Create bucket**: region `eu-central-1` (Frankfurt), nomi masalan `shaxsiy-panel-fayllar`,
   **Block all public access** yoqilgan holda qolsin.
2. Bucket → **Permissions → CORS**:

   ```json
   [
     {
       "AllowedOrigins": ["https://SAYT-MANZILI.vercel.app", "http://localhost:3000"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type"]
     }
   ]
   ```

3. [IAM](https://console.aws.amazon.com/iam/) → **Policies → Create policy → JSON** (bucket nomini almashtiring):

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
         "Resource": "arn:aws:s3:::BUCKET-NOMI/u/*"
       }
     ]
   }
   ```

4. **Users → Create user** (konsolga kirishsiz), shu policy'ni biriktiring, keyin **Security credentials → Create access key**.

→ `S3_REGION` (`eu-central-1`), `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

## 4. Vercel

1. [vercel.com/new](https://vercel.com/new) → GitHub bilan kiring → `shaxsiy-ishchi` → **Import**.
2. **Environment Variables** ga yuqoridagi qiymatlarni va quyidagilarni qo'shing:
   - `ENCRYPTION_KEY`: **Cloudflare'dagi bilan aynan bir xil** bo'lsin. Boshqa bo'lsa, ko'chirilgan kundalik va suhbatlar ochilmaydi.
   - `NEXT_PUBLIC_APP_NAME`, AI kalitlari (`GOOGLE_GENERATIVE_AI_API_KEY`, ...), ixtiyoriy `CONTACT_EMAIL`.
3. **Deploy**. `main` ga har bir merge'dan keyin Vercel o'zi yangilaydi.

O'z domeningiz: **Settings → Domains**. Keyin `APP_URL` ga `https://domeningiz` ni yozing va S3 CORS ro'yxatiga qo'shing.

Vercel'ning bepul Hobby tarifi [faqat shaxsiy yoki notijorat foydalanish uchun](https://vercel.com/legal/terms).
Saytda pul qabul qila boshlasangiz, Pro tarifi kerak.

## 5. Stripe

[Stripe O'zbekistonda hisob ochmaydi](https://stripe.com/global). Qo'llab-quvvatlanadigan davlatda kompaniyangiz va hisobingiz bo'lsa:

1. **Developers → API keys → Secret key** → `STRIPE_SECRET_KEY`
2. **Developers → Webhooks → Add endpoint**: `https://SAYT-MANZILI/api/tolov/stripe`, hodisalar: `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Signing secret → `STRIPE_WEBHOOK_SECRET`

Boshqa to'lov tizimi (Payme, Click va h.k.) `src/lib/payments/` ga xuddi shu interfeys bilan qo'shiladi.

## Eski Cloudflare saytidan ma'lumotlarni ko'chirish (bir marta)

Yangi saytga **birinchi marta kirishdan oldin** bajaring. `.env.local` da `DATABASE_URL` va eski `ENCRYPTION_KEY` bo'lsin.

```bash
npx wrangler login
npx wrangler d1 export shaxsiy-ishchi --remote --output d1.sql
npm run db:import-d1 -- d1.sql
```

Skript avval kalit to'g'riligini tekshiradi, xato bo'lsa hech narsa yozmaydi. Tugagach `d1.sql` ni o'chirib tashlang.
Yangi saytda hammasi joyida ekaniga ishonch hosil qilgandan keyingina Cloudflare'dagi Worker va D1 bazasini o'chiring.
