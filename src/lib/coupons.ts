// Mã giảm giá. Có hai nguồn:
// - Mã hệ thống (cố định trong code, không nằm trong danh sách mã của Admin):
//   + Mã tặng theo hạng thành viên (HANGBAC, HANGVANG, HANGKIMCUONG, xem src/lib/loyalty.ts): chỉ khách đã đạt hạng đó.
//   + WELCOME_COUPON (CHAOBAN): đơn đầu tiên của tài khoản (chưa có đơn nào không bị hủy).
// - Mã do chủ cửa hàng tạo ở /admin/ma-giam-gia (Coupon, lưu trong localStorage): giảm %, giảm số tiền, hoặc miễn phí vận chuyển.
// Quy tắc chung:
// - Phải đăng nhập; mỗi khách dùng mỗi mã một lần. Đơn đã hủy không tính, nên hủy đơn thì dùng lại được.
// - Mỗi đơn tối đa MỘT mã giảm giá (mã tặng theo hạng và CHAOBAN cũng là mã giảm giá) và MỘT mã miễn phí vận chuyển.
// - Không có mã giảm giá thì đơn không được giảm. Số tiền giảm không bao giờ quá tạm tính.
// Trang thanh toán và placeOrder (StoreContext) đều tính qua applyCodes, nên hai nơi luôn ra cùng một con số.
import { FREE_SHIPPING_MIN, calculateTotals, shippingFeeFor } from "@/lib/cart";
import { formatVND } from "@/lib/format";
import { loyaltyTiers, loyaltyTotal } from "@/lib/loyalty";
import type { Coupon, CouponKind, Order, User } from "@/types";

// Mã chào mừng: giảm cố định cho đơn đầu tiên của mỗi tài khoản
export const WELCOME_COUPON = {
  code: "CHAOBAN",
  amount: 20000, // VND
} as const;

// Mã đã ngừng (tính năng "Hành trình đặc sản"): không dùng được nữa, đơn cũ vẫn giữ tên mã. Tên vẫn bị khóa để Admin
// không tạo lại, nếu không đơn cũ sẽ bị tính là đã dùng mã mới.
const RETIRED_CODES = ["HANHTRINH50", "HOCHIEU50"];

const tierByCode = (code: string) => loyaltyTiers.find((tier) => tier.code === code);

// Mã hệ thống (kể cả mã đã ngừng): Admin không tạo được mã trùng tên
export function isSystemCode(code: string) {
  return code === WELCOME_COUPON.code || Boolean(tierByCode(code)) || RETIRED_CODES.includes(code);
}

// Khách chưa có đơn nào không bị hủy, tức đơn sắp đặt là đơn đầu tiên (đơn đầu bị hủy thì vẫn tính là chưa có)
export function isFirstOrder(orders: Order[], userId: string) {
  return !orders.some((order) => order.userId === userId && order.status !== "CANCELLED");
}

export const couponKindLabels: Record<CouponKind, string> = {
  PERCENT: "Giảm theo %",
  AMOUNT: "Giảm số tiền",
  FREE_SHIPPING: "Miễn phí vận chuyển",
};

// "tet 2027 " -> "TET2027"
export function normalizeCouponCode(text: string) {
  return text.replace(/\s+/g, "").toUpperCase();
}

// Các đơn (chưa hủy) đã dùng mã này
export function ordersUsingCode(orders: Order[], code: string) {
  return orders.filter((order) => order.status !== "CANCELLED" && (order.coupon === code || order.shippingCoupon === code));
}

// Đơn mà khách này đã dùng mã (nếu có)
export function orderUsingCodeBy(orders: Order[], userId: string, code: string) {
  return ordersUsingCode(orders, code).find((order) => order.userId === userId);
}

// "Giảm 30%, tối đa 100.000₫" / "Giảm 50.000₫" / "Miễn phí vận chuyển"
export function describeCoupon(coupon: Pick<Coupon, "kind" | "value" | "maxDiscount">) {
  if (coupon.kind === "FREE_SHIPPING") return "Miễn phí vận chuyển";
  if (coupon.kind === "AMOUNT") return `Giảm ${formatVND(coupon.value)}`;
  return `Giảm ${coupon.value}%` + (coupon.maxDiscount ? `, tối đa ${formatVND(coupon.maxDiscount)}` : "");
}

// Một mã khách có thể nhập: mã hệ thống (tặng theo hạng, CHAOBAN), hoặc mã của chủ cửa hàng
function findCode(code: string, coupons: Coupon[]): Coupon | undefined {
  const tier = tierByCode(code);
  if (tier) return { code, ...tier.offer, active: true, createdAt: "" };
  if (code === WELCOME_COUPON.code) {
    return { code, kind: "AMOUNT", value: WELCOME_COUPON.amount, active: true, createdAt: "" };
  }
  return coupons.find((coupon) => coupon.code === code);
}

