import { Suspense } from "react";
import { MenuClient } from "@/components/public/MenuClient";
import { getPublicCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const catalog = await getPublicCatalog();

  return (
      <Suspense
        fallback={
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="h-10 w-48 rounded-[12px] bg-[#FFF8EE] animate-pulse" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-64 rounded-[12px] bg-[#FFF8EE] animate-pulse" />
              ))}
            </div>
          </div>
        }
      >
        <MenuClient
          categories={catalog.categories}
          products={catalog.products}
          canteenStatus={catalog.canteenStatus}
          maxQty={catalog.settings.max_qty_per_product}
        />
      </Suspense>
  );
}
