import { ManagersSection } from "@/components/public/ManagersSection";
import { getPublicCanteenManagers } from "@/lib/managers";

export const dynamic = "force-dynamic";

export default async function PengelolaPage() {
  const managers = await getPublicCanteenManagers();

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
      <ManagersSection managers={managers} />
    </div>
  );
}
