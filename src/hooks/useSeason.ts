"use client";

import { useSyncExternalStore } from "react";
import { activeSeason, type SeasonId } from "@/lib/season";

// Chỉ khi chạy dev: ?mua=giang-sinh xem thử ngoài mùa. Nhớ tới khi tải lại trang, để chuyển trang vẫn còn.
let preview: string | null = null;

function currentSeason() {
  if (process.env.NODE_ENV !== "production") preview = new URLSearchParams(window.location.search).get("mua") ?? preview;
  return activeSeason(new Date(), preview);
}

const subscribe = () => () => {};

// Mùa hiện tại. Trên server và lần vẽ đầu luôn là null (trang dựng sẵn không được "đóng băng" mùa lúc build),
// trình duyệt tính lại ngay sau đó theo ngày hiện tại.
export function useSeason(): SeasonId | null {
  return useSyncExternalStore(subscribe, currentSeason, () => null);
}
