import { LogoutButton } from "@/components/logout-button";
import { Card } from "@/components/ui";

export const metadata = { title: "Kirib bo'lmadi" };

export default function LoginErrorPage() {
  return (
    <Card>
      <h1 className="mb-2 text-lg font-semibold">Kirib bo&apos;lmadi</h1>
      <p className="mb-4 text-sm text-zinc-500">
        Email manzilingiz tasdiqlanmagan yoki boshqa hisobga bog&apos;langan. Chiqib, boshqa Google hisobi bilan
        qayta urinib ko&apos;ring.
      </p>
      <LogoutButton className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700" />
    </Card>
  );
}
