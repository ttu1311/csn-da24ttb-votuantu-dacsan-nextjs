import { formatVND } from "@/lib/format";
import { FREE_SHIPPING_MIN } from "@/lib/cart";

// Thanh nhắc trong giỏ hàng và trang thanh toán: còn bao nhiêu nữa thì được miễn phí vận chuyển.
// `compact`: một dòng chữ ngắn và thanh mảnh, không khung (thanh dính đáy ở trang Hộp quà); `aside` = chữ bên phải dòng đó.
export default function FreeShippingProgress({ subtotal, compact = false, aside }: { subtotal: number; compact?: boolean; aside?: string }) {
  const remaining = Math.max(FREE_SHIPPING_MIN - subtotal, 0);
  const percent = Math.min((subtotal / FREE_SHIPPING_MIN) * 100, 100);

  return (
    <div className={compact ? "" : "rounded-lg bg-surface p-4"}>
      <p className={compact ? "flex items-baseline justify-between gap-3 text-xs text-ink" : "text-sm text-ink"}>
        {compact ? (
          <>
            <span className={remaining > 0 ? "" : "font-semibold text-che"}>
              {remaining > 0 ? `Thêm ${formatVND(remaining)} để miễn phí vận chuyển` : "Được miễn phí vận chuyển"}
            </span>
            <span className="shrink-0 text-sm font-bold tabular-nums text-primary">{aside}</span>
          </>
        ) : remaining > 0 ? (
          <>
            Mua thêm <span className="font-semibold text-primary">{formatVND(remaining)}</span> để được{" "}
            <span className="font-semibold">miễn phí vận chuyển</span>.
          </>
        ) : (
          <span className="font-semibold text-che">Đơn hàng của bạn được miễn phí vận chuyển.</span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Tiến độ tới mức miễn phí vận chuyển"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING_MIN}
        aria-valuenow={Math.min(subtotal, FREE_SHIPPING_MIN)}
        className={`overflow-hidden rounded-full ${compact ? "mt-1 h-1 bg-line" : "mt-3 h-2 bg-white"}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${remaining > 0 ? "bg-primary" : "bg-che"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
