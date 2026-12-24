import { redirect } from "next/navigation";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Kategori"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminCategoriesClient />
    </AdminShell>
  );
}
