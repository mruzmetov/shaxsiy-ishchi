# "Olam": chat orqali quriladigan 3D hayot xaritasi

Foydalanuvchi chatga (yoki ovoz bilan) hayotidagi faktni aytadi. AI uni tuzilgan ma'lumotga aylantiradi,
bazaga yozadi va izometrik olamda mos bino paydo bo'ladi. Binoni bosganda tafsilotlar chiqadi.

## Xorijdagi o'xshash yechimlar va ulardan nima olamiz

| Mahsulot | Nima qiladi | Bizga saboq |
| --- | --- | --- |
| [Fortune City](https://apps.apple.com/app/id1172713884) | Xarajat yozilganda shahar quriladi (moliya + city builder) | G'oya ishlaydi va foydalanuvchini ushlab turadi. Ular faqat moliya bilan cheklangan, bizda butun hayot |
| Habitica | Odatlar va vazifalarni RPG o'yinga aylantiradi | Daraja, mukofot, "o'sish" hissi. Keyingi bosqichda XP va daraja tizimi |
| Obsidian graph, Heptabase, Tana | Bilimlar grafi va fazoviy kanvas | Obyektlar orasidagi bog'lanishlar. Bizda "Bog'lanishlar" qatlami (maqsadga xizmat qiladigan omonat, ko'nikma, g'oya) |
| Lovable, ChatGPT, Claude | Bitta katta chat maydoni, model tanlash, mikrofon | Chat kiritish maydoni shu uslubda: +, model, mikrofon, yuborish |

## Texnologiyalar

- **3D**: three.js + React Three Fiber + drei. Ortografik kamera izometrik burchakda, MapControls
  (sichqoncha va barmoq bilan surish, aylantirish, kattalashtirish). Binolar oddiy geometrik shakllardan
  yasalgan (past poligonli o'yin uslubi): tashqi model, rasm yoki boshqa o'yin assetlari yo'q, sahifa yengil.
- **AI**: Vercel AI SDK 7, bitta interfeys orqali Claude, ChatGPT va Gemini. Model id'lari muhit
  o'zgaruvchilarida (`CLAUDE_MODEL`, `OPENAI_MODEL`, `GEMINI_MODEL`).
- **Ovoz → matn**: server tomonda OpenAI `gpt-4o-transcribe` (til: `uz`). Kalit bo'lmasa brauzerning
  Web Speech API'si (`uz-UZ`, Chrome'da ishlaydi). O'zbek tili uchun alternativalar:
  [ElevenLabs Scribe](https://elevenlabs.io/speech-to-text/uzbek) va
  [AssemblyAI](https://www.assemblyai.com/languages/uzbek). Sifatni real yozuvlar bilan solishtirib tanlash kerak.

## Qaror: subagentlar kerak emas, bitta LLM + tool calling yetarli

Har bir ma'lumot turi alohida "tool" (`omonat`, `tranzaksiya`, `maqsad`, `konikma`, `goya`, `loyiha`, `orzu`).
Model bitta xabardan bir nechta faktni ajratib, har biri uchun tool chaqiradi. Sabablari:

1. Vazifa tor: matndan tuzilgan yozuv ajratish. Buni bitta zamonaviy model bir qadamda yaxshi bajaradi.
2. Subagentlar kechikish va narxni 2-4 barobar oshiradi, xato nuqtalari ko'payadi.
3. Xavfsizlik: tool'lar foydalanuvchi id'sini serverdagi sessiyadan oladi. Model boshqa birovning
   ma'lumotiga yoza olmaydi, `goalId` ham shu foydalanuvchiniki ekani tekshiriladi.
4. Har bir tool kirishi zod sxemasi bilan tekshiriladi. Bu sxemalar demo parser bilan umumiy.

Subagent yoki fon jarayoni qachon kerak bo'ladi:
- Uzun hujjat yoki bank ko'chirmasini (PDF/rasm) import qilish: alohida fon vazifasi.
- Haftalik tahlil va maslahat ("maqsadga yetish uchun oyiga qancha jamg'arish kerak"): rejali fon vazifasi.
- Bilim grafini boyitish (embedding orqali o'xshash g'oyalarni bog'lash): fon vazifasi.

## Ma'lumot oqimi

1. Chat → `sendMessage` server action (`src/app/olam/actions.ts`).
2. `runAgent` (`src/lib/ai/agent.ts`): tanlangan model + tool'lar, oxirgi 10 xabar konteksti, mavjud maqsadlar ro'yxati.
3. Tool → `applyIntent` (`src/lib/ai/apply.ts`) → Supabase (Postgres) jadvallari (moliya, maqsadlar, ko'nikmalar...).
4. `loadWorld` (`src/lib/world/load.ts`) barcha jadvallarni olam obyektlariga aylantiradi. Olam alohida saqlanmaydi,
   u ma'lumotlarning ko'rinishi: bitta haqiqat manbai.
5. `layoutWorld` (`src/lib/world/layout.ts`) obyektlarni 4 tumanga deterministik joylaydi.
6. Yangi bino "o'sib chiqadi", kamera unga suriladi, tafsilot kartasi ochiladi.

Chat matnlari bazada shifrlangan holda saqlanadi (`seal()`).

## Sahna: gapga qarab shakllanadigan 3D olam

"Sahna" ko'rinishi (asosiy) perspektivali 3D fazo: har bir soha alohida uchib yurgan orol.
"Mening orzularim bor" deyilsa bulutlar orasida orzular oroli paydo bo'ladi, keyingi
"iPhone 18 Pro Max olaman" gapi esa shu orolda telefon maketini quradi. Maqsadlar cho'qqili orolda,
moliya, bilim va ishlar o'z orollarida.

- Maketlar katalogi: `src/lib/world/models.ts` (17 ta: telefon, noutbuk, soat, mashina, uy, samolyot, kitob,
  diplom, sport, gitara, uzuk, tangalar, raketa, kamera, kubok, yurak, sovg'a). LLM `visual` maydonida
  katalogdan tanlaydi, demo rejimda kalit so'zlar bo'yicha tanlanadi.
- Maketlar kodda geometrik shakllardan yasalgan (`src/components/olam/models3d.tsx`), tashqi fayl yo'q.
- Kelajakda: katalogda yo'q narsalar uchun matndan 3D model yaratuvchi xizmatlar (Meshy, Tripo kabi)
  orqali GLB model yaratish, bu Premium imkoniyati bo'lishi mumkin (har bir model pullik va 1-2 daqiqa oladi).
- "Shahar" ko'rinishi (izometrik) ham saqlangan.

## Maydon: hozirgi hayot yerda, kelajak bulutlarda

"Maydon" — olamning asosiy (standart) ko'rinishi. Uslub izometrik xarita-diagrammalardan olingan: och krem fon, ingichka katak to'r, konturli maketlar, monospace yorliqlar, zonalar va strelkalar. Lekin sahna haqiqiy 3D: perspektiva kamera, sichqoncha/barmoq bilan aylantirish va yaqinlashtirish, soyalar.

- **Yer** (hozirgi hayot): Moliya (bank, daromad, xarajat), Bilim (ko'nikmalar), Ishlar (loyihalar), Erishilganlar. Har biri rangli, uzuq chiziqli zona.
- **Bulutlar** (kelajak): orzular, bajarilmagan maqsadlar, g'oyalar va rejadagi loyihalar. Bulutlarning soyasi yerga tushadi, yer qancha katta bo'lsa, bulutlar shuncha baland.
- **Bog'lanishlar**: bulutdagi maqsad va yerdagi omonat orasida binafsha uzuq strelka.
- **Timeline** (pastda): har bir yozilgan narsa qadam sifatida; bosilsa kamera o'sha joyga uchadi.
- Kod: `src/lib/world/field-layout.ts` (joylashuv), `src/components/olam/field-canvas.tsx` (sahna).

## Bino turlari

| Ma'lumot | Bino | Kattaligi |
| --- | --- | --- |
| Omonat | Bank (bir bankdagi omonatlar bitta binoda) | Jami summa |
| Xarajat | Bozor rastasi (toifa bo'yicha) | Jami summa |
| Daromad | Ishxona minorasi (toifa bo'yicha) | Jami summa |
| Maqsad | Minora, bajarilsa yashil bayroq | Muddat (qisqa/o'rta/uzoq) |
| Orzu | Qasr, amalga oshsa oltin yulduz | - |
| Ko'nikma | Akademiya | Qavatlar = daraja (1-5) |
| G'oya | Yonib turgan chiroq | - |
| Loyiha | Ustaxona, jarayonda bo'lsa kran | Holati |

## Tarif va limit

- Har bir foydalanuvchiga oyiga 100 ta AI so'rovi bepul (`ai_usage`, davr Toshkent vaqti bo'yicha "YYYY-MM").
- Limit tugagach 100 xabarlik paket: 25 000 so'm (`credit_purchases`, `users.paid_credits`). Sotib olingan xabarlar yonmaydi.
- Yechish atomar SQL bilan (`src/lib/billing.ts`), AI xato bersa xabar qaytariladi. Demo rejim limitga kirmaydi.
- To'lov tizimlari `src/lib/payments/index.ts` da: Payme, Click, Uzum uchun joy tayyor, webhook `/api/tolov/<tizim>`.
  `markPurchasePaid` idempotent. Lokal sinov uchun `PAYMENTS_TEST_MODE=1`.
- **Premium**: 49 000 so'm/oy yoki 490 000 so'm/yil (2 oy bepul). Oyiga 1 000 xabar, Claude Opus, server orqali
  o'zbekcha transkripsiya (bepul tarifda brauzer Web Speech API ishlaydi). Bank ko'chirmasi importi va haftalik
  tahlil "tez orada". `users.premium_until`; yangi to'lov muddatni amaldagi muddat oxiridan uzaytiradi.
- Narx va limitlar `src/config/tarif.ts` da.

## Keyingi bosqichlar

1. Javobni oqim (streaming) bilan ko'rsatish va AI'ning "nima tushundim" kartasini tasdiqlash/tahrirlash.
2. Tahrirlash va o'chirish chat orqali ("Kapitalbankdagi omonatni 2 mln qil").
3. Graf rejimi: shahar o'rniga kuch-yo'naltirilgan 3D graf (bir tugma bilan almashinadi).
4. XP va daraja: maqsadga yaqinlashgan sari bino o'sadi, mahalla ochiladi.
5. Android: shu web ilova PWA sifatida; keyin Capacitor bilan Play Market'ga.
6. Bank ko'chirmasini import qilish, haftalik AI tahlil.
