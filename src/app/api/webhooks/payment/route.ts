import { NextRequest, NextResponse } from "next/server";
import { processPaymentSuccessWebhook, verifyMidtransSignature } from "@/lib/payment";

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text();
    const body = JSON.parse(rawText) as {
      provider?: string;
      event_id?: string;
      order_id?: string;
      transaction_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
    };

    const isSandbox = body.provider === "SANDBOX" || (process.env.PAYMENT_PROVIDER || "sandbox") === "sandbox";

    if (!isSandbox) {
      const valid = verifyMidtransSignature({
        orderId: String(body.order_id || ""),
        statusCode: String(body.status_code || ""),
        grossAmount: String(body.gross_amount || ""),
        signatureKey: String(body.signature_key || ""),
      });
      if (!valid) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 403 });
      }
      if (body.transaction_status !== "settlement" && body.transaction_status !== "capture") {
        return NextResponse.json({ ok: true, ignored: true });
      }
    }

    const eventId =
      body.event_id ||
      `${body.provider || "MIDTRANS"}-${body.order_id || body.transaction_id}-${body.transaction_status || "PAID"}`;

    const result = await processPaymentSuccessWebhook({
      provider: isSandbox ? "SANDBOX" : "MIDTRANS",
      eventId,
      providerRef: body.transaction_id,
      orderCode: body.order_id,
      rawPayload: rawText,
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/webhooks/payment error:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
