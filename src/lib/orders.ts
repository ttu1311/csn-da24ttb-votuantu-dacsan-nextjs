// Nhãn, màu sắc, mã đơn hàng và quy tắc thanh toán. Dùng chung cho trang thanh toán, trang tài khoản và các trang Admin.
import type { Order, OrderStatus, PaymentMethod, PaymentStatus, SavedAddress } from "@/types";
import { validateAddress } from "@/lib/address";
import { hasReceivedMoney } from "@/lib/payments";
import { isValidEmail, isValidPhone, normalizePhone } from "@/lib/validation";

// 4 trạng thái, theo thứ tự một đơn hàng đi qua (đơn "Đã hủy" thì dừng lại, không đi tiếp)
export const orderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED"];

// Các trạng thái Admin chọn được: 4 bước + "Đã hủy"
export const adminOrderStatuses: OrderStatus[] = [...orderStatuses, "CANCELLED"];

// "+84901234567" và "090 123 4567" là cùng một số
export function samePhone(a: string, b: string) {
  const comparable = (phone: string) => normalizePhone(phone).replace(/^\+84/, "0");
  return comparable(a) === comparable(b);
}

// Khách chỉ tự hủy được khi cửa hàng CHƯA xác nhận đơn và CHƯA nhận đồng nào của đơn đó (kể cả một phần).
// Đã xác nhận hoặc đã nhận tiền thì phải liên hệ cửa hàng.
export function customerCanCancel(order: Pick<Order, "status" | "total" | "amountPaid" | "paymentStatus">) {
  return order.status === "PENDING" && !hasReceivedMoney(order);
}

// Khách bấm hủy một đơn chuyển khoản có nội dung riêng: phải hỏi server trước, vì tiền có thể đã về mà trình duyệt chưa biết.
// Trả về nội dung cần hỏi; null = hủy như trước, không cần hỏi (đơn COD, đơn 0₫ và đơn cũ không có paymentRef).
export function paymentRefBeforeCancel(order: Pick<Order, "paymentRef">) {
  return order.paymentRef ?? null;
}

// Nội dung chuyển khoản mà trang của khách (Lịch sử mua hàng, Tra cứu đơn) hỏi server khi mở: đơn còn chờ tiền, và cả đơn
// đã hủy (tiền về sau khi hủy vẫn được ghi vào đơn, để Admin thấy "Cần hoàn tiền"). null = không cần hỏi.
export function paymentRefToCheck(order: Order) {
  if (!order.paymentRef) return null;
  return isAwaitingPayment(order) || order.status === "CANCELLED" ? order.paymentRef : null;
}

// Đơn chưa giao (hàng còn ở cửa hàng): hủy hoặc xóa đơn thì trả hàng lại kho
export function isNotShipped(status: OrderStatus) {
  return status === "PENDING" || status === "CONFIRMED";
}

// "Đã hủy" và "Hoàn thành" là trạng thái cuối: Admin không đổi được nữa
export function isFinalStatus(status: OrderStatus) {
  return status === "CANCELLED" || status === "COMPLETED";
}

// Admin đổi một đơn từ trạng thái `from` sang `to` được không: trả về lý do không được, hoặc null nếu được.
// Đơn "Đang giao" chỉ đi tiếp: nếu quay về trạng thái chưa giao thì hủy / xóa đơn sẽ trả vào kho số hàng đã rời cửa hàng.
export function statusChangeProblem(from: OrderStatus, to: OrderStatus): string | null {
  if (from === to) return null;
  if (from === "CANCELLED") return "Đơn đã hủy không thể đổi trạng thái. Hãy để khách đặt đơn mới.";
  if (from === "COMPLETED") return "Đơn đã hoàn thành không thể đổi trạng thái.";
  if (to === "CANCELLED") return isNotShipped(from) ? null : "Chỉ hủy được đơn chưa giao (Chờ xác nhận hoặc Đã xác nhận).";
  if (from === "SHIPPING" && isNotShipped(to)) return "Đơn đang giao không thể quay về trạng thái chưa giao.";
  return null;
}

