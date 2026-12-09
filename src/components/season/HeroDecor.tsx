"use client";

import { useSeason } from "@/hooks/useSeason";

// Vị trí các ngôi sao: chỉ ở trên ảnh hoặc ở lề trống của cột chữ
const stars = [
  { place: "left-[22%] top-[7%] h-4 w-4", delay: "0s" },
  { place: "left-[52%] top-[11%] h-3 w-3", delay: "0.8s" },
  { place: "left-[68%] top-[6%] h-5 w-5", delay: "1.5s" },
  { place: "left-[91%] top-[17%] h-3.5 w-3.5", delay: "0.4s" },
];

// Lớp trang trí Giáng sinh trên banner trang chủ: cành thông ở góc, vài ngôi sao lấp lánh và tuyết đọng mép dưới (dải đèn
// đã có ở Header ngay phía trên). Ảnh banner giữ nguyên; lớp này không chặn bấm và đặt trước các nút để nút nằm trên.
export default function HeroDecor() {
  if (useSeason() !== "christmas") return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <PineSprig className="absolute left-0 top-0 h-[4.5rem] w-[4.5rem] lg:h-28 lg:w-28" />
      {stars.map((star) => (
        <svg
          key={star.place}
          viewBox="0 0 10 10"
          className={`absolute fill-gold-light drop-shadow-[0_0_3px_rgba(122,79,5,0.7)] motion-safe:animate-twinkle ${star.place}`}
          style={{ animationDelay: star.delay }}
        >
          <path d="M5 0C5.5 3 7 4.5 10 5C7 5.5 5.5 7 5 10C4.5 7 3 5.5 0 5C3 4.5 4.5 3 5 0Z" />
        </svg>
      ))}
      {/* Tuyết đọng: thấp hơn khoảng đệm dưới nút của cột chữ */}
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-4 w-full fill-white lg:h-5">
        <path
          d="M0 40V22C50 8 100 10 160 22S270 34 340 20S460 4 540 18S670 34 750 22S880 6 960 18S1100 32 1200 14V40Z"
          className="stroke-xmas-ice"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

// Cành thông chĩa từ góc trên trái, có hai quả châu đỏ
function PineSprig({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className}>
      <g className="stroke-xmas-pine" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M0 14Q34 18 66 12" />
        <path d="M0 14Q16 40 12 66" />
        <path d="M0 14Q30 32 50 48" />
        {/* lá kim */}
        <path d="M14 16l8-9M14 16l8 9M26 17l8-9M26 17l8 8M38 17l9-8M38 17l8 8M50 15l9-8M50 15l8 8" />
        <path d="M7 28l10 5M7 28l-6 9M11 40l10 6M11 40l-8 8M13 52l9 8M13 52l-8 8" />
        <path d="M14 22l11 1M14 22l3 12M26 30l12 1M26 30l2 12M37 38l12 1M37 38l2 12" />
      </g>
      <g className="fill-xmas-red">
        <circle cx="20" cy="30" r="6" />
        <circle cx="34" cy="22" r="4.5" />
      </g>
      <g className="fill-white">
        <circle cx="18" cy="28" r="1.6" />
        <circle cx="32.6" cy="20.5" r="1.2" />
      </g>
    </svg>
  );
}