export type CouponContext = { user: User | null; orders: Order[]; coupons: Coupon[]; subtotal: number };

// Lý do mã không dùng được cho đơn này (câu hiện cho khách), hoặc null nếu dùng được
export function codeProblem(code: string, { user, orders, coupons, subtotal }: CouponContext): string | null {
  const coupon = findCode(code, coupons);
  if (!coupon) return "Mã giảm giá không đúng.";
  if (!coupon.active) return "Mã này hiện đã ngừng áp dụng.";
  if (!user) return "Vui lòng đăng nhập để dùng mã giảm giá.";
  const tier = tierByCode(code);
  if (tier) {
    const total = loyaltyTotal(orders, user.id);
    if (total < tier.min) {
      return `Mã ${code} dành cho khách hạng ${tier.label}. Bạn cần mua thêm ${formatVND(tier.min - total)} (tính trên đơn đã hoàn thành).`;
    }
  }
  if (code === WELCOME_COUPON.code && !isFirstOrder(orders, user.id)) {
    return `Mã ${WELCOME_COUPON.code} chỉ dành cho đơn hàng đầu tiên của bạn.`;
  }
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) {
    return `Mã ${code} áp dụng cho đơn có tạm tính từ ${formatVND(coupon.minSubtotal)}.`;
  }
  const used = orderUsingCodeBy(orders, user.id, code);
  if (used) return `Bạn đã dùng mã này ở đơn ${used.code}.`;
  if (coupon.usageLimit && ordersUsingCode(orders, code).length >= coupon.usageLimit) return "Mã này đã hết lượt dùng.";
  // Đơn đã miễn phí vận chuyển sẵn: không nhận mã, để khách không mất lượt mà chẳng được gì
  if (coupon.kind === "FREE_SHIPPING" && shippingFeeFor(subtotal) === 0) {
    return `Đơn từ ${formatVND(FREE_SHIPPING_MIN)} đã được miễn phí vận chuyển, không cần mã ${code}.`;
  }
  return null;
}

// Có mã này không (mã hệ thống, hoặc mã cửa hàng đã tạo)
export function codeExists(code: string, coupons: Coupon[]) {
  return Boolean(findCode(code, coupons));
}

// Mã này thuộc ô nào của đơn: giảm giá hay miễn phí vận chuyển
export function codeSlot(code: string, coupons: Coupon[]): "discount" | "shipping" {
  return findCode(code, coupons)?.kind === "FREE_SHIPPING" ? "shipping" : "discount";
}

// Mô tả ngắn để hiện trên trang thanh toán
export function describeCode(code: string, coupons: Coupon[]) {
  const coupon = findCode(code, coupons);
  return coupon ? describeCoupon(coupon) : "";
}

// Số tiền một mã giảm giá trừ cho tạm tính này (không bao giờ quá tạm tính)
function discountOf(coupon: Coupon, subtotal: number) {
  const amount =
    coupon.kind === "PERCENT"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.kind === "AMOUNT"
        ? coupon.value
        : 0;
  return Math.min(amount, coupon.maxDiscount ?? Infinity, subtotal);
}

export type AppliedCodes = { coupon?: string; shippingCoupon?: string };

// Kiểm tra các mã khách đã nhập và tính tiền. codes: tối đa một mã giảm giá và một mã miễn phí vận chuyển.
export function applyCodes(codes: AppliedCodes, context: CouponContext) {
  const entered = [
    { slot: "discount", code: codes.coupon },
    { slot: "shipping", code: codes.shippingCoupon },
  ];
  for (const { slot, code } of entered) {
    if (!code) continue;
    const problem = codeProblem(code, context);
    if (problem) return { ok: false as const, message: problem };
    // Mã bị xóa rồi tạo lại cùng tên với loại khác (ở tab Admin) thì không còn đúng ô đã áp
    if (codeSlot(code, context.coupons) !== slot) {
      return { ok: false as const, message: `Mã ${code} đã đổi loại ưu đãi. Hãy bỏ mã rồi nhập lại.` };
    }
  }
  const discountCoupon = codes.coupon ? findCode(codes.coupon, context.coupons) : undefined;
  const discount = discountCoupon ? discountOf(discountCoupon, context.subtotal) : 0;
  return { ok: true as const, totals: calculateTotals(context.subtotal, discount, Boolean(codes.shippingCoupon)) };
}

