// Sinh lại dữ liệu Xã / Phường / Đặc khu của 34 tỉnh, thành: `node scripts/build-wards.mjs`
// Ghi vào src/data/wards/ (mỗi tỉnh một file JSON + LICENSE + NOTICE). Cần mạng; kết quả không đổi giữa các lần chạy.
//
// Nguồn chính (MIT): ThangLeQuoc/vietnamese-provinces-database, bản v5.2.0 (NQ 388/NQ-UBTVQH16), ghim theo mã commit.
// Nguồn đối chiếu độc lập (MIT): tranngocminhhieu/vietnamadminunits, dựng từ danhmuchanhchinh.gso.gov.vn (dữ liệu tháng 7/2025).
// Script KHÔNG tự sửa tên đơn vị nào ngoài hai việc cố định, và dừng nếu kết quả không khớp nguồn đối chiếu:
//   1. đổi kiểu đặt dấu cũ sang kiểu hiện đại ở âm tiết cuối ("Hoà" -> "Hòa", "Thuỷ" -> "Thủy"), cùng kiểu với tên 34 tỉnh trong dự án;
//   2. viết hoa chữ "xã" đầu tên ("xã Bắc Sơn" -> "Xã Bắc Sơn", lỗi gõ ở nguồn chính).
import { mkdir, readFile, writeFile } from "node:fs/promises";

const MAIN_REPO = "ThangLeQuoc/vietnamese-provinces-database";
const MAIN_SHA = "62b1abdfe39625289c37a58ef6678e9db3d37f84"; // tag v5.2.0
const REF_REPO = "tranngocminhhieu/vietnamadminunits";
const REF_SHA = "7fac8c45805aad9916b17237c54baf4502303b93";
const raw = (repo, sha, path) => `https://raw.githubusercontent.com/${repo}/${sha}/${path}`;

const EXPECTED_TOTAL = 3321; // 34 tỉnh, thành sau sáp nhập 01/7/2025
const EXPECTED_TONE_FIXES = 190; // số tên đổi kiểu dấu; mọi tên đó phải trùng nguồn đối chiếu
const EXPECTED_2026_CONVERSIONS = 22; // xã lên phường năm 2026: 12 ở Bắc Ninh (388/NQ-UBTVQH16) và 10 ở Đồng Nai; nguồn đối chiếu chưa có

