import { PublicShell } from "@/components/public/PublicShell";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const canteenStatus = await getCanteenStatus();
  return <PublicShell canteenStatus={canteenStatus}>{children}</PublicShell>;
}
