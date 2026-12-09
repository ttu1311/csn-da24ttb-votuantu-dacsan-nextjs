"use client";

import LightString from "@/components/season/LightString";
import { useSeason } from "@/hooks/useSeason";

// Dải đèn mảnh treo dưới viền Header (mùa Giáng sinh). Không chiếm chỗ và không chặn bấm; logo giữ nguyên.
export default function HeaderLights() {
  return useSeason() === "christmas" ? <LightString className="absolute inset-x-0 top-full" /> : null;
}