const outDir = new URL("../src/data/wards/", import.meta.url);

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Không tải được ${url}: ${response.status}`);
  return response.text();
}

function fail(message) {
  throw new Error(`build-wards: ${message}`);
}

// Bỏ dấu để so khớp; giống simplifyText trong src/lib/text.ts
function simplify(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

// Kiểu đặt dấu hiện đại cho vần cuối của từ: oà->òa, oá->óa, oả->ỏa, oã->õa, oạ->ọa (tương tự oe, uy).
// Chỉ đổi khi vần kết thúc từ ("Hoà"), không đổi "Hoàn", và không đổi "qu" + ý ("Quý": u thuộc phụ âm đầu).
const MODERN = {
  "oà": "òa", "oá": "óa", "oả": "ỏa", "oã": "õa", "oạ": "ọa",
  "oè": "òe", "oé": "óe", "oẻ": "ỏe", "oẽ": "õe", "oẹ": "ọe",
  "uỳ": "ùy", "uý": "úy", "uỷ": "ủy", "uỹ": "ũy", "uỵ": "ụy",
};
function modernTone(text) {
  return text.normalize("NFC").replace(/(?<!q)(oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ|uỳ|uý|uỷ|uỹ|uỵ)(?!\p{L})/giu, (match) => {
    const fixed = MODERN[match.toLowerCase()];
    return match[0] === match[0].toUpperCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed;
  });
}

const stripProvincePrefix = (name) => name.replace(/^(Thành phố|Tỉnh)\s+/, "");
const baseName = (ward) => ward.replace(/^(Phường|Xã|Đặc khu)\s+/, "");
const slugify = (text) => simplify(text).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Bộ đọc CSV nhỏ (có ngoặc kép) cho nguồn đối chiếu
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// Tên 34 tỉnh của dự án, đọc thẳng từ src/data/provinces.ts để hai nơi không lệch nhau
const provincesTs = await readFile(new URL("../src/data/provinces.ts", import.meta.url), "utf8");
const projectProvinces = [...provincesTs.matchAll(/^\s*\{ name: "([^"]+)" \},?$/gm)].map((m) => m[1]);
if (projectProvinces.length !== 34) fail(`provinces.ts có ${projectProvinces.length} tỉnh, cần 34`);

const [mainText, licenseText, refText] = await Promise.all([
  download(raw(MAIN_REPO, MAIN_SHA, "json/vn_only_simplified_json_generated_data_vn_units.json")),
  download(raw(MAIN_REPO, MAIN_SHA, "LICENSE")),
  download(raw(REF_REPO, REF_SHA, "data/processed/2025_34-province-3221-ward_with_location.csv")),
]);
const mainData = JSON.parse(mainText);
const refRows = parseCsv(refText);
const refHeader = refRows[0];
const refByCode = new Map();
for (const row of refRows.slice(1)) {
  if (row.length < refHeader.length) continue;
  const record = Object.fromEntries(refHeader.map((h, i) => [h, row[i]]));
  refByCode.set(Number(record.wardCode), record.ward.normalize("NFC"));
}

if (mainData.length !== 34) fail(`nguồn chính có ${mainData.length} tỉnh, cần 34`);
const byProvince = new Map();
let total = 0;
let toneFixes = 0;
const conversions = [];
const seenCodes = new Set();

for (const province of mainData) {
  const name = modernTone(stripProvincePrefix(province.FullName));
  if (!projectProvinces.includes(name)) fail(`tỉnh "${province.FullName}" không có trong src/data/provinces.ts`);
  const wards = [];
  for (const w of province.Wards) {
    const code = Number(w.Code);
    if (seenCodes.has(code)) fail(`trùng mã ${w.Code}`);
    seenCodes.add(code);
    let ward = w.FullName.normalize("NFC").replace(/^xã /, "Xã ");
    const fixed = modernTone(ward);
    if (fixed !== ward) toneFixes++;
    ward = fixed;
    if (!/^(Phường|Xã|Đặc khu) /.test(ward)) fail(`tên lạ: "${ward}"`);

    const ref = refByCode.get(code);
    if (ref === undefined) fail(`mã ${w.Code} (${ward}) không có ở nguồn đối chiếu`);
    if (baseName(ward) !== baseName(ref)) fail(`tên khác nguồn đối chiếu: "${ward}" và "${ref}" (mã ${w.Code})`);
    if (ward !== ref) {
      if (ward.startsWith("Phường ") && ref.startsWith("Xã ")) conversions.push(`${ward} (${name})`);
      else fail(`loại đơn vị khác nguồn đối chiếu: "${ward}" và "${ref}"`);
    }
    wards.push(ward);
  }
  if (new Set(wards).size !== wards.length) fail(`${name} có tên trùng nhau`);
  wards.sort((a, b) => baseName(a).localeCompare(baseName(b), "vi") || a.localeCompare(b, "vi"));
  if (byProvince.has(name)) fail(`tỉnh ${name} xuất hiện hai lần`);
  byProvince.set(name, wards);
  total += wards.length;
}

if (byProvince.size !== 34) fail("không đủ 34 tỉnh");
if (total !== EXPECTED_TOTAL) fail(`tổng ${total}, cần ${EXPECTED_TOTAL}`);
if (refByCode.size !== EXPECTED_TOTAL || seenCodes.size !== EXPECTED_TOTAL) fail("số mã không khớp nguồn đối chiếu");
if (toneFixes !== EXPECTED_TONE_FIXES) fail(`đổi kiểu dấu ${toneFixes} tên, cần ${EXPECTED_TONE_FIXES}`);
if (conversions.length !== EXPECTED_2026_CONVERSIONS) fail(`${conversions.length} xã lên phường, cần ${EXPECTED_2026_CONVERSIONS}`);

await mkdir(outDir, { recursive: true });
for (const province of projectProvinces) {
  await writeFile(new URL(`${slugify(province)}.json`, outDir), JSON.stringify(byProvince.get(province)) + "\n");
}
await writeFile(new URL("LICENSE", outDir), licenseText);
await writeFile(
  new URL("NOTICE", outDir),
  `Dữ liệu Xã / Phường / Đặc khu của 34 tỉnh, thành (${total} đơn vị) trong thư mục này được sinh bởi scripts/build-wards.mjs.

Nguồn: https://github.com/${MAIN_REPO}
Bản v5.2.0 (commit ${MAIN_SHA}), giấy phép MIT, xem file LICENSE bên cạnh.
Tác giả bộ dữ liệu không thuộc Tổng cục Thống kê hay cơ quan nhà nước; dữ liệu của họ dựng từ API đơn vị hành chính của Tổng cục Thống kê.

Đối chiếu: https://github.com/${REF_REPO} (MIT, commit ${REF_SHA}), dựng từ danhmuchanhchinh.gso.gov.vn.

Thay đổi so với nguồn: chỉ giữ tên đầy đủ của đơn vị (ví dụ "Phường Bến Thành"), xếp theo tên; đổi kiểu đặt dấu cũ sang kiểu hiện đại
(${EXPECTED_TONE_FIXES} tên, như "Hoà" -> "Hòa"); viết hoa chữ "xã" ở "Xã Bắc Sơn". Không thêm, bớt hay đổi tên đơn vị nào khác.
${EXPECTED_2026_CONVERSIONS} đơn vị là phường theo nguồn chính (đã lên phường năm 2026) nhưng vẫn là xã ở nguồn đối chiếu.
`,
);

console.log(`Đã ghi ${byProvince.size} file, ${total} đơn vị; đổi kiểu dấu ${toneFixes} tên; ${conversions.length} xã lên phường:`);
console.log(conversions.join("\n"));
