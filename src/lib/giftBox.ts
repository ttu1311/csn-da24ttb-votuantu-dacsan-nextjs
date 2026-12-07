// "Hộp quà ba miền": hỏi dịp và ngân sách, rồi ghép sẵn MỖI MIỀN MỘT MÓN hợp nhất, chỉ trong các món khớp đủ lựa chọn.
// Hàm thuần (không React, không localStorage) để dễ kiểm tra. Dữ liệu lấy từ sản phẩm thật:
// dịp tặng (Product.occasions), giá (Product.price), miền (Product.region), còn hàng (Product.stock).
import { occasions } from "@/data/occasions";
import { regionKeys } from "@/lib/regions";
import type { Product, Region } from "@/types";

export const ANY = "bat-ky"; // "chưa nghĩ ra / không giới hạn" ở cả 2 câu hỏi

export type BudgetId = "duoi-100" | "100-200" | "tren-200" | typeof ANY;

// Ngân sách tính cho MỖI món (giá một sản phẩm), đơn vị VND
export const budgets: { id: BudgetId; label: string; hint: string }[] = [
  { id: "duoi-100", label: "Dưới 100.000₫", hint: "Quà nhỏ, ăn vặt" },
  { id: "100-200", label: "100.000 – 200.000₫", hint: "Vừa túi tiền, hợp biếu" },
  { id: "tren-200", label: "Trên 200.000₫", hint: "Quà trang trọng" },
  { id: ANY, label: "Không giới hạn", hint: "Chọn món hợp nhất" },
];

export type BoxCriteria = {
  occasion: string; // id trong src/data/occasions.ts, hoặc ANY
  budget: BudgetId;
};

export function inBudget(price: number, budget: BudgetId) {
  if (budget === "duoi-100") return price < 100_000;
  if (budget === "100-200") return price >= 100_000 && price <= 200_000;
  if (budget === "tren-200") return price > 200_000;
  return true;
}

// Đọc ?dip= và ?ngan-sach= từ đường dẫn; giá trị lạ thì coi là "bất kỳ"
export function parseCriteria(dip: string | undefined, budget: string | undefined): BoxCriteria {
  const occasion = occasions.some((item) => item.id === dip) ? (dip as string) : ANY;
  const validBudget = budgets.some((item) => item.id === budget) ? (budget as BudgetId) : ANY;
  return { occasion, budget: validBudget };
}

// Số tiêu chí khách chọn cụ thể (0–2)
export function activeCriteria(criteria: BoxCriteria) {
  return Number(criteria.occasion !== ANY) + Number(criteria.budget !== ANY);
}

// Một món khớp tiêu chí nào. `exact` = khớp ĐỦ mọi tiêu chí khách đã chọn (không chọn gì thì luôn là true).
export function matchCriteria(product: Product, criteria: BoxCriteria) {
  const occasionActive = criteria.occasion !== ANY;
  const budgetActive = criteria.budget !== ANY;
  const occasion = occasionActive && (product.occasions ?? []).includes(criteria.occasion);
  const budget = budgetActive && inBudget(product.price, criteria.budget);
  return {
    occasion,
    budget,
    exact: (!occasionActive || occasion) && (!budgetActive || budget),
  };
}

