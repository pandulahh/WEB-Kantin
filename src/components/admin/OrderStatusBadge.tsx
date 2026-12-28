import { OrderStatus } from "@prisma/client";

const STYLE_MAP: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "bg-[#FFD166]/20 text-[#29352F]",
  DIBAYAR: "bg-[#DBEAFE] text-[#1E40AF]",
  DIPROSES: "bg-[#FFD166]/30 text-[#29352F]",
  SIAP_DIAMBIL: "bg-[#24A879]/20 text-[#145A45]",
  SELESAI: "bg-[#145A45] text-[#FFFFFF]",
  KEDALUWARSA: "bg-[#4B5563] text-[#FFFFFF]",
  BATAL: "bg-[#FEE2E2] text-[#991B1B]",
  REFUND: "bg-[#FEE2E2] text-[#991B1B]",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-[12px] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        STYLE_MAP[status] || "bg-[#E5E7EB] text-[#374151]"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
