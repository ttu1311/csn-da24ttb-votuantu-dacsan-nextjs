import type { TierId } from "@/lib/loyalty";

// Màu của từng hạng thành viên (nhãn và huy hiệu ở trang tài khoản và trang Người dùng của Admin)
export const tierStyles: Record<TierId, string> = {
  silver: "bg-line text-ink",
  gold: "bg-gold-soft text-gold-ink",
  diamond: "bg-primary-soft text-primary-dark",
};

// Header: vòng màu quanh biểu tượng người và nhãn tên hạng cạnh tên tài khoản. Chữ trên nhãn đạt 4,5:1 ở cả hai đầu
// dải màu (Bạc 7,4:1, Vàng 6,6:1, Kim cương chữ trắng 6,7:1 trở lên).
export const headerTierStyles: Record<TierId, { ring: string; pill: string }> = {
  silver: {
    ring: "bg-[linear-gradient(135deg,#E5E7EB,#7C8798_35%,#F3F4F6_55%,#8B95A5)]",
    pill: "bg-gradient-to-br from-[#F1F3F5] to-[#D5DAE1] text-[#374151]",
  },
  gold: {
    ring: "bg-[linear-gradient(135deg,#FFE58A,#B8860B_35%,#FFF1B0_55%,#C79212)]",
    pill: "bg-gradient-to-br from-[#FFF1C2] to-[#F5D061] text-[#5C3D00]",
  },
  diamond: {
    ring: "bg-[linear-gradient(135deg,#38BDF8,#2563EB_35%,#A855F7_70%,#6D28D9)]",
    pill: "bg-gradient-to-br from-[#1D4ED8] to-[#6D28D9] text-white",
  },
};
