import Image from "next/image";
import { useEffect } from "react";
import FreeShippingProgress from "@/components/cart/FreeShippingProgress";
import type { BoxPick } from "@/components/gift/GiftBoxStage";
import Icon from "@/components/ui/Icon";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import { formatVND } from "@/lib/format";
import { regions } from "@/lib/regions";
import type { Region } from "@/types";

type SummaryProps = {
  picks: BoxPick[];
  total: number;
  canAdd: boolean;
  addLabel: string;
  onAdd: () => void;
  onOpen: (region: Region) => void;
};

// Riêng nút này cho chữ xuống dòng (btnBase dùng chung có whitespace-nowrap, nên cần !) để không bị cắt trên màn hẹp
const addClass = `${btnBase} ${btnPrimary} !whitespace-normal text-center !leading-snug disabled:cursor-not-allowed disabled:opacity-60`;

// "Hộp quà của bạn": từ lg dính bên phải khi cuộn, đủ cả thanh miễn phí vận chuyển và nút thêm vào giỏ.
// Dưới lg khung này nằm dưới danh sách món (chỉ chi tiết từng món); phần còn lại ở thanh dính đáy (GiftBottomBar).
export default function GiftSummary({
  picks,
  total,
  canAdd,
  addLabel,
  onAdd,
  onOpen,
  onRemove,
  offNote,
}: SummaryProps & { onRemove: (region: Region) => void; offNote: (pick: BoxPick) => string | null }) {
  const count = picks.filter((pick) => pick.product).length;
  return (
    <aside
      aria-labelledby="gift-summary-title"
      // top-36: ngay dưới Header dính; cao hơn màn hình thì khung tự cuộn bên trong
      className="rounded-2xl border border-line bg-white p-4 sm:p-5 lg:sticky lg:top-36 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="gift-summary-title" className="font-display text-xl font-semibold text-ink">
          Hộp quà của bạn
        </h2>
        <p className="text-sm text-ink-muted">
          Đã chọn {count}/{picks.length} món
        </p>
      </div>

      <ul className="mt-3 divide-y divide-line">
        {picks.map((pick) => {
          const { region, product } = pick;
          const note = offNote(pick);
          return (
            <li key={region} className="flex min-h-[4.5rem] items-center gap-3 py-2">
              {product ? (
                <>
                  <Image src={product.image} alt="" loading="eager" width={112} height={112} sizes="56px" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-balance break-words text-sm font-semibold leading-snug text-ink">{product.name}</p>
                    <p className="text-sm tabular-nums text-ink-muted">{formatVND(product.price)}</p>
                    {note && <p className="text-xs font-medium text-gold-ink">{note}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(region)}
                    aria-label={`Bỏ ${product.name} khỏi hộp quà`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 hover:bg-surface hover:text-sale"
                  >
                    <Icon name="x" size={16} />
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => onOpen(region)} className="group flex flex-1 items-center gap-3 text-left">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-line text-ink-muted group-hover:border-primary group-hover:text-primary">
                    <Icon name="plus" size={18} />
                  </span>
                  <span className="text-sm text-ink-muted group-hover:text-primary">Chưa có món {regions[region].label}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <span className="font-semibold text-ink">Giá cả hộp</span>
        <span className="text-xl font-bold tabular-nums text-primary">{count === 0 ? "—" : formatVND(total)}</span>
      </p>

      <div className="mt-3 max-lg:hidden">
        <FreeShippingProgress subtotal={total} />
        <button type="button" onClick={onAdd} disabled={!canAdd} className={`${addClass} mt-3 w-full !px-2 py-3 text-[15px]`}>
          <Icon name="bag" size={18} className="shrink-0" />
          {addLabel}
        </button>
      </div>

      <p className="mt-3 text-sm text-ink-muted">
        Tích <span className="font-medium text-ink">“Gói quà và kèm thiệp”</span> khi thanh toán để được gói miễn phí.
      </p>
    </aside>
  );
}

// Thanh dính ở đáy màn hình dưới lg: thanh miễn phí vận chuyển, tổng tiền, ba món đã chọn và nút thêm vào giỏ.
// z-30, thấp hơn nút "Lên đầu trang" (z-40) và thông báo giỏ (z-50); các nút đó được nâng lên trên thanh
// nhờ biến --bottom-bar (globals.css), bật bằng class has-gift-bar ở <html>.
export function GiftBottomBar({ picks, total, canAdd, addLabel, onAdd, onOpen }: SummaryProps) {
  useEffect(() => {
    document.documentElement.classList.add("has-gift-bar");
    return () => document.documentElement.classList.remove("has-gift-bar");
  }, []);

  return (
    <section aria-label="Tóm tắt hộp quà" className="fixed inset-x-0 bottom-0 z-30 h-[var(--bottom-bar)] border-t border-line bg-white shadow-card lg:hidden">
      <div className="mx-auto flex h-full max-w-xl flex-col justify-center gap-2 px-3">
        <FreeShippingProgress subtotal={total} compact aside={picks.some((pick) => pick.product) ? formatVND(total) : "—"} />
        <div className="flex items-center gap-2">
          <ul className="flex shrink-0 gap-1">
            {picks.map(({ region, product }) => (
              <li key={region}>
                <button
                  type="button"
                  onClick={() => onOpen(region)}
                  aria-label={product ? `${regions[region].label}: ${product.name}. Đổi món` : `Chọn món ${regions[region].label}`}
                  className={`relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg text-[11px] font-semibold text-ink-muted ${
                    product ? "" : "border-2 border-dashed border-line"
                  }`}
                >
                  {product ? (
                    <Image key={product.id} src={product.image} alt="" loading="eager" fill sizes="44px" className="object-cover motion-safe:animate-pop-in" />
                  ) : (
                    regions[region].label.replace("Miền ", "")
                  )}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onAdd} disabled={!canAdd} className={`${addClass} !min-h-11 min-w-0 flex-1 !px-2 text-sm`}>
            {addLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
