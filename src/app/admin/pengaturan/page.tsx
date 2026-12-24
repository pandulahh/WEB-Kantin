import { redirect } from "next/navigation";
import { AdminRole } from "@prisma/client";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (admin.role !== AdminRole.SUPER_ADMIN) redirect("/admin");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Pengaturan"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminSettingsClient />
    </AdminShell>
  );
}
