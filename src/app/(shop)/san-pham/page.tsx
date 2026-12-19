import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageLayout";
import CatalogCardSkeleton from "@/components/product/CatalogCardSkeleton";
import ProductListing from "@/components/products/ProductListing";

export const metadata: Metadata = {
  title: "Sản phẩm — Đặc sản 3 Miền",
  description: "Tất cả sản phẩm của Đặc sản 3 Miền: quà quê Bắc, Trung, Nam.",
};

// Từ khóa và bộ lọc nằm trên địa chỉ trang và do ProductListing đọc (useSearchParams), nên trang không cần đọc searchParams
// và KHÔNG đặt key theo từ khóa: tìm từ khóa mới ở header không làm mất các bộ lọc đang chọn.
// Địa chỉ: ?q=<từ khóa> (ô tìm kiếm ở header), ?bo-suu-tap=ban-chay|hang-moi|danh-gia-cao|qua-bieu|an-vat|tru-danh ("Gợi ý nhanh"),
// ?region=bac (lặp được: liên kết miền ở trang chủ, nút miền trong bộ lọc),
// ?province=Cà Mau (lặp được), ?brand=Hồng Lam (lặp được; liên kết tên thương hiệu ở trang chi tiết), ?sort=price-asc|price-desc,
// ?price=under-100|100-300|over-300 (mức gợi ý) | min:max (tự nhập, đồng; xem src/lib/priceFilter.ts; link cũ 100-200 và over-200 vẫn dùng được).
export default function ProductListingPage() {
  return (
    <PageContainer className="pb-8 pt-5 lg:pb-12">
      {/* Tiêu đề chính của trang chỉ để trình đọc màn hình đọc; nhìn thấy thì "Gợi ý nhanh" bắt đầu ngay dưới thanh menu */}
      <h1 className="sr-only">Tất cả sản phẩm</h1>

      <Suspense
        fallback={
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <CatalogCardSkeleton key={n} />
            ))}
          </div>
        }
      >
        <ProductListing />
      </Suspense>
    </PageContainer>
  );
}
