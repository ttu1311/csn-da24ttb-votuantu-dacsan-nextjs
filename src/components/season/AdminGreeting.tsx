"use client";

import { useSeason } from "@/hooks/useSeason";

// Lời chào theo mùa ở đầu trang Tổng quan của Admin: nền xanh thông, chữ trắng, vài cây thông và bông tuyết vẽ bằng SVG
export default function AdminGreeting() {
  if (useSeason() !== "christmas") return null;
  return (
    <div className="relative mb-6 overflow-hidden rounded-xl bg-xmas-pine px-5 py-5 pr-24 text-white sm:pr-44">
      <p className="relative font-display text-xl font-semibold sm:text-2xl">Giáng sinh an lành, Quản trị viên</p>
      <svg aria-hidden="true" viewBox="0 0 160 70" className="absolute bottom-0 right-0 h-full max-h-20 w-24 sm:w-40" preserveAspectRatio="xMaxYMax meet">
        <g className="fill-white/90">
          <path d="M40 62 55 34h-6L60 14l11 20h-6l15 28Z" />
          <path d="M100 66 117 36h-7l12-24 12 24h-7l17 30Z" />
          <circle cx="24" cy="22" r="2.5" />
          <circle cx="86" cy="14" r="2" />
          <circle cx="150" cy="28" r="2.5" />
          <circle cx="92" cy="44" r="1.5" />
        </g>
        <g className="fill-xmas-red">
          <circle cx="60" cy="42" r="3" />
          <circle cx="122" cy="40" r="3.5" />
          <circle cx="116" cy="54" r="2.5" />
        </g>
        <path d="M0 70V64C30 56 55 68 90 62S140 58 160 62V70Z" className="fill-white" />
      </svg>
    </div>
  );
}
