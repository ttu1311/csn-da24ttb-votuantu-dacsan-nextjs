"use client";

import { useId, useState, type ReactNode } from "react";
import FilterOptionList, { filterFieldStyle } from "@/components/products/FilterOptionList";
import { regionTheme } from "@/components/products/regionTheme";
import Icon from "@/components/ui/Icon";
import { parsePriceParam, priceParamFromInputs, priceQuickOptions } from "@/lib/priceFilter";
import { regionKeys, regions as allRegions } from "@/lib/regions";
import type { Region } from "@/types";

// Một nhóm bộ lọc có tiêu đề bấm để thu gọn / mở ra. count: số điều kiện đang chọn trong nhóm (hiện thành chấm số ở tiêu đề).
function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="border-b border-line py-4 first:pt-0 last:border-b-0 last:pb-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg text-left text-base font-semibold text-ink"
        >
          <span className="flex items-center gap-2">
            {title}
            {count > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs font-bold tabular-nums text-white">
                {count}
                <span className="sr-only"> đang chọn</span>
              </span>
            )}
          </span>
          <Icon name="chevron-down" size={18} className={`text-ink-muted transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} hidden={!open} className="mt-2">
        {children}
      </div>
    </section>
  );
}

// Hai ô "từ" và "đến". Đổi giá ở nơi khác (chip, mức gợi ý) thì component này được tạo lại (key) nên ô luôn khớp bộ lọc.
function PriceInputs({ price, onApply }: { price: string; onApply: (price: string) => void }) {
  const range = parsePriceParam(price);
  const isCustom = range !== null && !priceQuickOptions.some((option) => option.value === price) && /:/.test(price);
  const [min, setMin] = useState(isCustom && range?.min != null ? String(range.min) : "");
  const [max, setMax] = useState(isCustom && range?.max != null ? String(range.max) : "");
  const idMin = useId();
  const idMax = useId();

  function apply() {
    onApply(priceParamFromInputs(min, max));
  }

  return (
    <form
      className="mt-3"
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
    >
      <p className="mb-2 text-sm text-ink-muted">Hoặc nhập khoảng giá (₫)</p>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor={idMin} className="sr-only">
            Giá từ (₫)
          </label>
          <input id={idMin} value={min} onChange={(event) => setMin(event.target.value)} inputMode="numeric" autoComplete="off" placeholder="Từ" className={filterFieldStyle} />
        </div>
        <span aria-hidden="true" className="text-ink-muted">
          –
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor={idMax} className="sr-only">
            Giá đến (₫)
          </label>
          <input id={idMax} value={max} onChange={(event) => setMax(event.target.value)} inputMode="numeric" autoComplete="off" placeholder="Đến" className={filterFieldStyle} />
        </div>
      </div>
      <button
        type="submit"
        className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-primary px-4 text-sm font-semibold text-primary transition-colors duration-200 hover:bg-primary-soft"
      >
        Áp dụng khoảng giá
      </button>
    </form>
  );
}

type ProductFiltersProps = {
  regions: Region[]; // các vùng đã chọn
  regionCounts: Record<Region, number>; // số sản phẩm mỗi miền
  provinceOptions: { name: string; count: number }[]; // các tỉnh có sản phẩm (chỉ thuộc các miền đang chọn, nếu có), kèm số sản phẩm
  provinces: string[]; // các tỉnh đã chọn
  brandOptions: { name: string; count: number }[]; // các thương hiệu có sản phẩm (cùng quy tắc với tỉnh), kèm số sản phẩm
  brands: string[]; // các thương hiệu đã chọn
  price: string; // giá trị ?price= đang áp dụng ("all" = không lọc)
  onToggleRegion: (region: Region) => void;
  onToggleProvince: (province: string) => void;
  onToggleBrand: (brand: string) => void;
  onPriceChange: (price: string) => void;
  onReset: () => void;
};

// Các bộ lọc: Vùng miền (nút màu theo miền), Tỉnh / thành và Thương hiệu (có ô tìm nhanh), Khoảng giá (mức gợi ý + ô nhập).
// Hiển thị trong sidebar (máy tính) hoặc trong ngăn trượt (điện thoại). State nằm ở ProductListing (và trên địa chỉ trang);
// component này chỉ hiển thị nó, cộng vài trạng thái giao diện nhỏ (nhóm đang thu gọn; ô tìm và "Xem thêm" nằm trong FilterOptionList).
export default function ProductFilters({
  regions,
  regionCounts,
  provinceOptions,
  provinces,
  brandOptions,
  brands,
  price,
  onToggleRegion,
  onToggleProvince,
  onToggleBrand,
  onPriceChange,
  onReset,
}: ProductFiltersProps) {
  const priceActive = price !== "all";
  const activeCount = regions.length + provinces.length + brands.length + (priceActive ? 1 : 0);
  // Đổi miền thì danh sách tỉnh và thương hiệu về thu gọn (xem FilterOptionList)
  const regionKey = regions.join(",");

  return (
    <div>
      <Section title="Vùng miền" count={regions.length}>
        <div role="group" aria-label="Lọc theo vùng miền" className="grid gap-2">
          {regionKeys.map((key) => {
            const theme = regionTheme[key];
            const on = regions.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleRegion(key)}
                className={`flex min-h-11 items-center gap-3 rounded-xl border-2 px-3 text-left text-sm font-semibold transition-colors duration-200 ${on ? theme.buttonOn : theme.buttonOff}`}
              >
                <Icon name={theme.icon} size={18} />
                <span className="flex-1">{allRegions[key].label}</span>
                <span className={`tabular-nums ${on ? "text-white/90" : "font-normal text-ink-muted"}`}>{regionCounts[key]}</span>
                {on && <Icon name="check" size={16} />}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Tỉnh / thành" count={provinces.length}>
        <FilterOptionList
          name="province"
          noun="tỉnh"
          listNoun="tỉnh, thành"
          options={provinceOptions}
          selected={provinces}
          onToggle={onToggleProvince}
          collapseKey={regionKey}
        />
      </Section>

      <Section title="Thương hiệu" count={brands.length}>
        <FilterOptionList
          name="brand"
          noun="thương hiệu"
          listNoun="thương hiệu"
          options={brandOptions}
          selected={brands}
          onToggle={onToggleBrand}
          collapseKey={regionKey}
        />
      </Section>

      <Section title="Khoảng giá" count={priceActive ? 1 : 0}>
        <div role="group" aria-label="Mức giá gợi ý" className="flex flex-wrap gap-2">
          {priceQuickOptions.map((option) => {
            const on = price === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={on}
                onClick={() => onPriceChange(on ? "all" : option.value)}
                className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm transition-colors duration-200 ${
                  on ? "border-primary bg-primary-soft font-semibold text-primary" : "border-line bg-white text-ink hover:border-primary"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <PriceInputs key={price} price={price} onApply={onPriceChange} />
      </Section>

      {activeCount > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors duration-200 hover:border-primary hover:text-primary"
        >
          <Icon name="x" size={16} />
          Xóa bộ lọc ({activeCount})
        </button>
      )}
    </div>
  );
}
