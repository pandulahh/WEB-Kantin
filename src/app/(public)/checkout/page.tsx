import { CheckoutClient } from "@/components/public/CheckoutClient";
import { getPublicCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const catalog = await getPublicCatalog();

  return (
    <CheckoutClient
      canteenStatus={catalog.canteenStatus}
      liveProducts={catalog.products}
      pickupSlots={catalog.pickupSlots}
      nextOperationalDates={catalog.nextOperationalDates}
      refundPolicy={catalog.settings.refund_policy}
    />
  );
}
