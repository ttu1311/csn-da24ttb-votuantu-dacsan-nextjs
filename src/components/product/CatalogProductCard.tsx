import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/product/AddToCartButton";
import ProductPrice from "@/components/product/ProductPrice";
import WishlistButton from "@/components/product/WishlistButton";
import { regionTheme } from "@/components/products/regionTheme";
import Stars from "@/components/reviews/Stars";
import Icon from "@/components/ui/Icon";
import { formatVND } from "@/lib/format";
import { discountPercent, isLowStock, productProvince, savingAmount, type ProductBadge } from "@/lib/products";
import { regions } from "@/lib/regions";
import { formatRating, type RatingSummary } from "@/lib/reviews";
import { keepLastWords } from "@/lib/text";
import type { Product } from "@/types";

// Gợi ý kích thước ảnh theo lưới của trang Sản phẩm: 2 cột (điện thoại), 3 cột (tablet), 2 cột (lg, có sidebar), 3 cột (xl)
const sizes = "(min-width: 1280px) 290px, (min-width: 1024px) 30vw, (min-width: 768px) 30vw, 48vw";

// Thẻ sản phẩm của trang Sản phẩm (/san-pham) và trang chủ. Số liệu (đã bán, đánh giá, nhãn) do nơi bày thẻ tính một lần cho cả danh sách.
// `imageSizes`: truyền khi bề rộng thẻ khác lưới của trang Sản phẩm. `showSaving`: thêm dòng "Tiết kiệm …" (khối khuyến mãi).
// - Ảnh lớn bo mềm, phóng nhẹ khi rê chuột. Nhãn "Bán chạy / Top n" hoặc "Mới" (tính ở productBadges) ở góc trên trái.
// - Hàng tỉnh: ghim + tên tỉnh + nhãn nhỏ màu theo miền.
// - Dòng sao chỉ hiện khi sản phẩm đã có đánh giá. "Chỉ còn N" chỉ hiện khi sắp hết (isLowStock). Hết hàng: ảnh mờ, nhãn "Hết hàng", nút khóa.
export default function CatalogProductCard({
  product,
  sold,
  rating,
  badge,
  eager = false,
  imageSizes = sizes,
  showSaving = false,
}: {
  product: Product;
  sold: number;
  rating?: RatingSummary;
  badge?: ProductBadge;
  eager?: boolean;
  imageSizes?: string;
  showSaving?: boolean;
}) {
  const discount = discountPercent(product);
  const detailUrl = `/san-pham/${product.id}`;
  const province = productProvince(product);
  const theme = regionTheme[product.region];
  const soldOut = product.stock <= 0;
  const lowStock = isLowStock(product);

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-line bg-white p-2 transition-[box-shadow,border-color,transform] duration-200 focus-within:border-primary/40 hover:border-primary/30 hover:shadow-card motion-safe:hover:-translate-y-0.5 sm:p-2.5">
      {/* container-type: nhãn ở góc ảnh đo theo bề rộng ảnh (thẻ hẹp thì "Top n bán chạy" rút còn "Top n", không đè lên trái tim) */}
      <div className="relative overflow-hidden rounded-xl bg-surface [container-type:inline-size]">
        {/* Ảnh liên kết tới trang chi tiết. Tên bên dưới là liên kết thân thiện với bàn phím. */}
        <Link href={detailUrl} tabIndex={-1} aria-hidden="true" className="block">
          <Image
            src={product.image}
            width={960}
            height={720}
            alt={product.name}
            loading={eager ? "eager" : undefined}
            sizes={imageSizes}
            className={`block aspect-square h-auto w-full object-cover transition-[transform,opacity,filter] duration-500 ease-out motion-safe:group-hover:scale-105 ${soldOut ? "opacity-50 grayscale" : ""}`}
          />
        </Link>

        {badge && (
          <span
            className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold leading-none text-white shadow-sm sm:left-2.5 sm:top-2.5 ${
              badge.kind === "best" ? "bg-primary" : "bg-che"
            }`}
          >
            {badge.kind !== "best" ? (
              "Mới"
            ) : badge.rank <= 3 ? (
              <>
                Top {badge.rank} <span className="[@container(max-width:11.5rem)]:sr-only">bán chạy</span>
              </>
            ) : (
              "Bán chạy"
            )}
          </span>
        )}
        <div className="absolute right-1.5 top-1.5 sm:right-2 sm:top-2">
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
        {discount > 0 && !soldOut && (
          <span className="absolute bottom-2 left-2 rounded-md bg-sale px-2 py-1 text-xs font-bold leading-none text-white sm:bottom-2.5 sm:left-2.5">-{discount}%</span>
        )}
        {soldOut && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="rounded-full bg-ink px-4 py-2 text-sm font-bold uppercase tracking-wide text-white shadow-sm">Hết hàng</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-3 sm:px-1.5">
        {/* Tỉnh (ghim) và miền. Điện thoại (2 cột): miền chỉ là một chấm màu cạnh ghim, tên tỉnh một dòng (dài thì "…"), để thẻ cao đều;
            từ sm: nhãn chữ miền như thường. */}
        <p className="flex min-w-0 items-center gap-x-2 gap-y-1 text-sm text-ink-muted sm:flex-wrap">
          <span className="flex min-w-0 max-w-full items-center gap-1" title={product.origin}>
            <span aria-hidden="true" className={`mr-0.5 h-2.5 w-2.5 shrink-0 rounded-full sm:hidden ${theme.dot}`} />
            <span className="sr-only sm:hidden">{regions[product.region].label}, </span>
            <Icon name="pin" size={14} className="text-primary" />
            <span className="truncate">{province}</span>
          </span>
          <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold sm:inline-block ${theme.chip}`}>{regions[product.region].label}</span>
        </p>

        {/* Điện thoại: luôn chừa đủ 2 dòng cho tên, để giá và nút của các thẻ nằm ngang hàng nhau giữa các hàng;
            tên dài được thêm dòng thứ ba thay vì bị cắt mất địa danh */}
        <h3 className="mt-1.5 line-clamp-3 min-h-[2.75em] sm:line-clamp-2 break-words text-base font-semibold leading-snug sm:min-h-0 sm:text-lg">
          <Link href={detailUrl} className="transition-colors duration-200 hover:text-primary">
            {keepLastWords(product.name)}
          </Link>
        </h3>

        {rating && rating.count > 0 && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-muted">
            <Stars value={rating.average} size={14} />
            <span aria-hidden="true" className="font-medium text-ink">
              {formatRating(rating.average)}
            </span>
            <span aria-hidden="true">({rating.count})</span>
            <span className="sr-only">
              Điểm trung bình {formatRating(rating.average)} trên 5 sao, {rating.count} đánh giá
            </span>
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <ProductPrice product={product} className="text-base sm:text-lg" oldClassName="text-sm" />
          </p>
          {sold > 0 && <span className="whitespace-nowrap text-xs text-ink-muted sm:text-sm">Đã bán {sold}</span>}
        </div>

        {showSaving && savingAmount(product) > 0 && (
          <p className="mt-2 w-fit rounded-full bg-sale/10 px-2.5 py-1 text-xs font-semibold text-sale">Tiết kiệm {formatVND(savingAmount(product))}</p>
        )}

        {lowStock && (
          <p className="mt-2">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold-soft px-2.5 py-1 text-xs font-semibold text-gold-ink">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
              Chỉ còn {product.stock}
            </span>
          </p>
        )}

        <div className="mt-auto pt-3">
          <AddToCartButton productId={product.id} productName={product.name} variant="compact" />
        </div>
      </div>
    </article>
  );
}
