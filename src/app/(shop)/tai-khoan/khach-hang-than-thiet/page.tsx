import type { Metadata } from "next";
import { LoyaltyPanel } from "@/components/account/AccountPanels";

export const metadata: Metadata = {
  title: "Khách hàng thân thiết — Đặc sản 3 Miền",
  description: "Hạng thành viên, tổng tích lũy và mã giảm giá tặng theo hạng tại Đặc sản 3 Miền.",
};

export default function LoyaltyPage() {
  return <LoyaltyPanel />;
}
