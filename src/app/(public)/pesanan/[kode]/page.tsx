import { Suspense } from "react";
import { OrderStatusClient } from "@/components/public/OrderStatusClient";

export const dynamic = "force-dynamic";

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;

  return (
    <Suspense fallback={<div className="max-w-[600px] mx-auto h-80 rounded-[28px] bg-[#F5EDE0] animate-pulse" />}>
      <OrderStatusClient kode={kode} />
    </Suspense>
  );
}
