// GET /api/payments/status?code=<paymentRef>: số đã nhận và từng lần chuyển của MỘT nội dung chuyển khoản.
// Không trả gì khác. paymentRef có 6 ký tự ngẫu nhiên nên khó đoán. Server không biết đơn hàng (đơn ở localStorage),
// nên trình duyệt tự so số đã nhận với tổng đơn.
import { NextResponse } from "next/server";
import { isPaymentRef } from "@/lib/payments";
import { paymentStore } from "@/lib/paymentStore";

const reply = (status: number, body: object) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const ref = new URL(request.url).searchParams.get("code") ?? "";
  if (!isPaymentRef(ref)) return reply(400, { message: "Mã không hợp lệ." });
  const store = paymentStore();
  if (!store) return reply(503, { message: "Chưa cấu hình tự xác nhận thanh toán." });
  try {
    const transfers = (await store.list(ref)).map(({ id, amount, at }) => ({ id, amount, at }));
    return reply(200, { amountPaid: transfers.reduce((sum, item) => sum + item.amount, 0), transfers });
  } catch {
    return reply(500, { message: "Không đọc được trạng thái thanh toán." });
  }
}
