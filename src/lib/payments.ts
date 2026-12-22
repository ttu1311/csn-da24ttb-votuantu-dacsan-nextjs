// Chuyển khoản tự xác nhận (webhook SePay): nội dung chuyển khoản, cộng dồn các lần chuyển và trạng thái thanh toán.
// Hàm thuần, không dùng React: dùng chung cho server (route webhook) và trình duyệt (StoreContext, giao diện).
//
// paymentRef: nội dung chuyển khoản RIÊNG của mỗi đơn, dạng "TT" + 6 số của mã đơn + 6 ký tự ngẫu nhiên ("TT000001K7QX2M").
// Mã đơn "TT-000001" không dùng được: mỗi trình duyệt tự đếm từ 1 nên hai khách khác máy trùng mã nhau, và ngân hàng
// thường bỏ dấu gạch. Đơn cũ không có paymentRef thì Admin xác nhận tay như trước.
import { formatVND } from "@/lib/format";
import type { Order, PaymentTransfer } from "@/types";

const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 ký tự, bỏ 0 O 1 I dễ nhầm
const RANDOM_LENGTH = 6;
const REF_BODY = `TT\\d{6}[${REF_ALPHABET}]{${RANDOM_LENGTH}}`;

// Chỉ dùng ở trình duyệt (crypto.getRandomValues chạy cả trên http:// trong mạng nội bộ)
export function makePaymentRef(orderNumber: number) {
  const random = crypto.getRandomValues(new Uint8Array(RANDOM_LENGTH));
  return `TT${String(orderNumber % 1000000).padStart(6, "0")}${Array.from(random, (byte) => REF_ALPHABET[byte % 32]).join("")}`;
}

export function isPaymentRef(value: string) {
  return new RegExp(`^${REF_BODY}$`).test(value);
}

// Tìm paymentRef trong nội dung ngân hàng gửi về ("MBVCB.123.TT000001K7QX2M.CT tu ..."), không phân biệt hoa thường
export function extractPaymentRef(text: unknown): string | null {
  if (typeof text !== "string") return null;
  return text.toUpperCase().match(new RegExp(REF_BODY))?.[0] ?? null;
}

// Số đã nhận (tự động) và phần còn thiếu / dư so với tổng đơn
export function paymentSummary(order: Pick<Order, "total" | "amountPaid">) {
  const received = order.amountPaid ?? 0;
  return { received, remaining: Math.max(0, order.total - received), excess: Math.max(0, received - order.total) };
}

// Số tiền cửa hàng đã nhận của đơn, để HIỂN THỊ. Đơn "Đã thanh toán" mà số tự động ghi nhận chưa đủ (Admin xác nhận tay phần còn lại,
// hoặc cả đơn) thì là tổng đơn; chuyển dư thì là số thực nhận. Không đổi amountPaid đã lưu.
export function moneyReceived(order: Pick<Order, "total" | "amountPaid" | "paymentStatus">) {
  const { received } = paymentSummary(order);
  return order.paymentStatus === "PAID" ? Math.max(received, order.total) : received;
}

// Đã có tiền của khách ở đơn này chưa (khách không tự hủy được; hủy thì cửa hàng phải hoàn tiền).
// Đơn 0₫ ghi "Đã thanh toán" nhưng không có đồng nào.
export function hasReceivedMoney(order: Pick<Order, "total" | "amountPaid" | "paymentStatus">) {
  return (order.amountPaid ?? 0) > 0 || (order.paymentStatus === "PAID" && order.total > 0);
}

// Điều Admin phải biết về tiền của một đơn chuyển khoản (null = không có gì đặc biệt)
export function adminPaymentNote(order: Order): string | null {
  if (order.paymentMethod !== "BANK_TRANSFER") return null;
  const { received, remaining, excess } = paymentSummary(order);
  if (order.status === "CANCELLED") {
    return hasReceivedMoney(order) ? `Cần hoàn tiền: đã nhận ${formatVND(moneyReceived(order))}` : null;
  }
  if (excess > 0) return `Chuyển dư ${formatVND(excess)}, cần hoàn lại`;
  if (order.paymentStatus === "PARTIAL") return `Đã nhận ${formatVND(received)}, còn thiếu ${formatVND(remaining)}`;
  return null;
}

// Gộp các lần chuyển server trả về vào đơn (chống trùng theo id giao dịch). Không có gì mới thì trả về CHÍNH đơn đó.
// Đủ hoặc dư tổng đơn: "Đã thanh toán", đơn "Chờ xác nhận" thành "Đã xác nhận" (như nút xác nhận tay).
// Chưa đủ: "Thanh toán một phần". Đơn đã hủy: chỉ ghi số tiền để Admin hoàn, không đổi trạng thái.
export function applyTransfers(order: Order, incoming: PaymentTransfer[]): Order {
  if (order.paymentMethod !== "BANK_TRANSFER") return order;
  const known = order.transfers ?? [];
  const fresh = incoming.filter((transfer) => !known.some((item) => item.id === transfer.id));
  if (fresh.length === 0) return order;
  const transfers = [...known, ...fresh].sort((a, b) => a.at.localeCompare(b.at) || a.id - b.id);
  const amountPaid = transfers.reduce((sum, item) => sum + item.amount, 0);
  const next: Order = { ...order, transfers, amountPaid };
  if (order.status === "CANCELLED" || order.paymentStatus === "PAID") return next;
  if (amountPaid < order.total) return { ...next, paymentStatus: "PARTIAL" };
  // paidAt: lúc lần chuyển làm đủ tổng đơn
  let sum = 0;
  const paidAt = transfers.find((item) => (sum += item.amount) >= order.total)?.at;
  return { ...next, paymentStatus: "PAID", paidAt, status: order.status === "PENDING" ? "CONFIRMED" : order.status };
}
