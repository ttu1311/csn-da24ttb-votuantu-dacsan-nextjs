"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import CatalogCardSkeleton from "@/components/product/CatalogCardSkeleton";
import CatalogProductCard from "@/components/product/CatalogProductCard";
import FilterDrawer from "@/components/products/FilterDrawer";
import ProductFilters from "@/components/products/ProductFilters";
import ProductToolbar, { type FilterChip } from "@/components/products/ProductToolbar";
import QuickPicks from "@/components/products/QuickPicks";
import Icon from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import { normalizeProvince } from "@/data/provinces";
import { matchesPriceRange, normalizePriceParam, parsePriceParam, priceLabel } from "@/lib/priceFilter";
import {
  brandOptionsFor,
  collectionOptions,
  countByRegionField,
  matchesBrands,
  matchesCollection,
  parseCollectionParam,
  productBadges,
  productCollections,
  productProvince,
  provinceOptionsFor,
  sortNewestFirst,
  type CollectionId,
} from "@/lib/products";
import { isRegion, regions as allRegions } from "@/lib/regions";
import { ratingsByProduct, soldCounts } from "@/lib/reviews";
import { matchesSearch } from "@/lib/search";
import type { Region } from "@/types";

// Thêm giá trị nếu chưa có trong danh sách, bỏ đi nếu đã có
function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

const SORT_VALUES = ["newest", "price-asc", "price-desc"];

// Trạng thái tìm kiếm / lọc / sắp xếp, đọc từ và ghi lên địa chỉ trang (?q=…&bo-suu-tap=…&region=…&province=…&brand=…&price=…&sort=…)
type ListingQuery = {
  q: string;
  collection: CollectionId | null;
  regions: Region[];
  provinces: string[];
  brands: string[];
  price: string;
  sort: string;
};

function unique<T>(list: T[]) {
  return [...new Set(list)];
}

// Địa chỉ ứng với một trạng thái; giá trị mặc định (không từ khóa, mọi mức giá, mới nhất) không ghi lên địa chỉ
function toUrl(pathname: string, query: ListingQuery) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.collection) params.set("bo-suu-tap", query.collection);
  query.regions.forEach((region) => params.append("region", region));
  query.provinces.forEach((province) => params.append("province", province));
  query.brands.forEach((brand) => params.append("brand", brand));
  if (query.price !== "all") params.set("price", query.price);
  if (query.sort !== "newest") params.set("sort", query.sort);
  const text = params.toString();
  return text ? `${pathname}?${text}` : pathname;
}

// Ghi địa chỉ mới bằng history.replaceState của trình duyệt chứ không bằng router.replace: Next.js (từ 14.1) đồng bộ
// replaceState với useSearchParams, nên danh sách cập nhật ngay mà không phải chờ server trả về trang (router.replace gửi một
// yêu cầu tới server cho mỗi lần đổi ?…, mạng chậm thì ô tích có cảm giác trễ). Trang này không đọc searchParams ở server
// (xem src/app/(shop)/san-pham/page.tsx), nên không có gì cần server vẽ lại. Không thêm mục lịch sử, không cuộn trang.
function replaceUrl(url: string) {
  window.history.replaceState(null, "", url);
}

