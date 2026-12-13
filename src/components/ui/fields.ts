// Kiểu chung của ô nhập trong các form (cùng chỗ với buttons.ts). Ô thường: fieldStyle + fieldOk, ô đang báo lỗi: fieldStyle + fieldBad.
// Form nào cần cỡ khác (form Admin, bộ lọc sản phẩm) tự đặt fieldStyle riêng nhưng vẫn dùng fieldOk / fieldBad.
export const fieldStyle =
  "h-12 w-full rounded-lg border bg-white px-4 text-ink transition-colors duration-200 placeholder:text-[#686D69] focus:outline-none focus:ring-[3px]";
export const fieldOk = "border-line focus:border-primary focus:ring-primary-soft";
export const fieldBad = "border-sale focus:border-sale focus:ring-sale/20";
