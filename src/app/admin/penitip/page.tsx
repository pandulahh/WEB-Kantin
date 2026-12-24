import { redirect } from "next/navigation";
import { AdminConsignmentsClient } from "@/components/admin/AdminConsignmentsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function AdminConsignmentsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Titip Jualan & Pencairan"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminConsignmentsClient />
    </AdminShell>
  );
}
