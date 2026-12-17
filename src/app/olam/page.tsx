import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chatMessages } from "@/db/schema";
import { site } from "@/config/site";
import { OlamShell } from "@/components/olam/olam-shell";
import { canTranscribe, defaultModel, modelOptions } from "@/lib/ai/providers";
import { getQuota } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import { open } from "@/lib/vault";
import { loadWorld } from "@/lib/world/load";
import { logout } from "../(auth)/actions";

export const metadata = { title: "Olam" };

export default async function OlamPage() {
  const user = await requireUser();
  const [objects, recent, quota] = await Promise.all([
    loadWorld(user.id),
    db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, user.id))
      .orderBy(desc(chatMessages.createdAt))
      .limit(6),
    getQuota(user.id),
  ]);
  const history = recent.reverse().map((m) => ({ role: m.role, content: open(user.id, m.contentEnc) }));

  return (
    <OlamShell
      appName={site.name}
      userName={user.name}
      objects={objects}
      history={history}
      models={modelOptions(quota.premium)}
      initialModel={defaultModel(quota.premium)}
      serverVoice={canTranscribe(quota.premium)}
      logout={logout}
      quota={quota}
    />
  );
}
