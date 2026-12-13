// GET /api/payments/status?code=<paymentRef>: số đã nhận và từng lần chuyển của MỘT nội dung chuyển khoản.
// Không trả gì khác. paymentRef có 6 ký tự ngẫu nhiên nên khó đoán. Server không biết đơn hàng (đơn ở localStorage),
// nên trình duyệt tự so số đã nhận với tổng đơn.
// Mỗi IP hỏi tối đa RATE_LIMIT lần mỗi phút (bộ đếm trong Redis), để không ai làm cạn hạn mức Redis bằng cách hỏi liên tục.
import { NextResponse } from "next/server";
import { requestIp } from "@/lib/adminLoginGuard";
import { isPaymentRef } from "@/lib/payments";
import { paymentStore } from "@/lib/paymentStore";

// Đủ cho trang Đơn hàng của Admin (hỏi tối đa 50 đơn một lượt) cộng vài khung QR đang mở (mỗi khung 12 lần mỗi phút)
const RATE_LIMIT = 120;
const WINDOW_SECONDS = 60;

const reply = (status: number, body: object, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function GET(request: Request) {
  const ref = new URL(request.url).searchParams.get("code") ?? "";
  if (!isPaymentRef(ref)) return reply(400, { message: "Mã không hợp lệ." });
  const store = paymentStore();
  if (!store) return reply(503, { message: "Chưa cấu hình tự xác nhận thanh toán." });
  try {
    const windowMs = WINDOW_SECONDS * 1000;
    const window = Math.floor(Date.now() / windowMs);
    const count = await store.hit(`rl:status:${requestIp(request)}:${window}`, WINDOW_SECONDS);
    if (count > RATE_LIMIT) {
      const retryAfter = Math.max(1, Math.ceil(((window + 1) * windowMs - Date.now()) / 1000));
      return reply(429, { message: "Hỏi quá nhiều lần. Vui lòng thử lại sau ít phút." }, { "Retry-After": String(retryAfter) });
    }
    const transfers = (await store.list(ref)).map(({ id, amount, at }) => ({ id, amount, at }));
    return reply(200, { amountPaid: transfers.reduce((sum, item) => sum + item.amount, 0), transfers });
  } catch {
    return reply(500, { message: "Không đọc được trạng thái thanh toán." });
  }
}
