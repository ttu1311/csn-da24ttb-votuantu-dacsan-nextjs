import { formatVND } from "@/lib/format";
import type { Product } from "@/types";

// Giá của một sản phẩm. Có giá cũ: giá mới màu đỏ giảm giá, giá cũ xám nhạt gạch ngang (xám nhạt nhất mà vẫn đạt 4,5:1
// trên nền trắng và nền dòng đang chọn). Không có giá cũ: chỉ một giá, màu `plainColor`.
// Trả về các phần tử liền nhau để mỗi nơi tự xếp (cùng hàng hay hai dòng). Cỡ chữ truyền qua className / oldClassName.
export default function ProductPrice({
  product,
  className,
  oldClassName,
  plainColor = "text-ink",
}: {
  product: Product;
  className: string;
  oldClassName: string;
  plainColor?: string;
}) {
  return (
    <>
      <span className={`whitespace-nowrap font-bold tabular-nums ${product.oldPrice ? "text-sale" : plainColor} ${className}`}>
        {formatVND(product.price)}
      </span>
      {product.oldPrice && (
        <span className={`whitespace-nowrap tabular-nums text-ink-muted/85 line-through ${oldClassName}`}>
          <span className="sr-only">Giá cũ </span>
          {formatVND(product.oldPrice)}
        </span>
      )}
    </>
  );
}
