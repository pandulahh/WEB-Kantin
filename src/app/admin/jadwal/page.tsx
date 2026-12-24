import { redirect } from "next/navigation";
import { AdminScheduleClient } from "@/components/admin/AdminScheduleClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Jadwal Operasional"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminScheduleClient />
    </AdminShell>
  );
}
