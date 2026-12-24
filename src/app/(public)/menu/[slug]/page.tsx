import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/public/ProductDetailClient";
import { getPublicCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const catalog = await getPublicCatalog();
  const product = catalog.products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} maxQty={catalog.settings.max_qty_per_product} />;
}
