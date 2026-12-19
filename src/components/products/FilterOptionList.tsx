"use client";

import { useId, useState } from "react";
import Icon from "@/components/ui/Icon";
import ShowMoreButton from "@/components/ui/ShowMoreButton";
import { simplifyText } from "@/lib/text";

// Mặc định chỉ hiện ngần này ô đầu; phần còn lại mở bằng nút "Xem thêm" (hoặc gõ vào ô tìm)
const PREVIEW_COUNT = 6;

const optionLabel = "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 text-ink";
const optionInput = "h-5 w-5 shrink-0 cursor-pointer accent-primary";
// Ô nhập của bộ lọc (cả ô khoảng giá trong ProductFilters)
export const filterFieldStyle =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft";

type FilterOptionListProps = {
  name: string; // name của các ô tích ("province", "brand")
  noun: string; // tên ngắn của một mục, dùng trong các câu: "tỉnh", "thương hiệu"
  listNoun: string; // tên của cả danh sách, dùng cho ô tìm: "tỉnh, thành", "thương hiệu"
  options: { name: string; count: number }[]; // các ô, kèm số sản phẩm
  selected: string[]; // các ô đang tích
  onToggle: (name: string) => void;
  collapseKey: string; // giá trị này đổi (ví dụ bộ miền đang chọn) thì danh sách về thu gọn
};

// Danh sách ô tích có ô tìm nhanh (gõ không dấu vẫn tìm được) và nút "Xem thêm N … / Thu gọn".
// Dùng chung cho nhóm "Tỉnh / thành" và "Thương hiệu" của bộ lọc trang Sản phẩm.
export default function FilterOptionList({ name, noun, listNoun, options, selected, onToggle, collapseKey }: FilterOptionListProps) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const searchId = useId();

  // Đổi miền (tích, bỏ tích, xóa chip, "Xóa bộ lọc") thì danh sách về thu gọn: so với collapseKey của lần hiển thị trước
  // và đặt lại ngay trong lúc render (cách React khuyên dùng thay cho useEffect).
  const [lastCollapseKey, setLastCollapseKey] = useState(collapseKey);
  if (lastCollapseKey !== collapseKey) {
    setLastCollapseKey(collapseKey);
    setExpanded(false);
  }

  const needle = simplifyText(query.trim());
  const searching = needle !== "";
  // Ô đang tích luôn hiện kể cả khi thu gọn; nút chỉ cần khi còn ô chưa tích nằm sau PREVIEW_COUNT
  const isPreview = (index: number, option: string) => index < PREVIEW_COUNT || selected.includes(option);
  const hiddenCount = options.filter((option, index) => !isPreview(index, option.name)).length;
  const shown = searching
    ? options.filter((option) => simplifyText(option.name).includes(needle))
    : expanded
      ? options
      : options.filter((option, index) => isPreview(index, option.name));

  return (
    <>
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Tìm {listNoun}
        </label>
        <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Tìm ${listNoun}…`}
          autoComplete="off"
          className={`${filterFieldStyle} pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden`}
        />
        {query && (
          <button
            type="button"
            aria-label={`Xóa từ khóa tìm ${noun}`}
            onClick={() => setQuery("")}
            className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </div>
      <div id={listId} className="mt-2" role="group" aria-label={`Danh sách ${listNoun}`}>
        {shown.length === 0 ? (
          <p className="py-3 text-sm text-ink-muted">{searching ? `Không có ${noun} nào khớp “${query.trim()}”.` : `Chưa có ${noun} nào.`}</p>
        ) : (
          shown.map((option) => (
            <label key={option.name} className={optionLabel}>
              <input
                type="checkbox"
                name={name}
                value={option.name}
                checked={selected.includes(option.name)}
                onChange={() => onToggle(option.name)}
                className={optionInput}
              />
              <span className="min-w-0 flex-1 [text-wrap:pretty]">{option.name}</span>
              <span className="text-sm tabular-nums text-ink-muted">{option.count}</span>
            </label>
          ))
        )}
      </div>
      {!searching && hiddenCount > 0 && (
        <ShowMoreButton
          expanded={expanded}
          onToggle={() => setExpanded(!expanded)}
          controls={listId}
          moreLabel={`Xem thêm ${hiddenCount} ${noun}`}
        />
      )}
    </>
  );
}
