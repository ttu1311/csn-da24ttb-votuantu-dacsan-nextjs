// Danh sách Xã / Phường / Đặc khu của từng tỉnh (src/data/wards/*.json, sinh bởi scripts/build-wards.mjs).
// Mỗi tỉnh một file, chỉ tải khi khách chọn tỉnh đó: không nằm trong gói tải trang đầu.
import { isKnownProvince } from "@/lib/address";
import { simplifyText, slugify } from "@/lib/text";

const cache = new Map<string, Promise<string[]>>();

// Tên đầy đủ ("Phường Bến Thành") của mọi đơn vị trong tỉnh, xếp theo tên. Tỉnh không có trong 34 tỉnh: danh sách rỗng.
export function loadWards(province: string): Promise<string[]> {
  if (!isKnownProvince(province)) return Promise.resolve([]);
  let wards = cache.get(province);
  if (!wards) {
    wards = import(`@/data/wards/${slugify(province)}.json`).then((module) => module.default as string[]);
    cache.set(province, wards);
    wards.catch(() => cache.delete(province)); // tải lỗi thì lần sau thử lại, không nhớ lỗi
  }
  return wards;
}

// "Phường Bến Thành" -> "phuong ben thanh"
const wardKey = (name: string) => simplifyText(name).replace(/[^a-z0-9]+/g, " ").trim();
const withoutType = (key: string) => key.replace(/^(phuong|xa|dac khu) /, "");

// Lọc theo chữ khách gõ, không phân biệt dấu và hoa/thường ("ben thanh" ra "Phường Bến Thành"). Mọi từ gõ vào đều phải có mặt.
// Xếp trước: tên (bỏ chữ Phường/Xã/Đặc khu) bắt đầu bằng chữ gõ, rồi tới từ nào đó bắt đầu bằng nó, rồi các kết quả còn lại.
export function searchWards(wards: string[], query: string): string[] {
  const words = wardKey(query).split(" ").filter(Boolean);
  if (words.length === 0) return wards;
  const phrase = words.join(" ");
  const ranked: { ward: string; rank: number }[] = [];
  for (const ward of wards) {
    const key = wardKey(ward);
    if (!words.every((word) => key.includes(word))) continue;
    const base = withoutType(key);
    ranked.push({ ward, rank: base.startsWith(phrase) ? 0 : ` ${base}`.includes(` ${phrase}`) ? 1 : 2 });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map((item) => item.ward);
}

// Tìm đơn vị trong danh sách khớp với tên khách đã gõ tay ngày trước: bỏ qua dấu, hoa/thường, "Hòa" = "Hoà".
// Khớp cả tên đầy đủ; nếu không thì khớp phần tên khi chỉ có đúng một đơn vị mang tên đó ("Bến Thành" ra "Phường Bến Thành";
// "Xã Hiệp Hòa" ra "Phường Hiệp Hòa" sau khi lên phường). Không khớp thì trả về null.
export function findWard(wards: string[], typed: string): string | null {
  const key = wardKey(typed);
  if (!key) return null;
  const exact = wards.find((ward) => wardKey(ward) === key);
  if (exact) return exact;
  const base = withoutType(key);
  const sameName = wards.filter((ward) => withoutType(wardKey(ward)) === base);
  return sameName.length === 1 ? sameName[0] : null;
}