// Các món CÒN HÀNG của một miền mà khách được gợi ý: khớp ĐỦ mọi tiêu chí đã chọn (matchCriteria(...).exact).
// Chưa chọn tiêu chí nào thì là mọi món còn hàng của miền. Xếp theo tên để danh sách ổn định.
export function eligibleProducts(products: Product[], region: Region, criteria: BoxCriteria) {
  return products
    .filter((product) => product.region === region && product.stock > 0 && matchCriteria(product, criteria).exact)
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

// Mỗi miền một món hợp nhất, CHỈ trong các món khớp đủ tiêu chí (eligibleProducts). Xếp hạng: món bán chạy
// (mua × 5 + lượt xem), rồi theo tên. Miền không có món nào khớp đủ thì ô để TRỐNG (null), không lấy món ngoài khung;
// giao diện giải thích bằng emptySlotMessage.
export function suggestBox(
  products: Product[],
  criteria: BoxCriteria,
  sold: Map<string, number>,
  views: Record<string, number>
): Record<Region, Product | null> {
  const score = (product: Product) => (sold.get(product.id) ?? 0) * 5 + (views[product.id] ?? 0);
  const slots = {} as Record<Region, Product | null>;
  for (const region of regionKeys) {
    // eligibleProducts đã xếp theo tên, sort ổn định nên bằng điểm thì giữ thứ tự tên
    const ranked = eligibleProducts(products, region, criteria).sort((a, b) => score(b) - score(a));
    slots[region] = ranked[0] ?? null;
  }
  return slots;
}

// Bốc ngẫu nhiên một món trong `candidates`. Có từ 2 món trở lên thì tránh bốc lại đúng món `currentId` đang nằm trong ô.
// Không có món nào thì trả về null. `random` cho phép truyền hàm khác khi cần kiểm tra.
export function randomPick(candidates: Product[], currentId: string | null, random: () => number = Math.random) {
  const pool = candidates.length > 1 ? candidates.filter((product) => product.id !== currentId) : candidates;
  return pool[Math.floor(random() * pool.length)] ?? null;
}

// Ba món để trưng trong hình hộp quà ở trang chủ: mỗi miền một món còn hàng, chọn theo số ngẫu nhiên đã cho
// (mỗi miền một số trong [0, 1)). Miền không còn món nào thì ô đó trống.
export function showcaseBox(products: Product[], seeds: number[]) {
  return regionKeys.map((region, index) => ({
    region,
    product: randomPick(eligibleProducts(products, region, { occasion: ANY, budget: ANY }), null, () => seeds[index]),
  }));
}

const budgetPhrases: Record<Exclude<BudgetId, typeof ANY>, string> = {
  "duoi-100": "dưới 100.000₫",
  "100-200": "từ 100.000₫ đến 200.000₫",
  "tren-200": "trên 200.000₫",
};

// "dưới 100.000₫ hợp dịp “Quà Tết”" và gợi ý đổi tiêu chí nào ("ngân sách hoặc dịp tặng"), dùng cho các câu giải thích
function describeCriteria(criteria: BoxCriteria) {
  const budget = criteria.budget === ANY ? null : budgetPhrases[criteria.budget];
  const occasion = criteria.occasion === ANY ? null : occasions.find((item) => item.id === criteria.occasion)?.label;
  return {
    what: [budget, occasion && `hợp dịp “${occasion}”`].filter(Boolean).join(" "),
    change: budget && occasion ? "ngân sách hoặc dịp tặng" : budget ? "ngân sách" : "dịp tặng",
  };
}

// Câu giải thích khi một miền không có món nào khớp đủ tiêu chí, ví dụ:
// "Miền Trung chưa có món dưới 100.000₫ hợp dịp “Quà Tết”. Thử đổi ngân sách hoặc dịp tặng."
export function emptySlotMessage(regionLabel: string, criteria: BoxCriteria) {
  const { what, change } = describeCriteria(criteria);
  return `${regionLabel} chưa có món ${what}. Thử đổi ${change}.`;
}

// Có ít nhất một miền có món còn hàng khớp đủ tiêu chí không. Dùng để khóa trước các nút dịp / ngân sách
// dẫn tới hộp trống cả ba miền.
export function hasAnyMatch(products: Product[], criteria: BoxCriteria) {
  return regionKeys.some((region) => eligibleProducts(products, region, criteria).length > 0);
}

// Nút dịp / ngân sách nào, nếu chọn (đổi `patch` vào tiêu chí hiện tại), sẽ cho hộp trống cả ba miền thì khóa trước.
// Trả về câu giải thích (dùng làm title) hoặc null nếu chọn được. "Bất kỳ" không bao giờ bị khóa.
// Dùng chung cho /hop-qua và khối "Ghép hộp quà ba miền" ở trang chủ.
export function unavailableReason(products: Product[], criteria: BoxCriteria, patch: Partial<BoxCriteria>) {
  const next = { ...criteria, ...patch };
  if (Object.values(patch).every((value) => value === ANY) || hasAnyMatch(products, next)) return null;
  return noMatchAnywhereMessage(next);
}

// Khi cả ba miền đều không có món khớp: "Chưa có món trên 200.000₫ hợp dịp “Ăn vặt, nhâm nhi” ở cả ba miền"
// (không dấu chấm, dùng làm title của nút bị khóa); `withHint` thêm câu gợi ý đổi tiêu chí.
export function noMatchAnywhereMessage(criteria: BoxCriteria, withHint = false) {
  const { what, change } = describeCriteria(criteria);
  const sentence = `Chưa có món ${what} ở cả ba miền`;
  return withHint ? `${sentence}. Thử đổi ${change}.` : sentence;
}

// Khách tự chọn món ngoài khung (vẫn được phép): ghi rõ món đó lệch tiêu chí nào. Khớp đủ thì trả về null.
export function offCriteriaNote(product: Product, criteria: BoxCriteria) {
  const match = matchCriteria(product, criteria);
  const notes = [
    criteria.budget !== ANY && !match.budget ? "Ngoài ngân sách" : null,
    criteria.occasion !== ANY && !match.occasion ? "Không thuộc dịp này" : null,
  ].filter(Boolean);
  return notes.length > 0 ? notes.join(" · ") : null;
}
