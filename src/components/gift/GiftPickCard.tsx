import Image from "next/image";
import Stars from "@/components/reviews/Stars";
import Icon from "@/components/ui/Icon";
import { formatVND } from "@/lib/format";
import { discountPercent, productProvince } from "@/lib/products";
import { formatRating, type RatingSummary } from "@/lib/reviews";
import { keepLastWords } from "@/lib/text";
import type { Product } from "@/types";

// Biến thể gọn của CatalogProductCard để chọn món cho hộp quà: cả thẻ là một radio (bàn phím: Tab vào nhóm,
// phím mũi tên để đổi món). Món đang trong hộp có viền cam và dấu tích; món không khớp dịp / ngân sách thì ảnh mờ.
export default function GiftPickCard({
  product,
  picked,
  matches,
  offNote,
  sold,
  rating,
  eager,
  onPick,
}: {
  product: Product;
  picked: boolean;
  matches: boolean; // khớp đủ tiêu chí khách đã chọn (false khi chưa chọn tiêu chí nào)
  offNote: string | null; // lệch tiêu chí nào ("Ngoài ngân sách"…)
  sold: number;
  rating?: RatingSummary;
  eager: boolean; // mấy thẻ đầu tải ảnh ngay (như trang Sản phẩm)
  onPick: () => void;
}) {
  const discount = discountPercent(product);
  const dimmed = offNote !== null && !picked;
  return (
    <label
      className={`group relative flex h-full cursor-pointer flex-col rounded-2xl border-2 bg-white p-1.5 transition-[box-shadow,border-color] duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary sm:p-2 ${
        picked ? "border-primary shadow-card" : "border-line hover:border-primary/40 hover:shadow-card"
      }`}
    >
      <input type="radio" name={`gift-${product.region}`} value={product.id} checked={picked} onChange={onPick} className="sr-only" />
      <span className="relative block overflow-hidden rounded-xl bg-surface">
        <Image
          src={product.image}
          alt=""
          loading={eager ? "eager" : undefined}
          width={480}
          height={480}
          sizes="(min-width: 1280px) 215px, (min-width: 640px) 220px, 45vw"
          className={`block aspect-square h-auto w-full object-cover transition-[transform,opacity,filter] duration-500 ease-out motion-safe:group-hover:scale-105 ${
            dimmed ? "opacity-40 grayscale" : ""
          }`}
        />
        {picked && (
          <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-sm motion-safe:animate-pop-in">
            <Icon name="check" size={18} />
          </span>
        )}
        {discount > 0 && (
          <span className="absolute bottom-2 left-2 rounded-md bg-sale px-2 py-1 text-xs font-bold leading-none text-white">-{discount}%</span>
        )}
      </span>
      <span className="flex flex-1 flex-col px-1 pb-1 pt-2.5">
        <span className="flex min-w-0 items-center gap-1 text-sm text-ink-muted" title={product.origin}>
          <Icon name="pin" size={14} className="text-primary" />
          <span className="truncate">{productProvince(product)}</span>
        </span>
        <span className="mt-1 block text-balance break-words font-semibold leading-snug text-ink">{keepLastWords(product.name)}</span>
        <span className="mt-0.5 block text-balance text-sm text-ink-muted">{keepLastWords(product.pack)}</span>
        {rating && rating.count > 0 && (
          <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-muted">
            <Stars value={rating.average} size={14} />
            <span aria-hidden="true">
              <span className="font-medium text-ink">{formatRating(rating.average)}</span> ({rating.count})
            </span>
            <span className="sr-only">
              Điểm trung bình {formatRating(rating.average)} trên 5 sao, {rating.count} đánh giá
            </span>
          </span>
        )}
        <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-2">
          <span className="whitespace-nowrap font-bold tabular-nums text-ink sm:text-lg">{formatVND(product.price)}</span>
          {sold > 0 && <span className="whitespace-nowrap text-xs text-ink-muted">Đã bán {sold}</span>}
        </span>
        {/* Có dịp / ngân sách: món hợp lựa chọn, hay lệch ở đâu */}
        {(matches || offNote) && (
          <span
            className={`mt-2 w-fit text-balance rounded-lg px-2 py-1 text-xs font-semibold ${matches ? "bg-che-soft text-che" : "bg-gold-soft text-gold-ink"}`}
          >
            {matches ? "Hợp lựa chọn" : offNote}
          </span>
        )}
      </span>
    </label>
  );
}
