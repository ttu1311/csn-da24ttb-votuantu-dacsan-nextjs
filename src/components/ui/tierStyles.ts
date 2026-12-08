import type { TierId } from "@/lib/loyalty";

// Màu của từng hạng thành viên, dùng chung cho header, trang tài khoản và trang Người dùng của Admin.
// Mã màu nằm ở src/app/globals.css. fill: nền kèm màu chữ (nhãn, huy hiệu); ring: vòng quanh biểu tượng ở header.
export const tierStyles: Record<TierId, { fill: string; ring: string }> = {
  silver: { fill: "bg-tier-silver text-tier-silver-ink", ring: "bg-tier-silver-ring" },
  gold: { fill: "bg-tier-gold text-tier-gold-ink", ring: "bg-tier-gold-ring" },
  diamond: { fill: "bg-tier-diamond text-tier-diamond-ink", ring: "bg-tier-diamond-ring" },
};
