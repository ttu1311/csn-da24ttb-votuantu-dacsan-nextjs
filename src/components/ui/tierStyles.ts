import type { TierId } from "@/lib/loyalty";

// Màu của từng hạng thành viên (nhãn và huy hiệu ở trang tài khoản và trang Người dùng của Admin)
export const tierStyles: Record<TierId, string> = {
  silver: "bg-line text-ink",
  gold: "bg-gold-soft text-gold-ink",
  diamond: "bg-primary-soft text-primary-dark",
};
