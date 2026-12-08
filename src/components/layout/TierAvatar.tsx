import Icon from "@/components/ui/Icon";
import { tierStyles } from "@/components/ui/tierStyles";
import type { TierId } from "@/lib/loyalty";

// Hạt lấp lánh bốn cánh. Người bật "giảm chuyển động" thì không có hạt nào.
function Sparkle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className={`absolute fill-current motion-safe:animate-twinkle motion-reduce:hidden ${className}`}>
      <path d="M5 0C5.5 3 7 4.500 10 5C7 5.500 5.500 7 5 10C4.500 7 3 5.500 0 5C3 4.500 4.500 3 5 0Z" />
    </svg>
  );
}

// Biểu tượng người trong vòng màu theo hạng thành viên (header). Điện thoại: vòng nhỏ hơn và có lề âm để chỉ chiếm đúng 24px
// như biểu tượng thường, nếu không header bị rớt thêm một hàng.
export default function TierAvatar({ tier }: { tier: TierId }) {
  return (
    <span className={`relative -mx-0.5 inline-flex h-7 w-7 shrink-0 rounded-full p-[2.5px] shadow-sm sm:mx-0 sm:h-8 sm:w-8 ${tierStyles[tier].ring}`}>
      <span className="flex flex-1 items-center justify-center rounded-full bg-white">
        <Icon name="user" size={18} />
      </span>
      {tier === "diamond" && (
        <>
          <Sparkle className="-right-1 -top-1 h-2.5 w-2.5 text-tier-spark-violet" />
          <Sparkle className="-bottom-0.5 -left-1 h-2 w-2 text-tier-spark-sky [animation-delay:1.2s]" />
        </>
      )}
    </span>
  );
}
