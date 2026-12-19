// Các hàm hỗ trợ cho sản phẩm: những gì các trang hiển thị, và quy tắc của form sản phẩm Admin.
import type { Product, Region } from "@/types";
import { isRegion, regionKeys, regions } from "@/lib/regions";
import { slugify } from "@/lib/text";
import { dayKey, dayNumber } from "@/lib/vnDate";
import { findOccasion, occasions as allOccasions } from "@/data/occasions";
import { normalizeProvince, provincesByRegion } from "@/data/provinces";
import { isKnownProvince } from "@/lib/address";
import { findBrand } from "@/lib/brands";
import { INITIAL_STOCK, LOW_STOCK } from "@/lib/cart";
import type { RatingSummary } from "@/lib/reviews";

// 185000 với giá cũ 220000 -> 16 (%)
export function discountPercent(product: Product) {
  return product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
}

// Số tiền tiết kiệm được khi mua giá hiện tại thay vì giá cũ: 185000 với giá cũ 220000 -> 35000 (không giảm giá thì 0)
export function savingAmount(product: Product) {
  return product.oldPrice && product.oldPrice > product.price ? product.oldPrice - product.price : 0;
}

// Mô tả được lưu thành một đoạn văn bản, giữa các đoạn có một dòng trống
export function descriptionParagraphs(product: Product) {
  return product.description
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

// Tỉnh là phần cuối của xuất xứ: "Năm Căn, Cà Mau" -> "Cà Mau". Xuất xứ chỉ có một phần thì lấy cả chuỗi.
export function provinceOf(origin: string) {
  const parts = origin.split(",").map((part) => part.trim()).filter(Boolean);
  return parts[parts.length - 1] ?? origin.trim();
}

// Tỉnh/thành (tên sau sáp nhập) của một sản phẩm. Xuất xứ còn ghi tên tỉnh cũ ("Bến Tre") vẫn ra tỉnh mới ("Vĩnh Long").
// Dùng chung cho bộ lọc tỉnh và số liệu theo tỉnh, để mọi nơi gom sản phẩm giống nhau.
export function productProvince(product: Pick<Product, "origin">) {
  return normalizeProvince(provinceOf(product.origin));
}

// Miền của một tỉnh, theo provincesByRegion (src/data/provinces.ts). Tên tỉnh trước sáp nhập vẫn ra đúng miền ("Bến Tre" -> Vĩnh Long -> Nam).
// null = tỉnh không nằm trong 34 tỉnh (xuất xứ nhập tự do, gõ sai…).
export function regionOfProvince(province: string): Region | null {
  const name = normalizeProvince(province);
  return regionKeys.find((region) => provincesByRegion[region].includes(name)) ?? null;
}

// Miền của một sản phẩm THEO TỈNH xuất xứ (không dùng trường `region` của sản phẩm); null = tỉnh không thuộc miền nào
export function regionOfProduct(product: Pick<Product, "origin">): Region | null {
  return regionOfProvince(productProvince(product));
}

// Bộ lọc miền / tỉnh của danh sách sản phẩm Admin. region = null: không lọc miền (mọi sản phẩm, kể cả sản phẩm có tỉnh không thuộc miền nào).
// province chỉ có nghĩa khi đã chọn miền và tỉnh đó thuộc miền ấy; tỉnh sai miền thì bỏ qua.
export function filterProductsByRegion<T extends Pick<Product, "origin">>(products: T[], region: Region | null, province: string | null): T[] {
  if (region === null) return products;
  const validProvince = province !== null && provincesByRegion[region].includes(province) ? province : null;
  return products.filter(
    (product) => regionOfProduct(product) === region && (validProvince === null || productProvince(product) === validProvince)
  );
}

// Số sản phẩm của từng miền (theo tỉnh); `total` tính cả sản phẩm có tỉnh không thuộc miền nào
export function regionProductCounts(products: Pick<Product, "origin">[]) {
  const counts: Record<Region, number> = { bac: 0, trung: 0, nam: 0 };
  for (const product of products) {
    const region = regionOfProduct(product);
    if (region) counts[region] += 1;
  }
  return { total: products.length, ...counts };
}

// Các tỉnh của một miền kèm số sản phẩm của tỉnh đó, theo thứ tự trong provincesByRegion (bắc xuống nam)
export function provinceCountsOfRegion(products: Pick<Product, "origin">[], region: Region) {
  return provincesByRegion[region].map((name) => ({ name, count: products.filter((product) => productProvince(product) === name).length }));
}

// Nhóm sản phẩm theo một khóa (tỉnh, thương hiệu…): mỗi nhóm có tên và các sản phẩm của nó, tên xếp A đến Z
export function groupProducts(products: Product[], keyOf: (product: Product) => string) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const key = keyOf(product);
    groups.set(key, [...(groups.get(key) ?? []), product]);
  }
  return Array.from(groups, ([name, items]) => ({ name, items })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

// Các ô của một nhóm lọc ở trang Sản phẩm (tỉnh, thương hiệu): mọi giá trị có sản phẩm, kèm số món của giá trị đó, xếp A đến Z.
// Có tích miền (selectedRegions không rỗng) thì chỉ giữ các giá trị có ít nhất một sản phẩm thuộc các miền đó (miền lấy theo
// product.region); số món vẫn là số món của cả giá trị. Không tích miền nào thì giữ hết.
function filterOptionsFor(products: Product[], selectedRegions: Region[], keyOf: (product: Product) => string) {
  return groupProducts(products, keyOf)
    .filter(({ items }) => selectedRegions.length === 0 || items.some((item) => selectedRegions.includes(item.region)))
    .map(({ name, items }) => ({ name, count: items.length }));
}

// Các ô "Tỉnh / thành" của bộ lọc trang Sản phẩm
export function provinceOptionsFor(products: Product[], selectedRegions: Region[]) {
  return filterOptionsFor(products, selectedRegions, productProvince);
}

// Các ô "Thương hiệu" của bộ lọc trang Sản phẩm, theo Product.brand (cùng quy tắc với tỉnh ở trên)
export function brandOptionsFor(products: Product[], selectedRegions: Region[]) {
  return filterOptionsFor(products, selectedRegions, (product) => product.brand);
}

// Lọc theo thương hiệu: các thương hiệu đã chọn là HOẶC với nhau; danh sách rỗng = không lọc
export function matchesBrands(product: Pick<Product, "brand">, brands: string[]) {
  return brands.length === 0 || brands.includes(product.brand);
}

// Địa chỉ trang Sản phẩm đã lọc sẵn theo một thương hiệu (liên kết ở trang chi tiết sản phẩm)
export function brandFilterUrl(brand: string) {
  return `/san-pham?${new URLSearchParams({ brand })}`;
}

// Mới nhất lên đầu ("Mới nhất")
export function sortNewestFirst(products: Product[]) {
  return [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const BEST_SELLER_COUNT = 8;

// Thứ tự bán chạy, HOÀN TOÀN do khách mua quyết định (Admin không xếp được): số lượng đã bán nhiều nhất trước
// (tổng số lượng trong các đơn, trừ đơn đã hủy). Bằng nhau, kể cả khi chưa bán được gì: nhiều lượt xem hơn
// (đếm trên trình duyệt này), rồi món mới hơn, rồi theo tên.
function compareBySales(sold: Map<string, number>, views: Record<string, number>) {
  return (a: Product, b: Product) =>
    (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0) ||
    (views[b.id] ?? 0) - (views[a.id] ?? 0) ||
    b.createdAt.localeCompare(a.createdAt) ||
    a.name.localeCompare(b.name, "vi");
}

// Món còn hàng theo thứ tự bán chạy ở trên, tối đa 8 (trang chủ: món tiêu biểu từng miền và các kệ sản phẩm). Cửa hàng chưa bán được gì thì danh sách vẫn đầy
// (theo lượt xem rồi món mới), nhưng chưa món nào có nhãn "Bán chạy" (xem productBadges).
export function getBestSellers(products: Product[], sold: Map<string, number>, views: Record<string, number>) {
  return products
    .filter((product) => product.stock > 0)
    .sort(compareBySales(sold, views))
    .slice(0, BEST_SELLER_COUNT);
}

// ---------- Nhãn "Bán chạy" / "Mới" trên thẻ sản phẩm (trang Sản phẩm) ----------

export const BADGE_BEST_COUNT = 6; // 6 món bán chạy nhất (đã bán được) có nhãn
export const BADGE_NEW_COUNT = 6; // tối đa 6 nhãn "Mới"
export const NEW_WITHIN_DAYS = 30; // thêm trong 30 ngày gần nhất, đếm theo NGÀY giờ Việt Nam (kể cả hôm nay)

export type ProductBadge = { kind: "best"; rank: number } | { kind: "new" };

// Quản trị viên có thêm sản phẩm này trong NEW_WITHIN_DAYS ngày gần nhất không. Chỉ xét `addedAt` (chỉ trang quản trị ghi),
// KHÔNG xét `createdAt`: sản phẩm mẫu có createdAt giả để xếp thứ tự "Mới nhất", nên không được coi là mới.
function addedRecently(product: Product, today: number) {
  if (typeof product.addedAt !== "string" || Number.isNaN(Date.parse(product.addedAt))) return false;
  const age = today - dayNumber(dayKey(product.addedAt)); // 0 = thêm hôm nay
  return age >= 0 && age < NEW_WITHIN_DAYS;
}

// id -> nhãn. "Bán chạy": xếp theo số lượng đã bán, rồi lượt xem (compareBySales); 3 món đầu có hạng 1–3 ("Top n"),
// các món sau chỉ ghi "Bán chạy". "Mới": sản phẩm quản trị viên thêm trong 30 ngày gần nhất, mới nhất trước, tối đa BADGE_NEW_COUNT;
// món đã là "Bán chạy" thì giữ nhãn đó, không chiếm chỗ của nhãn "Mới".
export function productBadges(products: Product[], sold: Map<string, number>, views: Record<string, number>, now = Date.now()) {
  const badges = new Map<string, ProductBadge>();
  products
    .filter((product) => (sold.get(product.id) ?? 0) > 0)
    .sort(compareBySales(sold, views))
    .slice(0, BADGE_BEST_COUNT)
    .forEach((product, index) => badges.set(product.id, { kind: "best", rank: index + 1 }));
  const today = dayNumber(dayKey(new Date(now)));
  products
    .filter((product) => !badges.has(product.id) && addedRecently(product, today))
    .sort((a, b) => Date.parse(b.addedAt as string) - Date.parse(a.addedAt as string) || a.name.localeCompare(b.name, "vi"))
    .slice(0, BADGE_NEW_COUNT)
    .forEach((product) => badges.set(product.id, { kind: "new" }));
  return badges;
}

// ---------- "Gợi ý nhanh": các bộ sưu tập ở đầu trang Sản phẩm (?bo-suu-tap=) ----------

export type ProductBadges = ReturnType<typeof productBadges>;

// Số liệu mà các điều kiện cần ngoài chính sản phẩm: nhãn trên thẻ (productBadges) và điểm đánh giá (ratingsByProduct)
export type CollectionContext = { badges: ProductBadges; ratings: Map<string, RatingSummary> };

// Bán chạy: đúng những món đang mang nhãn "Bán chạy" / "Top n bán chạy" trên thẻ
export function isBestSellerPick(product: Product, { badges }: CollectionContext) {
  return badges.get(product.id)?.kind === "best";
}

// Hàng mới về: đúng những món đang mang nhãn "Mới" (món mới mà đã bán chạy thì mang nhãn "Bán chạy", nên nằm ở bộ sưu tập đó)
export function isNewArrival(product: Product, { badges }: CollectionContext) {
  return badges.get(product.id)?.kind === "new";
}

// Các món "Hàng mới về" theo thứ tự mới thêm nhất trước (kệ "Sản phẩm mới" ở trang chủ):
// productBadges gắn nhãn "Mới" theo đúng thứ tự đó, nên chỉ cần xếp theo thứ tự của nhãn.
export function newArrivals(products: Product[], context: CollectionContext) {
  const order = [...context.badges.keys()];
  return products.filter((product) => isNewArrival(product, context)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

export const HIGH_RATING_MIN = 4.5; // điểm trung bình từ mức này
export const HIGH_RATING_MIN_REVIEWS = 3; // và có ít nhất từng này đánh giá

export function isHighlyRated(product: Product, { ratings }: CollectionContext) {
  const rating = ratings.get(product.id);
  return rating !== undefined && rating.count >= HIGH_RATING_MIN_REVIEWS && rating.average >= HIGH_RATING_MIN;
}

// Còn ít hàng (từ 1 đến LOW_STOCK): thẻ sản phẩm hiện dòng "Chỉ còn N"
export function isLowStock(product: Product) {
  return product.stock > 0 && product.stock <= LOW_STOCK;
}

// Dịp tặng (src/data/occasions.ts, cũng là dữ liệu của Hộp quà) được coi là quà biếu: "Quà Tết" và "Biếu ông bà, bố mẹ"
export const GIFT_OCCASION_IDS = ["qua-tet", "bieu-nguoi-lon"];

export function isGiftPick(product: Product) {
  return (product.occasions ?? []).some((id) => GIFT_OCCASION_IDS.includes(id));
}

// Ăn vặt: sản phẩm được gắn dịp "Ăn vặt, nhâm nhi" (Product.occasions)
export const SNACK_OCCASION_ID = "an-vat";

export function isSnack(product: Product) {
  return (product.occasions ?? []).includes(SNACK_OCCASION_ID);
}

// "Đặc sản trứ danh": thương hiệu của sản phẩm thuộc loại "Chỉ dẫn địa lý" trong danh mục thương hiệu (src/data/brands.ts)
export function hasGeographicIndication(product: Product) {
  return findBrand(product.brand)?.kind === "Chỉ dẫn địa lý";
}

export type CollectionId = "ban-chay" | "hang-moi" | "danh-gia-cao" | "qua-bieu" | "an-vat" | "tru-danh";

// Thứ tự hiển thị. `includes` quyết định sản phẩm có thuộc bộ sưu tập không; `hint` là chú thích hiện khi rê chuột / focus vào ô.
export const productCollections: {
  id: CollectionId;
  label: string;
  hint?: string;
  includes: (product: Product, context: CollectionContext) => boolean;
}[] = [
  { id: "ban-chay", label: "Bán chạy", includes: isBestSellerPick },
  { id: "hang-moi", label: "Hàng mới về", includes: isNewArrival },
  { id: "danh-gia-cao", label: "Được đánh giá cao", includes: isHighlyRated },
  { id: "qua-bieu", label: "Quà biếu", includes: isGiftPick },
  { id: "an-vat", label: findOccasion(SNACK_OCCASION_ID)?.label ?? "Ăn vặt", includes: isSnack },
  { id: "tru-danh", label: "Đặc sản trứ danh", hint: "Sản phẩm mang chỉ dẫn địa\u00a0lý được Nhà\u00a0nước bảo\u00a0hộ", includes: hasGeographicIndication },
];

// Tên cũ trên địa chỉ trang, vẫn đọc được để link đã lưu hay chia sẻ không hỏng
const legacyCollectionIds = new Map<string, CollectionId>([["chi-dan-dia-ly", "tru-danh"]]);

// ?bo-suu-tap= -> id bộ sưu tập; giá trị lạ thì null
export function parseCollectionParam(value: string | null | undefined): CollectionId | null {
  return legacyCollectionIds.get(value ?? "") ?? productCollections.find((collection) => collection.id === value)?.id ?? null;
}

// Các bộ sưu tập CÓ sản phẩm, kèm số sản phẩm (tính trên cả cửa hàng, như số đếm ở bộ lọc bên trái). Bộ nào rỗng thì không có mặt.
export function collectionOptions(products: Product[], context: CollectionContext) {
  return productCollections
    .map(({ id, label, hint, includes }) => ({ id, label, hint, count: products.filter((product) => includes(product, context)).length }))
    .filter((option) => option.count > 0);
}

// Các món của một bộ sưu tập để bày ở trang chủ: đúng điều kiện của "Gợi ý nhanh", chỉ món còn hàng,
// theo thứ tự bán chạy (compareBySales), tối đa `limit` món. Món có id trong `seen` (đã bày ở khối phía trên) xếp sau,
// chỉ dùng khi không đủ món khác.
export function collectionShelf(
  products: Product[],
  id: CollectionId,
  context: CollectionContext,
  sold: Map<string, number>,
  views: Record<string, number>,
  limit: number,
  seen: Set<string> = new Set()
) {
  const members = products.filter((product) => product.stock > 0 && matchesCollection(product, id, context));
  const ranked = [false, true].flatMap((shown) =>
    members.filter((product) => seen.has(product.id) === shown).sort(compareBySales(sold, views))
  );
  return ranked.slice(0, limit);
}

// null = không chọn bộ sưu tập nào, giữ mọi sản phẩm
export function matchesCollection(product: Product, id: CollectionId | null, context: CollectionContext) {
  const collection = productCollections.find((item) => item.id === id);
  return collection ? collection.includes(product, context) : true;
}

// Số sản phẩm của từng miền, theo trường `region` của sản phẩm (như bộ lọc miền ở trang Sản phẩm)
export function countByRegionField(products: Product[]) {
  const counts: Record<Region, number> = { bac: 0, trung: 0, nam: 0 };
  for (const product of products) counts[product.region] += 1;
  return counts;
}

// Tối đa `count` sản phẩm khác: cùng vùng trước, rồi đến các vùng khác
export function getRelatedProducts(products: Product[], current: Product, count = 4) {
  const others = sortNewestFirst(products.filter((item) => item.id !== current.id));
  const sameRegion = others.filter((item) => item.region === current.region);
  const otherRegions = others.filter((item) => item.region !== current.region);
  return [...sameRegion, ...otherRegions].slice(0, count);
}

// Id của sản phẩm mới được tạo từ tên: "Bánh tráng trộn" -> "banh-trang-tron".
// Nếu id đó đã được dùng, thêm một số: "banh-trang-tron-2".
export function createProductId(name: string, existingIds: string[]) {
  const base = slugify(name) || "san-pham";
  let id = base;
  for (let n = 2; existingIds.includes(id); n++) id = `${base}-${n}`;
  return id;
}

// ---------- Form sản phẩm Admin ----------

// Sản phẩm sau khi Admin sửa. Id, ngày tạo và ngày thêm không bao giờ đổi, nên các liên kết, giỏ hàng và đơn hàng cũ vẫn hoạt động
// (sửa không làm món thành "Mới"). keepStock: Admin không sửa ô tồn kho thì giữ số HIỆN TẠI, không ghi lại số lúc mở form
// (trong lúc đó đơn hàng ở tab khác có thể đã trừ kho).
export function editedProduct(current: Product, input: ProductInput, keepStock: boolean): Product {
  const { id, createdAt, addedAt, stock } = current;
  return { ...input, id, createdAt, addedAt, ...(keepStock ? { stock } : {}) };
}

// Form giữ mọi giá trị dạng chữ (đó là những gì <input> trả về)
export type ProductFormValues = {
  name: string;
  shortDescription: string;
  description: string;
  price: string;
  oldPrice: string;
  image: string;
  region: string;
  brand: string;
  origin: string;
  pack: string;
  stock: string; // số lượng trong kho
  occasions: string[]; // id các dịp tặng đã tích
  enjoy: string; // câu chuyện sản phẩm: Cách thưởng thức
  storage: string; // Bảo quản
  season: string; // Mùa ngon nhất
};

export const MAX_STORY_LENGTH = 400;

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

// Mọi thứ Admin có thể sửa (id và ngày tạo được đặt tự động)
export type ProductInput = Omit<Product, "id" | "createdAt" | "addedAt">; // hai ngày do StoreContext ghi, form không đụng tới

export const emptyProductForm: ProductFormValues = {
  name: "",
  shortDescription: "",
  description: "",
  price: "",
  oldPrice: "",
  image: "",
  region: "",
  brand: "",
  origin: "",
  pack: "",
  stock: String(INITIAL_STOCK),
  occasions: [],
  enjoy: "",
  storage: "",
  season: "",
};

export function productToFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    shortDescription: product.shortDescription,
    description: product.description,
    price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : "",
    image: product.image,
    region: product.region,
    brand: product.brand,
    // Xuất xứ là một tỉnh/thành sau sáp nhập; tên cũ ("Bến Tre") được đổi sẵn sang tên mới ("Vĩnh Long")
    origin: productProvince(product),
    pack: product.pack,
    stock: String(product.stock),
    occasions: product.occasions ?? [],
    enjoy: product.story?.enjoy ?? "",
    storage: product.story?.storage ?? "",
    season: product.story?.season ?? "",
  };
}

const MAX_PRICE = 100_000_000; // 100 triệu đồng
const MAX_STOCK = 99_999;

// Một ảnh trong thư mục public, ví dụ /images/p-o-mai.jpg
export const IMAGE_PATH_PATTERN = /^\/[A-Za-z0-9_\-./]+\.(jpe?g|png|webp|avif|gif)$/i;

// "185000" -> 185000. Trả về null nếu không phải số nguyên từ 1 đến `max`.
function toPositiveInt(value: string, max: number) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= max ? number : null;
}

// Kiểm tra form. Trả về các lỗi, và dữ liệu sản phẩm khi không có lỗi.
export function validateProductForm(values: ProductFormValues): { errors: ProductFormErrors; input?: ProductInput } {
  const errors: ProductFormErrors = {};
  const text = (field: keyof Omit<ProductFormValues, "occasions">) => values[field].trim();

  if (!text("name")) errors.name = "Vui lòng nhập tên sản phẩm";
  else if (text("name").length > 100) errors.name = "Tên sản phẩm tối đa 100 ký tự";

  const price = toPositiveInt(text("price"), MAX_PRICE);
  if (price === null) errors.price = "Giá phải là số nguyên từ 1 đến 100.000.000 (đơn vị: đồng)";

  let oldPrice: number | undefined;
  if (text("oldPrice")) {
    const parsed = toPositiveInt(text("oldPrice"), MAX_PRICE);
    if (parsed === null) errors.oldPrice = "Giá cũ phải là số nguyên lớn hơn 0, hoặc để trống";
    else if (price !== null && parsed <= price) errors.oldPrice = "Giá cũ phải lớn hơn giá hiện tại";
    else oldPrice = parsed;
  }

  if (!IMAGE_PATH_PATTERN.test(text("image"))) {
    errors.image = "Nhập đường dẫn ảnh trong thư mục public, ví dụ /images/p-o-mai.jpg";
  }

  const region = text("region");
  if (!isRegion(region)) errors.region = "Vui lòng chọn vùng miền";

  if (!text("brand")) errors.brand = "Vui lòng chọn thương hiệu";
  if (!text("origin")) errors.origin = "Vui lòng chọn tỉnh / thành phố";
  else if (!isKnownProvince(text("origin"))) errors.origin = "Vui lòng chọn tỉnh / thành phố trong danh sách (sau sáp nhập)";
  else if (isRegion(region)) {
    // Miền phải đúng với tỉnh: trang Sản phẩm đọc `region`, còn bộ lọc Admin và lưới tỉnh tính theo tỉnh
    const provinceRegion = regionOfProvince(text("origin"));
    if (provinceRegion && provinceRegion !== region) {
      errors.origin = `${text("origin")} thuộc ${regions[provinceRegion].label}. Hãy chọn lại vùng miền hoặc tỉnh.`;
    }
  }
  if (!text("pack")) errors.pack = "Vui lòng nhập quy cách";
  if (!text("shortDescription")) errors.shortDescription = "Vui lòng nhập mô tả ngắn";
  if (!text("description")) errors.description = "Vui lòng nhập mô tả chi tiết";

  for (const field of ["enjoy", "storage", "season"] as const) {
    if (text(field).length > MAX_STORY_LENGTH) errors[field] = `Tối đa ${MAX_STORY_LENGTH} ký tự`;
  }

  // Tồn kho: số nguyên từ 0 (hết hàng) đến 99.999
  const stock = Number(text("stock"));
  const stockOk = text("stock") !== "" && Number.isInteger(stock) && stock >= 0 && stock <= MAX_STOCK;
  if (!stockOk) errors.stock = `Tồn kho phải là số nguyên từ 0 đến ${MAX_STOCK.toLocaleString("vi-VN")}`;

  if (Object.keys(errors).length > 0 || price === null || !isRegion(region)) return { errors };

  return {
    errors,
    input: {
      name: text("name"),
      shortDescription: text("shortDescription"),
      // Trình duyệt có thể gửi xuống dòng là "\r\n". Các đoạn văn được tách bằng dòng trống.
      description: values.description.replace(/\r\n/g, "\n").trim(),
      price,
      oldPrice,
      image: text("image"),
      region,
      brand: text("brand"),
      origin: text("origin"),
      pack: text("pack"),
      stock,
      // Luôn ghi cả hai trường (có thể rỗng), để dữ liệu mẫu không điền lại thứ Admin đã xóa (xem applySeedUpdates)
      occasions: allOccasions.map((occasion) => occasion.id).filter((id) => values.occasions.includes(id)),
      story: {
        enjoy: text("enjoy"),
        storage: text("storage"),
        ...(text("season") ? { season: text("season") } : {}),
      },
    },
  };
}
