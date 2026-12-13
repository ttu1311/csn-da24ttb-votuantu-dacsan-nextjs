"use client";

import Link from "next/link";
import { useCardStats } from "@/components/home/useCardStats";
import CatalogCardSkeleton from "@/components/product/CatalogCardSkeleton";
import CatalogProductCard from "@/components/product/CatalogProductCard";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import { collectionShelf, getBestSellers, newArrivals, type CollectionId } from "@/lib/products";

const SHOWN = 4;
const cardSizes = "(min-width: 1280px) 275px, (min-width: 1024px) 22vw, 46vw";
const gridClass = "mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4";

// linkLabel: tên đầy đủ của liên kết cho trình đọc màn hình khi chữ hiện ra quá chung chung (phải chứa chữ hiện ra)
type ShelfText = { title: string; link: string; linkLabel?: string };
type ShelfData = ReturnType<typeof useShelves>["first"];

const texts = {
  "ban-chay": { title: "Bán chạy", link: "Xem tất cả món bán chạy" },
  "qua-bieu": { title: "Quà biếu", link: "Xem tất cả quà biếu" },
  "hang-moi": { title: "Sản phẩm mới", link: "Xem tất cả", linkLabel: "Xem tất cả sản phẩm mới" },
  "tru-danh": { title: "Đặc sản trứ danh", link: "Xem tất cả đặc sản trứ danh" },
} satisfies Partial<Record<CollectionId, ShelfText>>;

// Kệ "Bán chạy": chỉ gồm món đã bán được. Cửa hàng chưa bán được gì (trình duyệt mới) thì kệ này đổi thành "Quà biếu".
export function BestSellerShelf() {
  return <Shelf {...useShelves().first} />;
}

// Kệ "Sản phẩm mới": các món còn hàng của bộ sưu tập "Hàng mới về", mới thêm nhất trước, tối đa 4.
export function NewArrivalShelf() {
  return <Shelf {...useShelves().fresh} />;
}

// Kệ "Đặc sản trứ danh" (thương hiệu thuộc loại "Chỉ dẫn địa lý"), trên nền xanh lá trà nhạt.
// Điện thoại: nền tràn ra hai mép màn hình, để thẻ rộng bằng thẻ ở kệ trên (nhãn không đè lên nút trái tim).
export function FamedShelf() {
  return <Shelf {...useShelves().famed} panel="-mx-4 bg-che-soft px-4 py-6 sm:mx-0 sm:rounded-3xl sm:p-6 lg:p-10" />;
}

// Món của các kệ, đúng điều kiện của "Gợi ý nhanh" ở trang Sản phẩm (src/lib/products.ts). Để trang không lặp lại cùng
// mấy món, kệ "Quà biếu" và "Đặc sản trứ danh" ưu tiên món chưa bày ở phía trên; kệ "Bán chạy" giữ đúng thứ hạng.
function useShelves() {
  const { isReady, products, productViews, sold, context, cardProps } = useCardStats();
  const shelf = (id: keyof typeof texts, seen?: Set<string>) => ({
    id,
    isReady,
    cardProps,
    items: collectionShelf(products, id, context, sold, productViews, SHOWN, seen),
  });
  // Ba món "Hành trình ba miền" đang bày lúc mới mở trang (Miền Bắc)
  const journey = getBestSellers(products.filter((product) => product.region === "bac"), sold, productViews).slice(0, 3);
  const seen = new Set(journey.map((product) => product.id));
  const best = shelf("ban-chay");
  const first = isReady && best.items.length === 0 ? shelf("qua-bieu", seen) : best;
  const fresh = { id: "hang-moi" as const, isReady, cardProps, items: newArrivals(products, context).filter((product) => product.stock > 0).slice(0, SHOWN) };
  [...first.items, ...fresh.items].forEach((product) => seen.add(product.id));
  return { first, fresh, famed: shelf("tru-danh", seen) };
}

// Một kệ: tiêu đề, liên kết sang trang Sản phẩm đã chọn đúng bộ sưu tập, và tối đa 4 thẻ. Không có món nào thì ẩn cả khối.
function Shelf({ id, isReady, items, cardProps, panel = "" }: ShelfData & { panel?: string }) {
  if (isReady && items.length === 0) return null;
  const text: ShelfText = texts[id];
  return (
    <Reveal>
      <section aria-labelledby={`shelf-${id}`} className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 id={`shelf-${id}`} className="font-display text-3xl/[1.2] font-bold text-ink md:text-title/[1.2]">
            {text.title}
          </h2>
          <Link
            href={`/san-pham?bo-suu-tap=${id}`}
            aria-label={text.linkLabel}
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-dark underline decoration-primary/30 decoration-2 underline-offset-[6px] hover:decoration-primary"
          >
            {text.link}
            <Icon name="arrow" size={16} />
          </Link>
        </div>
        <ul className={gridClass}>
          {isReady
            ? items.map((product) => (
                <li key={product.id} className="flex min-w-0 flex-col">
                  <CatalogProductCard {...cardProps(product)} imageSizes={cardSizes} />
                </li>
              ))
            : [1, 2, 3, 4].map((n) => (
                <li key={n} aria-hidden="true">
                  <CatalogCardSkeleton />
                </li>
              ))}
        </ul>
      </section>
    </Reveal>
  );
}
