import { redirect } from "next/navigation";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getCanteenStatus } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  const status = await getCanteenStatus();

  return (
    <AdminShell
      admin={admin}
      title="Produk"
      canteenOpen={status.isOpen}
      emergencyClosed={status.emergencyClosed}
    >
      <AdminProductsClient />
    </AdminShell>
  );
}
