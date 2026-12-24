import { EmailStatus, EmailType } from "@prisma/client";
import { Resend } from "resend";
import { prisma } from "./db";
import { getAllSettings } from "./settings";
import { formatTanggalIndonesia, utcDateOnlyToStr } from "./time";
import { formatRupiah } from "./utils";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendAndLogEmail(params: {
  orderId?: number | null;
  tujuan: string;
  subjek: string;
  tipe: EmailType;
  htmlBody: string;
}) {
  const log = await prisma.emailLog.create({
    data: {
      order_id: params.orderId ?? null,
      tujuan: params.tujuan,
      subjek: params.subjek,
      tipe: params.tipe,
      status: EmailStatus.PENDING,
      html_body: params.htmlBody,
    },
  });

  return deliverEmailLog(log.id);
}

export async function deliverEmailLog(emailLogId: number) {
  const log = await prisma.emailLog.findUnique({ where: { id: emailLogId } });
  if (!log || log.status === EmailStatus.SENT) return log;

  const from = process.env.EMAIL_FROM || "SMART-K <noreply@bradis.sch.id>";

  try {
    if (resend) {
      const { error } = await resend.emails.send({
        from,
        to: log.tujuan,
        subject: log.subjek,
        html: log.html_body || "<p>SMART-K</p>",
      });
      if (error) {
        throw new Error(error.message);
      }
    }

    // If RESEND_API_KEY is not configured, mark SENT in local preview mode (html_body saved in DB)
    return await prisma.emailLog.update({
      where: { id: log.id },
      data: {
        status: EmailStatus.SENT,
        sent_at: new Date(),
        error_msg: resend ? null : "Mode Sandbox: Tersimpan di Email Outbox Preview",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown email error";
    return await prisma.emailLog.update({
      where: { id: log.id },
      data: {
        status: EmailStatus.FAILED,
        retry_count: { increment: 1 },
        error_msg: msg.slice(0, 500),
      },
    });
  }
}

export async function buildOrderReceiptHtml(orderId: number): Promise<{ subject: string; html: string } | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) return null;

  const settings = await getAllSettings();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const statusUrl = `${appUrl}/pesanan/${order.kode}?email=${encodeURIComponent(order.email)}`;
  const tanggalStr = formatTanggalIndonesia(utcDateOnlyToStr(order.tanggal_ambil));

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E1E4DC;color:#176B45;">
          <strong>${escapeHtml(item.nama_snapshot)}</strong>
          ${item.catatan ? `<div style="font-size:12px;color:#5A6B62;">Catatan: ${escapeHtml(item.catatan)}</div>` : ""}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #E1E4DC;text-align:center;color:#176B45;">${item.qty}</td>
        <td style="padding:10px 0;border-bottom:1px solid #E1E4DC;text-align:right;color:#176B45;font-weight:600;">${formatRupiah(item.subtotal)}</td>
      </tr>`
    )
    .join("");

  const html = `
  <div style="font-family:'Hanken Grotesk',Arial,sans-serif;background:#FFFFFF;padding:24px;color:#176B45;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:20px;border:1px solid #E1E4DC;overflow:hidden;">
      <div style="background:#176B45;padding:24px;color:#FFFFFF;">
        <div style="font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#FFF8EC;font-weight:700;">Nota Pembayaran</div>
        <h1 style="margin:6px 0 0;font-size:24px;color:#FFFFFF;">${escapeHtml(settings.canteen_name)}</h1>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 16px;font-size:15px;">Halo <strong>${escapeHtml(order.nama)}</strong> (${escapeHtml(order.kelas)}), pembayaran QRIS kamu sudah berhasil dikonfirmasi.</p>
        <div style="background:#FFFFFF;border-radius:14px;padding:14px 16px;margin-bottom:20px;">
          <div style="font-size:13px;color:#5A6B62;">Kode Pesanan</div>
          <div style="font-size:20px;font-weight:700;color:#176B45;margin-bottom:8px;">${escapeHtml(order.kode)}</div>
          <div style="font-size:13px;color:#5A6B62;">Jadwal Ambil: <strong style="color:#176B45;">${escapeHtml(tanggalStr)} • ${escapeHtml(order.waktu_ambil)}</strong></div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead>
            <tr>
              <th style="text-align:left;padding-bottom:8px;border-bottom:2px solid #176B45;">Menu</th>
              <th style="text-align:center;padding-bottom:8px;border-bottom:2px solid #176B45;">Qty</th>
              <th style="text-align:right;padding-bottom:8px;border-bottom:2px solid #176B45;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding-top:14px;font-weight:700;font-size:16px;">Total Dibayar (Tanpa biaya layanan)</td>
              <td style="padding-top:14px;text-align:right;font-weight:700;font-size:18px;color:#176B45;">${formatRupiah(order.total)}</td>
            </tr>
          </tfoot>
        </table>
        <div style="margin-top:24px;text-align:center;">
          <a href="${statusUrl}" style="display:inline-block;background:#FF9F43;color:#176B45;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:999px;">Lihat Status Pesanan</a>
        </div>
        <p style="margin-top:24px;font-size:13px;color:#5A6B62;border-top:1px solid #E1E4DC;padding-top:16px;">
          ${escapeHtml(settings.email_footer_text)}<br/>
          Kontak: ${escapeHtml(settings.contact_whatsapp)} • ${escapeHtml(settings.contact_location)}
        </p>
      </div>
    </div>
  </div>`;

  return {
    subject: `[SMART-K] Nota Pembayaran ${order.kode}`,
    html,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