// ---------- Form tạo mã (Admin) ----------

export type CouponFormValues = {
  code: string;
  kind: CouponKind;
  value: string;
  maxDiscount: string;
  minSubtotal: string;
  usageLimit: string;
};

export type CouponFormErrors = Partial<Record<keyof CouponFormValues, string>>;

export const emptyCouponForm: CouponFormValues = { code: "", kind: "PERCENT", value: "", maxDiscount: "", minSubtotal: "", usageLimit: "" };

// "100.000" hoặc "100000" -> 100000; ô trống -> undefined
function parseNumber(text: string) {
  const digits = text.replace(/[.\s,₫đ]/gi, "");
  if (digits === "") return undefined;
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

// Phần trăm chỉ nhận số nguyên, gõ toàn chữ số: dấu chấm, dấu phẩy ở đây không phải dấu hàng nghìn ("2,5" không được hiểu thành 25)
function parseWhole(text: string) {
  const digits = text.trim();
  if (digits === "") return undefined;
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

// Số lượt dùng: số nguyên, được viết dấu chấm ngăn hàng nghìn đúng cách ("1.000", "12.500"). Mọi dạng khác có dấu chấm
// hoặc dấu phẩy ("2,5", "2.5", "1.00") là số lẻ hoặc gõ nhầm: NaN.
function parseCount(text: string) {
  const trimmed = text.trim();
  return /^[1-9]\d{0,2}(\.\d{3})+$/.test(trimmed) ? Number(trimmed.replace(/\./g, "")) : parseWhole(trimmed);
}

// Kiểm tra form; trả về lỗi theo từng ô, hoặc mã đã sẵn sàng để lưu
export function validateCouponForm(
  values: CouponFormValues,
  existing: Coupon[]
): { ok: false; errors: CouponFormErrors } | { ok: true; coupon: Coupon } {
  const errors: CouponFormErrors = {};
  const code = normalizeCouponCode(values.code);
  if (!code) errors.code = "Vui lòng nhập mã";
  else if (!/^[A-Z0-9]{3,20}$/.test(code)) errors.code = "Mã gồm 3–20 chữ cái không dấu hoặc chữ số";
  else if (code === WELCOME_COUPON.code) errors.code = "Mã này là mã hệ thống cho đơn đầu tiên, không tạo trùng được";
  else if (tierByCode(code)) errors.code = "Mã này là mã tặng theo hạng thành viên, không tạo trùng được";
  else if (RETIRED_CODES.includes(code)) errors.code = "Mã này đã ngừng dùng, không tạo lại được";
  else if (existing.some((coupon) => coupon.code === code)) errors.code = "Mã này đã có";

  const value = values.kind === "PERCENT" ? parseWhole(values.value) : parseNumber(values.value);
  if (values.kind === "PERCENT" && !(value !== undefined && value >= 1 && value <= 100)) {
    errors.value = "Nhập số nguyên từ 1 đến 100 (không nhận số lẻ như 2,5)";
  }
  if (values.kind === "AMOUNT" && !(value !== undefined && value >= 1000)) errors.value = "Nhập số tiền từ 1.000₫ trở lên";

  const maxDiscount = values.kind === "PERCENT" ? parseNumber(values.maxDiscount) : undefined;
  if (maxDiscount !== undefined && !(maxDiscount >= 1000)) errors.maxDiscount = "Để trống, hoặc nhập từ 1.000₫ trở lên";
  const minSubtotal = parseNumber(values.minSubtotal);
  if (minSubtotal !== undefined && !(minSubtotal >= 0)) errors.minSubtotal = "Để trống, hoặc nhập số tiền";
  else if (values.kind === "FREE_SHIPPING" && minSubtotal !== undefined && minSubtotal >= FREE_SHIPPING_MIN) {
    errors.minSubtotal = `Phải dưới ${formatVND(FREE_SHIPPING_MIN)}: từ mức đó đơn đã được miễn phí vận chuyển`;
  }
  const usageLimit = parseCount(values.usageLimit);
  if (usageLimit !== undefined && !(usageLimit >= 1)) {
    errors.usageLimit = "Để trống, hoặc nhập số nguyên dương như 100 hay 1.000 (không nhận số lẻ như 2,5)";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    coupon: {
      code,
      kind: values.kind,
      value: values.kind === "FREE_SHIPPING" ? 0 : (value as number),
      ...(maxDiscount ? { maxDiscount } : {}),
      ...(minSubtotal ? { minSubtotal } : {}),
      ...(usageLimit ? { usageLimit } : {}),
      active: true,
      createdAt: new Date().toISOString(),
    },
  };
}
