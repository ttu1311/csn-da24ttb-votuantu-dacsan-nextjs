import Image from "next/image";
import GiftBoxDrawing, { slotStyle } from "@/components/gift/GiftBoxDrawing";
import Icon from "@/components/ui/Icon";
import { regions } from "@/lib/regions";
import type { Product, Region } from "@/types";

export type BoxPick = { region: Region; product: Product | undefined };

// Hình hộp quà ở đầu trang: ngăn đã có món hiện ảnh thật (bấm để đổi, × để bỏ), ngăn trống viền đứt ghi tên miền (bấm để chọn).
// `noMatch`: miền không có món nào khớp dịp / ngân sách.
export default function GiftBoxStage({
  picks,
  noMatch,
  onOpen,
  onRemove,
}: {
  picks: BoxPick[];
  noMatch: (region: Region) => boolean;
  onOpen: (region: Region) => void;
  onRemove: (region: Region) => void;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[18rem] md:max-w-[30rem] xl:max-w-[38rem]">
      <GiftBoxDrawing labelClass="text-[11px] max-sm:text-[14px]" />
      <ul aria-label="Ba ngăn của hộp quà">
        {picks.map(({ region, product }, index) => {
          const label = regions[region].label;
          const missing = !product && noMatch(region);
          return (
            <li key={region} style={slotStyle(index, 3)} className="absolute aspect-square">
              {product ? (
                // key: đổi món thì món mới rơi vào ngăn (cùng nút ×); ba ngăn rơi lần lượt khi được ghép cùng lúc
                <div key={product.id} style={{ animationDelay: `${index * 110}ms` }} className="relative h-full w-full motion-safe:animate-drop-in">
                  <button
                    type="button"
                    onClick={() => onOpen(region)}
                    aria-label={`${label}: ${product.name}. Đổi món`}
                    title={product.name}
                    className="relative block h-full w-full overflow-hidden rounded"
                  >
                    <Image src={product.image} fill alt="" loading="eager" sizes="(min-width: 1280px) 150px, (min-width: 768px) 120px, 72px" className="object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(region)}
                    aria-label={`Bỏ ${product.name} khỏi hộp quà`}
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-ink text-white shadow-sm transition-colors duration-200 hover:bg-sale"
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpen(region)}
                  aria-label={missing ? `${label}: chưa có món khớp` : `Chọn món ${label}`}
                  className={`flex h-full w-full flex-col items-center justify-center gap-0.5 rounded border-2 border-dashed px-0.5 text-center transition-colors duration-200 hover:border-primary hover:text-primary ${
                    missing ? "border-gold bg-gold-soft text-gold-ink" : "border-brown/40 text-ink-muted"
                  }`}
                >
                  {!missing && <Icon name="plus" size={18} />}
                  <span className="whitespace-nowrap text-xs font-semibold max-[359px]:text-[11px]">{label}</span>
                  {missing && <span className="text-[11px] leading-tight">Chưa có món</span>}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
