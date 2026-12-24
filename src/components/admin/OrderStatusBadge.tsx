import { OrderStatus } from "@prisma/client";

const STYLE_MAP: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "bg-[#F5B942]/20 text-[#26332C]",
  DIBAYAR: "bg-[#DBEAFE] text-[#1E40AF]",
  DIPROSES: "bg-[#F5B942]/30 text-[#26332C]",
  SIAP_DIAMBIL: "bg-[#2FA36B]/20 text-[#176B45]",
  SELESAI: "bg-[#176B45] text-[#FFFFFF]",
  KEDALUWARSA: "bg-[#4B5563] text-[#FFFFFF]",
  BATAL: "bg-[#FEE2E2] text-[#991B1B]",
  REFUND: "bg-[#FEE2E2] text-[#991B1B]",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-[6px] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        STYLE_MAP[status] || "bg-[#E5E7EB] text-[#374151]"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
