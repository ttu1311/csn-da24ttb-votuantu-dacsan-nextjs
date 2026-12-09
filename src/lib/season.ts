// Giao diện theo mùa. Ngày tính theo giờ Việt Nam. Thêm mùa mới (Tết…): thêm một mục vào `seasons`;
// `includes` nhận ngày "YYYY-MM-DD", nên mùa theo âm lịch có thể tra bảng ngày của từng năm.
import { dayKey } from "@/lib/vnDate";

export type SeasonId = "christmas";

type SeasonRule = {
  id: SeasonId;
  slug: string; // ?mua=<slug> để xem thử khi chạy dev (src/hooks/useSeason.ts)
  includes: (day: string) => boolean;
};

// Lặp lại hằng năm, tính cả hai đầu ("12-01" tới "12-31"). from > to thì khoảng vắt qua năm mới.
function yearly(from: string, to: string) {
  return (day: string) => {
    const monthDay = day.slice(5);
    return from <= to ? monthDay >= from && monthDay <= to : monthDay >= from || monthDay <= to;
  };
}

const seasons: SeasonRule[] = [{ id: "christmas", slug: "giang-sinh", includes: yearly("12-01", "12-31") }];

// Mùa đang diễn ra, hoặc null (giao diện bình thường). preview: slug của mùa muốn xem thử, bỏ qua ngày.
export function activeSeason(now: Date, preview?: string | null): SeasonId | null {
  const chosen = seasons.find((season) => season.slug === preview) ?? seasons.find((season) => season.includes(dayKey(now)));
  return chosen?.id ?? null;
}
