// "Khách hàng thân thiết": hạng thành viên theo TỔNG TÍCH LŨY, là tổng tiền khách thực trả (kể cả phí vận chuyển) của các đơn
// "Hoàn thành". Tính hoàn toàn từ đơn hàng, không lưu thêm gì. Mỗi hạng đã đạt tặng một mã giảm giá riêng (offer), mỗi tài khoản
// dùng một lần; mã được kiểm tra và tính tiền chung với các mã khác ở src/lib/coupons.ts (applyCodes).
import type { Coupon, Order } from "@/types";

export type TierId = "silver" | "gold" | "diamond";

export type LoyaltyTier = {
  id: TierId;
  label: string;
  min: number; // tổng tích lũy từ mức này (VND)
  code: string; // mã tặng khi đạt hạng
  offer: Pick<Coupon, "kind" | "value" | "maxDiscount">;
};

// Xếp từ thấp đến cao
export const loyaltyTiers: LoyaltyTier[] = [
  { id: "silver", label: "Bạc", min: 1000000, code: "HANGBAC", offer: { kind: "AMOUNT", value: 30000 } },
  { id: "gold", label: "Vàng", min: 3600000, code: "HANGVANG", offer: { kind: "PERCENT", value: 10, maxDiscount: 150000 } },
  { id: "diamond", label: "Kim cương", min: 8000000, code: "HANGKIMCUONG", offer: { kind: "PERCENT", value: 15, maxDiscount: 300000 } },
];

export function loyaltyTotal(orders: Order[], userId: string) {
  return orders.reduce((sum, order) => (order.userId === userId && order.status === "COMPLETED" ? sum + order.total : sum), 0);
}

// Hạng cao nhất mà tổng này đạt được; null = chưa có hạng
export function tierFor(total: number): LoyaltyTier | null {
  return loyaltyTiers.findLast((tier) => total >= tier.min) ?? null;
}

// Tổng tích lũy, hạng hiện tại, hạng kế tiếp (null = đã ở hạng cao nhất), số tiền còn thiếu để lên hạng đó và
// phần trăm đã đạt của mốc đó (độ dài thanh tiến độ)
export function loyaltyStatus(orders: Order[], userId: string) {
  const total = loyaltyTotal(orders, userId);
  const next = loyaltyTiers.find((tier) => total < tier.min) ?? null;
  const percent = next ? Math.floor((total / next.min) * 100) : 100;
  return { total, tier: tierFor(total), next, remaining: next ? next.min - total : 0, percent };
}
