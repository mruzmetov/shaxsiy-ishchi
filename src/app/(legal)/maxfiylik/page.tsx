import { site } from "@/config/site";
import { contactEmail, LEGAL_UPDATED } from "@/config/legal";

export const metadata = { title: "Maxfiylik siyosati" };

export default async function PrivacyPage() {
  const email = await contactEmail();
  return (
    <>
      <h1>Maxfiylik siyosati</h1>
      <p className="text-zinc-500">Oxirgi yangilanish: {LEGAL_UPDATED}</p>
      <p>
        {site.name} ({site.description.toLowerCase()}) shaxsiy foydalanish uchun mo&apos;ljallangan.
        Bu sahifa qanday ma&apos;lumot yig&apos;ilishi, nima uchun ishlatilishi va qanday himoyalanishini
        tushuntiradi.
      </p>

      <h2>Google orqali kirish</h2>
      <p>
        Kirish faqat Google hisobi orqali amalga oshiriladi. Google bizga va kirish xizmatimiz Clerk&apos;ga faqat quyidagilarni beradi:
        ismingiz, email manzilingiz, profil rasmingiz va Google hisobingizning o&apos;zgarmas identifikatori. Parolingiz
        bizga hech qachon ko&apos;rinmaydi. Boshqa Google ma&apos;lumotlaringizga (Gmail, Drive,
        kontaktlar va h.k.) kirish huquqi so&apos;ralmaydi.
      </p>

      <h2>Siz kiritadigan ma&apos;lumotlar</h2>
      <p>
        Loyihalar, maqsadlar, kundalik, uchrashuvlar, orzular, moliya yozuvlari, fayllar va AI yordamchi bilan
        suhbatlar faqat sizning hisobingizga bog&apos;lanib saqlanadi va boshqa foydalanuvchilarga
        ko&apos;rinmaydi. Kundalik yozuvlari va AI suhbatlari bazada AES-256 bilan shifrlangan holda
        saqlanadi.
      </p>

      <h2>Ma&apos;lumot qayerda saqlanadi</h2>
      <ul>
        <li>Ilova Vercel serverlarida, baza Supabase&apos;da, yuklagan fayllaringiz Amazon S3&apos;da joylashgan.</li>
        <li>Kirish jarayoni va sessiyalarni Clerk xizmati boshqaradi.</li>
        <li>
          AI yordamchidan foydalanganingizda xabaringiz javob olish uchun tanlangan model provayderiga
          (Anthropic, OpenAI yoki Google) yuboriladi. Ovozli xabar matnga aylantirish uchun OpenAI&apos;ga
          yuboriladi.
        </li>
        <li>To&apos;lov qilsangiz, to&apos;lov ma&apos;lumotlari to&apos;lov tizimi tomonida qayta ishlanadi.</li>
      </ul>

      <h2>Cookie&apos;lar</h2>
      <p>
        Faqat zarur cookie&apos;lar ishlatiladi: tizimga kirganingizni eslab qolish va kirish jarayonini
        himoyalash uchun Clerk cookie&apos;lari. Reklama yoki kuzatuv cookie&apos;lari yo&apos;q.
      </p>

      <h2>Ma&apos;lumotlarni ulashish</h2>
      <p>
        Ma&apos;lumotlaringiz sotilmaydi va reklama uchun ishlatilmaydi. Ular faqat yuqorida aytilgan
        xizmatlar ishlashi uchun zarur bo&apos;lgan hajmda uzatiladi yoki qonun talab qilgan hollarda
        oshkor qilinishi mumkin.
      </p>

      <h2>Sizning huquqlaringiz</h2>
      <p>
        Ma&apos;lumotlaringizni ko&apos;rish, tuzatish yoki hisobingizni barcha ma&apos;lumotlari bilan
        butunlay o&apos;chirishni so&apos;rashingiz mumkin.
        {email && (
          <>
            {" "}
            Buning uchun <a href={`mailto:${email}`} className="text-emerald-700 underline">{email}</a> ga yozing.
          </>
        )}{" "}
        Google hisobingiz ulanishini istalgan vaqtda{" "}
        <a href="https://myaccount.google.com/connections" className="text-emerald-700 underline">
          Google hisob sozlamalarida
        </a>{" "}
        bekor qilishingiz mumkin.
      </p>

      <h2>O&apos;zgarishlar</h2>
      <p>Siyosat o&apos;zgarsa, shu sahifa yangilanadi va yuqoridagi sana o&apos;zgaradi.</p>
    </>
  );
}
