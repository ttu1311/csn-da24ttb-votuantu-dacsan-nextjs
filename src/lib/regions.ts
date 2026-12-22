import type { Region } from "@/types";

// Nhãn hiển thị và màu sắc của từng vùng miền.
// Dùng bởi RegionBadge, các khối ở trang chủ, menu header, bộ lọc sản phẩm, trang chi tiết sản phẩm
// và form sản phẩm Admin. textClass tô màu tên vùng.
export const regions: Record<Region, { label: string; textClass: string }> = {
  bac: { label: "Miền Bắc", textClass: "text-che" },
  trung: { label: "Miền Trung", textClass: "text-brown" },
  nam: { label: "Miền Nam", textClass: "text-gold-ink" },
};

export const regionKeys = Object.keys(regions) as Region[];

export function isRegion(value: string): value is Region {
  return Object.hasOwn(regions, value); // không dùng "in": "toString", "constructor"… cũng sẽ được coi là vùng miền
}