export const UNPAID_DELIVERY_PROBLEM = "Đơn chưa thanh toán đủ. Hãy xác nhận thanh toán trước khi giao hàng.";

// Admin đổi trạng thái của MỘT đơn: quy tắc trạng thái (statusChangeProblem) cộng quy tắc tiền. Đơn chuyển khoản chưa nhận đủ tiền
// ("Chờ thanh toán" / "Thanh toán một phần") không được sang "Đang giao" hay "Hoàn thành": Admin xác nhận thanh toán trước
// (nút "Xác nhận đã nhận tiền"), nếu không doanh thu và hạng thành viên sẽ tính cả tiền chưa nhận. Đơn COD không bị ảnh hưởng.
// Trả về lý do không được, hoặc null nếu được.
export function orderStatusProblem(order: Order, to: OrderStatus): string | null {
  if (order.status === to) return null;
  const problem = statusChangeProblem(order.status, to);
  if (problem) return problem;
  if ((to === "SHIPPING" || to === "COMPLETED") && isAwaitingPayment(order)) return UNPAID_DELIVERY_PROBLEM;
  return null;
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

// Màu của huy hiệu
export const orderStatusStyles: Record<OrderStatus, string> = {
  PENDING: "bg-gold-soft text-gold-ink",
  CONFIRMED: "bg-surface text-ink",
  SHIPPING: "bg-brown-soft text-brown",
  COMPLETED: "bg-che-soft text-che", // xanh lá: xong, tốt
  CANCELLED: "bg-sale/10 text-sale",
};

// Màu đặc của từng trạng thái (chấm chú thích, biểu đồ vòng ở trang Tổng quan), cùng họ màu với huy hiệu ở trên:
// vàng nghệ (chờ), xám (đã xác nhận), cà phê (đang giao), xanh lá (xong), đỏ (hủy). Đủ rõ (≥ 3:1) trên nền trắng.
export const orderStatusColors: Record<OrderStatus, string> = {
  PENDING: "rgb(var(--c-gold))",
  CONFIRMED: "rgb(120 113 108)",
  SHIPPING: "rgb(var(--c-brown))",
  COMPLETED: "rgb(var(--c-che))",
  CANCELLED: "rgb(var(--c-sale))",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  UNPAID: "Chờ thanh toán",
  PARTIAL: "Thanh toán một phần",
  PAID: "Đã thanh toán",
};

export const paymentStatusStyles: Record<PaymentStatus, string> = {
  UNPAID: "bg-sale/10 text-sale",
  PARTIAL: "bg-gold-soft text-gold-ink",
  PAID: "bg-che-soft text-che",
};

// Địa chỉ trang Đơn hàng của Admin và các tham số lọc đọc từ địa chỉ:
//   ?trang-thai=cho-xac-nhan|da-xac-nhan|dang-giao|hoan-thanh|da-huy   (lọc theo trạng thái đơn)
//   ?thanh-toan=chua-thanh-toan   (chỉ đơn chuyển khoản chưa nhận tiền, không tính đơn đã hủy: cùng cách đếm với thẻ "Chờ thanh toán")
// Giá trị lạ thì bỏ qua (hiện tất cả).
export const ADMIN_ORDERS_PATH = "/admin/don-hang";
export const AWAITING_PAYMENT_SLUG = "chua-thanh-toan";

export const orderStatusSlugs: Record<OrderStatus, string> = {
  PENDING: "cho-xac-nhan",
  CONFIRMED: "da-xac-nhan",
  SHIPPING: "dang-giao",
  COMPLETED: "hoan-thanh",
  CANCELLED: "da-huy",
};

export function orderStatusFromSlug(slug: string | null): OrderStatus | null {
  return adminOrderStatuses.find((status) => orderStatusSlugs[status] === slug) ?? null;
}

// Địa chỉ trang Đơn hàng với bộ lọc: không có gì thì là trang gốc (hiện tất cả)
export function adminOrdersUrl(filter: { status?: OrderStatus | null; awaitingPayment?: boolean } = {}) {
  const params = new URLSearchParams();
  if (filter.status) params.set("trang-thai", orderStatusSlugs[filter.status]);
  if (filter.awaitingPayment) params.set("thanh-toan", AWAITING_PAYMENT_SLUG);
  const text = params.toString();
  return text ? `${ADMIN_ORDERS_PATH}?${text}` : ADMIN_ORDERS_PATH;
}

// Đơn chuyển khoản chưa nhận đủ tiền (đơn đã hủy thì thôi, xem paymentStatusOf)
export function isAwaitingPayment(order: Order) {
  const status = paymentStatusOf(order);
  return status === "UNPAID" || status === "PARTIAL";
}

// Có hiện khung chuyển khoản (BankTransferQR) ở Lịch sử mua hàng / Tra cứu đơn không: đơn còn chờ tiền (mã QR phần còn thiếu),
// hoặc đã đủ tiền qua chuyển khoản tự động (báo thanh toán thành công). Đơn xác nhận tay không có transfers nên không hiện.
export function showsTransferBox(order: Order) {
  return isAwaitingPayment(order) || Boolean(order.transfers && paymentStatusOf(order) === "PAID");
}

// Trạng thái thanh toán của một đơn: null với đơn COD (trả khi nhận hàng), và với đơn chuyển khoản đã hủy mà chưa nhận tiền
// (không còn gì để chờ hay để xác nhận). Đơn đã hủy SAU KHI nhận tiền vẫn là "Đã thanh toán".
// Đơn chuyển khoản tạo trước khi có trường này được coi là chưa thanh toán.
// Đơn chuyển khoản có tổng 0₫ (mã giảm hết tạm tính và miễn phí vận chuyển) không còn gì để trả: coi như đã thanh toán.
export function paymentStatusOf(order: Order): PaymentStatus | null {
  if (order.paymentMethod !== "BANK_TRANSFER") return null;
  if (order.total <= 0) return "PAID";
  if (order.status === "CANCELLED" && order.paymentStatus !== "PAID") return null;
  return order.paymentStatus ?? "UNPAID";
}

// 1 -> "TT-000001"
export function formatOrderCode(orderNumber: number) {
  return `TT-${String(orderNumber).padStart(6, "0")}`;
}

// "TT-000001" -> 1
export function orderNumberFromCode(code: string) {
  return Number(code.replace(/\D/g, "")) || 0;
}

// ---------- Form thanh toán ----------

// Người nhận hàng. Địa chỉ 2 cấp (Tỉnh → Xã/Phường/Đặc khu), xem src/lib/address.ts.
export type CheckoutFields = {
  fullName: string;
  phone: string;
  email: string;
  address: SavedAddress;
  note: string;
};

type ContactField = "fullName" | "phone" | "email" | "note";
export type CheckoutErrors = Partial<Record<ContactField | keyof SavedAddress, string>>;

// Thứ tự các ô trên trang: lỗi đầu tiên theo thứ tự này là ô được đưa con trỏ tới
export const checkoutFieldOrder: (ContactField | keyof SavedAddress)[] = [
  "fullName",
  "phone",
  "email",
  "province",
  "ward",
  "street",
  "note",
];

// Độ dài tối đa cho phép của các ô liên hệ
export const MAX_LENGTH: Record<ContactField, number> = {
  fullName: 100,
  phone: 20,
  email: 254,
  note: 500,
};

export function validateCheckout(values: CheckoutFields): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (values.fullName.trim() === "") errors.fullName = "Vui lòng nhập họ và tên";
  if (values.phone.trim() === "") errors.phone = "Vui lòng nhập số điện thoại";
  else if (!isValidPhone(values.phone)) errors.phone = "Số điện thoại không hợp lệ (ví dụ: 0901234567)";
  if (values.email.trim() === "") errors.email = "Vui lòng nhập email";
  else if (!isValidEmail(values.email)) errors.email = "Email không hợp lệ (ví dụ: ten@email.com)";

  for (const field of Object.keys(MAX_LENGTH) as ContactField[]) {
    if (!errors[field] && values[field].trim().length > MAX_LENGTH[field]) {
      errors[field] = `Tối đa ${MAX_LENGTH[field]} ký tự`;
    }
  }

  return { ...errors, ...validateAddress(values.address) };
}
