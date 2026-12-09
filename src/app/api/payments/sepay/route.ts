// POST /api/payments/sepay: webhook SePay báo giao dịch ngân hàng.
// Phản hồi SePay coi là thành công: HTTP 200/201 với body {"success": true} trong 30 giây
// (https://developer.sepay.vn/vi/sepay-webhooks/tich-hop-webhook). Giao dịch không liên quan cũng trả thành công để SePay
// không gửi lại; lưu lỗi thì trả 500 để SePay gửi lại. Không ghi nội dung giao dịch vào log.
import { NextResponse } from "next/server";
import { paymentStore } from "@/lib/paymentStore";
import { isValidSepaySignature, readSepayTransfer } from "@/lib/sepay";

const MAX_BODY_BYTES = 16 * 1024;

const reply = (status: number, success: boolean) => NextResponse.json({ success }, { status });

export async function POST(request: Request) {
  const secret = process.env.SEPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[sepay] Chưa đặt SEPAY_WEBHOOK_SECRET: từ chối mọi webhook.");
    return reply(401, false);
  }
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_BODY_BYTES) return reply(413, false);
  if (!isValidSepaySignature(body, request.headers.get("x-sepay-signature"), request.headers.get("x-sepay-timestamp"), secret)) {
    return reply(401, false);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body.toString("utf8"));
  } catch {
    return reply(400, false); // webhook phải chọn Content-Type application/json
  }

  const found = readSepayTransfer(payload);
  if (!found) return reply(200, true);

  const store = paymentStore();
  if (!store) {
    console.error("[sepay] Chưa cấu hình Redis (KV_REST_API_URL, KV_REST_API_TOKEN).");
    return reply(503, false);
  }
  try {
    await store.add(found.ref, found.transfer);
  } catch (error) {
    console.error("[sepay] Không lưu được giao dịch:", error instanceof Error ? error.name : "lỗi không rõ");
    return reply(500, false);
  }
  return reply(200, true);
}