// Giữ tìm kiếm / lọc / sắp xếp (nằm trên địa chỉ trang, nên F5, Back và chia sẻ link giữ nguyên) và hiển thị các sản phẩm
// đã lọc từ localStorage. Từ khóa đến từ ô tìm kiếm ở header (?q=): ở đây không có ô nhập từ khóa.
export default function ProductListing() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isReady, products, orders, reviews, productViews } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // Đọc địa chỉ. Giá trị lạ thì bỏ qua; tên tỉnh trước sáp nhập (?province=Sóc Trăng) đổi sang tên tỉnh mới (Cần Thơ).
  const query: ListingQuery = {
    q: (searchParams.get("q") ?? "").trim().slice(0, 100),
    collection: parseCollectionParam(searchParams.get("bo-suu-tap")),
    regions: unique(searchParams.getAll("region").filter(isRegion)),
    provinces: unique(searchParams.getAll("province").map((name) => normalizeProvince(name.slice(0, 100))).filter(Boolean)),
    brands: unique(searchParams.getAll("brand").map((name) => name.trim().slice(0, 100)).filter(Boolean)),
    price: normalizePriceParam(searchParams.get("price")),
    sort: SORT_VALUES.includes(searchParams.get("sort") ?? "") ? (searchParams.get("sort") as string) : "newest",
  };
  const { q: search, regions, price, sort } = query;
  const priceRange = parsePriceParam(price);

  // Các ô chọn tỉnh kèm số sản phẩm của tỉnh đó, xếp A đến Z. Có tích miền thì chỉ các tỉnh thuộc các miền đó (src/lib/products.ts).
  const provinceOptions = provinceOptionsFor(products, regions);

  // Các ô chọn thương hiệu, cùng quy tắc với tỉnh
  const brandOptions = brandOptionsFor(products, regions);

  // Chỉ giữ các tỉnh / thương hiệu đang có ô trong danh sách. Tên trên địa chỉ không có ô (gõ sai, không có trong danh mục,
  // sản phẩm đã bị xóa, hoặc không thuộc miền đang tích, ví dụ ?region=bac&province=Cà Mau) thì bỏ, để không bao giờ lọc theo
  // một giá trị mà không thấy ô nào được tích.
  const keepShown = (list: string[], options: { name: string }[]) =>
    list.filter((value) => options.some((option) => option.name === value));
  const activeProvinces = isReady ? keepShown(query.provinces, provinceOptions) : query.provinces;
  const activeBrands = isReady ? keepShown(query.brands, brandOptions) : query.brands;

  // Số liệu cho thẻ sản phẩm và "Gợi ý nhanh", tính một lần cho cả danh sách: bộ sưu tập đọc chính nhãn và điểm đánh giá mà thẻ hiển thị
  const sold = soldCounts(orders);
  const badges = productBadges(products, sold, productViews);
  const ratings = ratingsByProduct(reviews);
  const collectionContext = { badges, ratings };
  const quickPicks = collectionOptions(products, collectionContext);
  // Giống tỉnh: bộ sưu tập trên địa chỉ mà không có ô (không còn sản phẩm nào) thì bỏ qua
  const activeCollection = !isReady || quickPicks.some((option) => option.id === query.collection) ? query.collection : null;

  // Địa chỉ còn tỉnh, thương hiệu hoặc bộ sưu tập đã bị bỏ ở trên: viết lại địa chỉ cho khớp (chip và ô chọn vốn đã đúng vì dùng giá trị đã lọc)
  const cleanUrl =
    activeProvinces.length !== query.provinces.length ||
    activeBrands.length !== query.brands.length ||
    activeCollection !== query.collection
      ? toUrl(pathname, { ...query, collection: activeCollection, provinces: activeProvinces, brands: activeBrands })
      : null;
  useEffect(() => {
    if (cleanUrl) replaceUrl(cleanUrl);
  }, [cleanUrl]);

  // Đổi một phần trạng thái: ghi lên địa chỉ (không thêm mục lịch sử, không cuộn lên đầu)
  function update(patch: Partial<ListingQuery>) {
    replaceUrl(toUrl(pathname, { ...query, collection: activeCollection, provinces: activeProvinces, brands: activeBrands, ...patch }));
  }

  // Đổi các miền đang tích: tỉnh / thương hiệu đang tích mà không còn ô trong danh sách mới thì bỏ tích luôn (cả trên địa chỉ và chip)
  function setRegions(nextRegions: Region[]) {
    update({
      regions: nextRegions,
      provinces: keepShown(activeProvinces, provinceOptionsFor(products, nextRegions)),
      brands: keepShown(activeBrands, brandOptionsFor(products, nextRegions)),
    });
  }

  // 1. Lọc. Danh sách vùng/tỉnh/thương hiệu rỗng nghĩa là "không lọc". Trong một nhóm là HOẶC, giữa các nhóm là VÀ.
  const filtered = products.filter(
    (product) =>
      matchesSearch(product, search) &&
      matchesCollection(product, activeCollection, collectionContext) &&
      (regions.length === 0 || regions.includes(product.region)) &&
      (activeProvinces.length === 0 || activeProvinces.includes(productProvince(product))) &&
      matchesBrands(product, activeBrands) &&
      matchesPriceRange(product.price, priceRange)
  );

  // 2. Sắp xếp. Chỉ sắp xếp theo giá khi khách chọn; mặc định "Mới nhất".
  // (Từ khóa không đổi thứ tự: món khớp tốt nhất đã có ở bảng gợi ý của header.)
  let visible = sortNewestFirst(filtered);
  if (sort === "price-asc") visible = [...filtered].sort((a, b) => a.price - b.price);
  if (sort === "price-desc") visible = [...filtered].sort((a, b) => b.price - a.price);

  // Các điều kiện đang áp dụng, mỗi cái một chip để bỏ riêng
  const chips: FilterChip[] = [
    ...(search ? [{ key: "q", label: `Từ khóa: «${search}»`, onRemove: () => update({ q: "" }) }] : []),
    ...productCollections
      .filter((collection) => collection.id === activeCollection)
      .map((collection) => ({ key: "collection", label: `Gợi ý: ${collection.label}`, onRemove: () => update({ collection: null }) })),
    ...regions.map((region) => ({
      key: `region-${region}`,
      label: allRegions[region].label,
      onRemove: () => setRegions(regions.filter((item) => item !== region)),
    })),
    ...activeProvinces.map((province) => ({
      key: `province-${province}`,
      label: province,
      onRemove: () => update({ provinces: activeProvinces.filter((item) => item !== province) }),
    })),
    ...activeBrands.map((brand) => ({
      key: `brand-${brand}`,
      label: brand,
      onRemove: () => update({ brands: activeBrands.filter((item) => item !== brand) }),
    })),
    ...(price !== "all"
      ? [{ key: "price", label: priceLabel(price), onRemove: () => update({ price: "all" }) }]
      : []),
  ];
  const hasFilters = regions.length > 0 || activeProvinces.length > 0 || activeBrands.length > 0 || price !== "all";

  // "Xóa bộ lọc" của bộ lọc bên trái: không đụng tới gợi ý nhanh và từ khóa
  function resetFilters() {
    update({ regions: [], provinces: [], brands: [], price: "all" });
  }

  // "Xóa tất cả" trên thanh điều kiện và "Xóa bộ lọc" khi không có kết quả: bỏ cả từ khóa, gợi ý nhanh, miền, tỉnh, thương hiệu và giá
  function clearAll() {
    update({ q: "", collection: null, regions: [], provinces: [], brands: [], price: "all" });
  }
  const hasConditions = hasFilters || activeCollection !== null;

  const activeFilterCount = regions.length + activeProvinces.length + activeBrands.length + (price !== "all" ? 1 : 0);

  const filters = (
    <ProductFilters
      regions={regions}
      regionCounts={countByRegionField(products)}
      provinceOptions={provinceOptions}
      provinces={activeProvinces}
      brandOptions={brandOptions}
      brands={activeBrands}
      price={price}
      onToggleRegion={(region) => setRegions(toggle(regions, region))}
      onToggleProvince={(province) => update({ provinces: toggle(activeProvinces, province) })}
      onToggleBrand={(brand) => update({ brands: toggle(activeBrands, brand) })}
      onPriceChange={(value) => update({ price: value })}
      onReset={resetFilters}
    />
  );

  return (
    <>
      {/* Gợi ý nhanh: mỗi lúc chọn một bộ sưu tập, bấm lại thì bỏ; kết hợp với bộ lọc bên trái, từ khóa và sắp xếp */}
      <QuickPicks
        loading={!isReady}
        options={quickPicks}
        selected={activeCollection}
        onToggle={(id) => update({ collection: activeCollection === id ? null : id })}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-8">
        {/* Bộ lọc bên TRÁI từ lg, dính khi cuộn (tự cuộn bên trong nếu cao hơn màn hình). Dưới lg: mở bằng nút "Bộ lọc" thành ngăn trượt. */}
        <aside
          aria-label="Bộ lọc sản phẩm"
          className="hidden rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-36 lg:block lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto [scrollbar-color:rgb(var(--c-line))_transparent] [scrollbar-width:thin]"
        >
          {filters}
        </aside>

        <section aria-label="Danh sách sản phẩm" className="min-w-0">
          <ProductToolbar
            total={isReady ? visible.length : 0}
            search={search}
            chips={chips}
            onClearAll={clearAll}
            sort={sort}
            onSortChange={(value) => update({ sort: value })}
            activeFilterCount={activeFilterCount}
            onOpenFilters={() => setDrawerOpen(true)}
          />

          {!isReady ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <CatalogCardSkeleton key={n} />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
              {/* Minh họa nhẹ: hộp rỗng và kính lúp, vẽ bằng SVG */}
              <svg width="132" height="96" viewBox="0 0 132 96" fill="none" aria-hidden="true" className="mx-auto">
                <path d="M18 40 66 20l48 20v36L66 90 18 76V40Z" style={{ fill: "rgb(var(--c-gold-soft))", stroke: "rgb(var(--c-gold))" }} strokeWidth="2" strokeLinejoin="round" />
                <path d="M18 40 66 60l48-20M66 60v30" style={{ stroke: "rgb(var(--c-gold))" }} strokeWidth="2" strokeLinejoin="round" />
                <circle cx="98" cy="30" r="14" style={{ fill: "white", stroke: "rgb(var(--c-primary))" }} strokeWidth="3" />
                <path d="m108 40 12 12" style={{ stroke: "rgb(var(--c-primary))" }} strokeWidth="4" strokeLinecap="round" />
                <path d="M92 30h12" style={{ stroke: "rgb(var(--c-primary))" }} strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <p className="mt-5 text-lg font-semibold text-ink">Không tìm thấy sản phẩm phù hợp{search ? ` cho «${search}»` : ""}.</p>
              {(search || hasConditions) && (
                <>
                  <p className="mx-auto mt-2 max-w-md text-ink-muted [text-wrap:pretty]">
                    {hasConditions ? "Thử bỏ bớt bộ lọc" : "Thử một từ khác"}
                    {search ? ", hoặc gõ từ khóa không dấu (ví dụ “nuoc mam”)." : "."}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {search && (
                      <button
                        type="button"
                        onClick={() => update({ q: "" })}
                        className="inline-flex min-h-11 items-center rounded-lg border-2 border-primary px-5 text-sm font-semibold text-primary transition-colors duration-200 hover:bg-primary-soft"
                      >
                        Bỏ từ khóa «{search}»
                      </button>
                    )}
                    {hasConditions && (
                      <button
                        type="button"
                        onClick={clearAll}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-primary-dark"
                      >
                        <Icon name="x" size={16} />
                        Xóa bộ lọc
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {visible.map((product, index) => (
                <CatalogProductCard
                  key={product.id}
                  product={product}
                  sold={sold.get(product.id) ?? 0}
                  rating={ratings.get(product.id)}
                  badge={badges.get(product.id)}
                  eager={index < 4}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <FilterDrawer open={drawerOpen} onClose={closeDrawer} resultCount={isReady ? visible.length : 0}>
        {filters}
      </FilterDrawer>
    </>
  );
}
