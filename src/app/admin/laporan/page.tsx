import { redirect } from "next/navigation";
import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";
import { getWibNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Laporan Penjualan"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminReportsClient defaultDate={getWibNow().dateStr} />
    </AdminShell>
  );
}
