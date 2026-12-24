import { CartClient } from "@/components/public/CartClient";
import { getPublicCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function KeranjangPage() {
  const catalog = await getPublicCatalog();

  return (
    <CartClient
      liveProducts={catalog.products}
      maxQty={catalog.settings.max_qty_per_product}
    />
  );
}
