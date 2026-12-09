// CHỈ DÙNG Ở SERVER: kiểm tra chữ ký và đọc dữ liệu webhook SePay.
// Theo https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc :
//   X-SePay-Signature: "sha256=" + HMAC-SHA256 (hex) của "{timestamp}.{body gốc}" với Secret Key
//   X-SePay-Timestamp: Unix timestamp (giây) lúc ký; cách hiện tại quá 24 giờ thì từ chối.
// SePay khuyên 5 phút; ở đây nới ra để lần gửi lại muộn không bị từ chối. Request cũ bị gửi lại cũng không cộng hai lần,
// vì giao dịch được chống trùng theo id (src/lib/paymentStore.ts).
import { createHmac, timingSafeEqual } from "node:crypto";
import { extractPaymentRef } from "@/lib/payments";
import type { PaymentTransfer } from "@/types";

export const SIGNATURE_MAX_AGE_SECONDS = 24 * 60 * 60;

export function isValidSepaySignature(body: Buffer, signature: string | null, timestamp: string | null, secret: string) {
  if (!signature || !timestamp || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > SIGNATURE_MAX_AGE_SECONDS) return false;
  // Ký trên đúng các byte đã nhận, không phải JSON được đọc rồi viết lại
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest("hex"));
  const received = Buffer.from(signature);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

// "2024-07-02 11:08:33" (giờ Việt Nam) -> ISO; không đọc được thì lấy giờ hiện tại
function toIso(transactionDate: unknown) {
  const date = new Date(`${String(transactionDate).replace(" ", "T")}+07:00`);
  return (Number.isNaN(date.getTime()) ? new Date() : date).toISOString();
}

// Một giao dịch TIỀN VÀO có paymentRef -> thứ cần lưu. null = không liên quan tới đơn nào (tiền ra, không có mã…).
// Tách mã từ `code` (SePay tách theo cấu hình), không có thì từ `content`.
export function readSepayTransfer(payload: unknown): { ref: string; transfer: PaymentTransfer } | null {
  const data = (payload ?? {}) as Record<string, unknown>;
  const { id, transferType, transferAmount } = data;
  if (transferType !== "in") return null;
  const ref = extractPaymentRef(data.code) ?? extractPaymentRef(data.content);
  if (!ref || !Number.isSafeInteger(id) || !Number.isSafeInteger(transferAmount) || (transferAmount as number) <= 0) return null;
  return { ref, transfer: { id: id as number, amount: transferAmount as number, at: toIso(data.transactionDate) } };
}
