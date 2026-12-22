import Link from "next/link";
import { site } from "@/config/site";
import { contactEmail, LEGAL_UPDATED } from "@/config/legal";

export const metadata = { title: "Foydalanish shartlari" };

export default async function TermsPage() {
  const email = await contactEmail();
  return (
    <>
      <h1>Foydalanish shartlari</h1>
      <p className="text-zinc-500">Oxirgi yangilanish: {LEGAL_UPDATED}</p>
      <p>
        {site.name} xizmatidan foydalanish orqali siz quyidagi shartlarga rozilik bildirasiz.
      </p>

      <h2>Hisob</h2>
      <ul>
        <li>Kirish Google hisobi orqali amalga oshiriladi; hisobingiz xavfsizligi uchun o&apos;zingiz javobgarsiz.</li>
        <li>Xizmatdan qonunga zid maqsadlarda yoki boshqalarga zarar yetkazish uchun foydalanish taqiqlanadi.</li>
      </ul>

      <h2>Ma&apos;lumotlaringiz</h2>
      <p>
        Siz kiritgan ma&apos;lumotlar sizga tegishli. Ular qanday saqlanishi va himoyalanishi{" "}
        <Link href="/maxfiylik" className="text-emerald-700 underline">
          maxfiylik siyosatida
        </Link>{" "}
        yozilgan.
      </p>

      <h2>AI yordamchi</h2>
      <p>
        AI yordamchi javoblari xato bo&apos;lishi mumkin. Moliyaviy, tibbiy yoki huquqiy qarorlarni faqat
        unga tayanib qabul qilmang.
      </p>

      <h2>Pullik tariflar</h2>
      <p>
        Premium obuna va AI xabarlari paketlari ilovadagi &quot;Tarif&quot; sahifasida ko&apos;rsatilgan narx va
        muddatlarda taqdim etiladi.
      </p>

      <h2>Xizmat &quot;boricha&quot;</h2>
      <p>
        Xizmat &quot;boricha&quot; taqdim etiladi. Uzluksiz ishlashi kafolatlanmaydi; muhim ma&apos;lumotlaringizning
        zaxira nusxasini saqlab boring.
      </p>

      <h2>O&apos;zgarishlar va aloqa</h2>
      <p>
        Shartlar yangilansa, shu sahifa o&apos;zgaradi.
        {email && (
          <>
            {" "}
            Savollar bo&apos;yicha: <a href={`mailto:${email}`} className="text-emerald-700 underline">{email}</a>.
          </>
        )}
      </p>
    </>
  );
}
