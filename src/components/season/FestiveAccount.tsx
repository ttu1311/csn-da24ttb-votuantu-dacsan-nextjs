// Chỗ tài khoản ở header trong mùa Giáng sinh, thay cho vòng màu theo hạng (TierAvatar): biểu tượng người đội mũ đỏ viền
// trắng trong vòng hoa thông có quả mọng và nơ đỏ; nhãn hạng đỏ nhung có tuyết đọng. Toàn bộ vẽ bằng SVG tự làm.
import Icon from "@/components/ui/Icon";

// Lá kim quanh vòng: tại mỗi góc, hai nét ngắn xòe sang hai phía của đường tròn tâm (20, 22), bán kính 14.5
function needles(offset: number, length: number) {
  const point = (radius: number, degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${(20 + radius * Math.cos(radians)).toFixed(2)} ${(22 + radius * Math.sin(radians)).toFixed(2)}`;
  };
  return Array.from({ length: 22 }, (_, i) => {
    const angle = offset + (i * 360) / 22;
    return `M${point(14.5, angle)}L${point(14.5 + length, angle + 11)}M${point(14.5, angle)}L${point(14.5 - length, angle + 11)}`;
  }).join("");
}

const outerNeedles = needles(0, 4);
const lightNeedles = needles(8, 3);

// Mũ Giáng sinh, hơi nghiêng (vẽ trong hệ tọa độ 40 × 40 của vòng hoa: vành mũ quanh điểm (20, 15))
function SantaHat() {
  return (
    <g transform="rotate(-14 20 14)">
      <path d="M13 14.5C13.500 6 19 1.500 25 2.500c3.500.6 6 3 7 5.500l-4.500.5c-1.200 1.500-.9 4-.5 6Z" className="fill-xmas-red stroke-xmas-velvet" strokeWidth="0.7" strokeLinejoin="round" />
      <rect x="11.5" y="13" width="17" height="4.4" rx="2.2" className="fill-white stroke-xmas-frost" strokeWidth="0.8" />
      <circle cx="32" cy="9" r="3" className="fill-white stroke-xmas-frost" strokeWidth="0.8" />
    </g>
  );
}

// Khách chưa đăng nhập: biểu tượng người như thường, chỉ thêm chiếc mũ (không vòng hoa, không nhãn).
// Mũ tràn ra ngoài khung 24px nên nút và header giữ nguyên kích thước.
export function FestiveGuestIcon() {
  return (
    <span aria-hidden="true" className="relative inline-flex">
      <Icon name="user" size={24} />
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <g transform="translate(12 3.8) scale(0.85) translate(-20 -15.2)">
          <SantaHat />
        </g>
      </svg>
    </span>
  );
}

// Điện thoại: nhỏ hơn và có lề âm để chỉ chiếm đúng 24px như biểu tượng thường (header không rớt thêm hàng; 640–767px cũng vậy).
// Mũ và nơ được phép tràn ra ngoài khung, nên header không cao thêm.
export function FestiveAvatar() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="-mx-[3px] h-[30px] w-[30px] shrink-0 overflow-visible md:mx-0 md:h-9 md:w-9">
      {/* Vòng hoa thông */}
      <circle cx="20" cy="22" r="14.5" fill="none" strokeWidth="4" className="stroke-xmas-pine" />
      <path d={outerNeedles} strokeWidth="1.8" strokeLinecap="round" className="stroke-xmas-pine" />
      <path d={lightNeedles} strokeWidth="1.1" strokeLinecap="round" className="stroke-che" />
      <circle cx="20" cy="22" r="11.5" className="fill-white" />

      {/* Biểu tượng người */}
      <g fill="none" strokeWidth="1.9" strokeLinecap="round" className="stroke-ink">
        <circle cx="20" cy="20" r="4.4" />
        <path d="M12.8 31.2c.9-4 3.8-5.8 7.2-5.8s6.3 1.8 7.2 5.8" />
      </g>

      {/* Quả mọng đỏ */}
      <g className="fill-xmas-red">
        <circle cx="5.8" cy="25" r="2.3" />
        <circle cx="8.2" cy="28.6" r="1.8" />
        <circle cx="34.6" cy="19" r="2.2" />
      </g>
      <g className="fill-white">
        <circle cx="5.1" cy="24.3" r="0.7" />
        <circle cx="33.9" cy="18.3" r="0.7" />
      </g>

      {/* Quả châu treo, khẽ lắc */}
      <g className="origin-top [transform-box:fill-box] motion-safe:animate-swing">
        <path d="M32.5 29v3" strokeWidth="0.9" className="stroke-xmas-frost" />
        <circle cx="32.5" cy="35" r="3.2" className="fill-gold-light" />
        <circle cx="31.5" cy="34" r="0.9" className="fill-white" />
      </g>

      {/* Nơ đỏ */}
      <g className="fill-xmas-red stroke-xmas-velvet" strokeWidth="0.5" strokeLinejoin="round">
        <path d="M19 36.5 15 41.5l2.8-.4 1.2 2.4 1.6-6ZM21 36.5l4 5-2.8-.4-1.2 2.4-1.6-6Z" />
        <path d="M20 36.5c-3-4-8-4.200-7.5-.5s4.500 3 7.500.5ZM20 36.5c3-4 8-4.200 7.500-.5s-4.500 3-7.500.5Z" />
        <circle cx="20" cy="36.500" r="2" />
      </g>

      <SantaHat />
    </svg>
  );
}

// Nhãn tên hạng (từ 640px): nền đỏ nhung, tuyết đọng mép trên, một bông tuyết cạnh chữ
export function FestiveTierPill({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      data-festive-pill
      className="relative hidden items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-b from-xmas-red to-xmas-velvet px-2 py-1.5 text-xs font-bold leading-none text-white shadow-sm sm:inline-flex"
    >
      <svg viewBox="0 0 64 10" preserveAspectRatio="none" className="absolute -top-[5px] left-0.5 h-[9px] w-[calc(100%-4px)] fill-white stroke-xmas-frost">
        <path
          d="M2 6C3 2 9 .8 15 2.200C21 .2 29 .4 34 2C40 .2 49 .5 54 2.200C59 1.500 63 4 62 6C59 7 57 5.500 55 6C54 9.500 50 9.500 49.500 6C45 5 40 5.500 36 6C33 6.500 31 5 28 5.500C25 6 24 8.500 21.500 8C19.500 7.500 20 5.500 17 5.500C12 5.500 6 7.500 2 6Z"
          strokeWidth="0.7"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* Hai hạt lấp lánh trên tuyết */}
      <span className="absolute -top-1.5 left-[28%] h-1 w-1 rounded-full bg-xmas-ice motion-safe:animate-glow motion-reduce:hidden" />
      <span className="absolute -top-1 right-[22%] h-1 w-1 rounded-full bg-gold-light motion-safe:animate-glow motion-reduce:hidden [animation-delay:1.200s]" />
      <Icon name="snowflake" size={11} className="hidden md:block" />
      {label}
    </span>
  );
}
