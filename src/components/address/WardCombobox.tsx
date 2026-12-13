"use client";

import { useEffect, useState } from "react";
import { findWard, loadWards, searchWards } from "@/lib/wards";

type WardComboboxProps = {
  id: string;
  province: string;
  value: string;
  className: string; // lớp của ô nhập (cùng kiểu các ô khác trong form)
  invalid: boolean;
  describedBy?: string;
  onChange: (ward: string) => void;
};

// Ô chọn Xã / Phường / Đặc khu của một tỉnh, có ô gõ để lọc (gõ không dấu vẫn ra).
// Chưa chọn tỉnh thì bị khóa. Danh sách của tỉnh được tải khi tỉnh đó được chọn (src/lib/wards.ts).
// Giá trị gõ tay từ trước: khớp danh sách thì tự chọn đúng tên chuẩn; không khớp thì xóa và nhắc khách chọn lại.
export default function WardCombobox({ id, province, value, className, invalid, describedBy, onChange }: WardComboboxProps) {
  const listId = `${id}-list`;
  const [loaded, setLoaded] = useState<{ province: string; wards: string[] } | null>(null);
  const [failedProvince, setFailedProvince] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState<string | null>(null); // null = đang hiện giá trị đã chọn, chưa gõ gì
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [unmatched, setUnmatched] = useState(""); // tên gõ tay cũ không khớp danh sách (để nhắc khách)

  const wards = loaded && loaded.province === province ? loaded.wards : null;
  const failed = Boolean(province) && !wards && failedProvince === province;
  const loading = Boolean(province) && !wards && !failed;

  useEffect(() => {
    if (!province) return;
    let cancelled = false;
    loadWards(province).then(
      (list) => !cancelled && setLoaded({ province, wards: list }),
      () => !cancelled && setFailedProvince(province),
    );
    return () => {
      cancelled = true;
    };
  }, [province, attempt]);

  // Địa chỉ lưu từ trước có xã/phường gõ tay (không nằm trong danh sách): tự chọn sẵn nếu khớp, không thì xóa để khách chọn lại
  const legacy = wards && value && !wards.includes(value) ? { match: findWard(wards, value) } : null;
  if (legacy && !legacy.match && unmatched !== value) setUnmatched(value); // cập nhật state của chính ô này ngay lúc render để còn nhắc khách
  const legacyMatch = legacy ? (legacy.match ?? "") : null;
  useEffect(() => {
    if (legacyMatch !== null) onChange(legacyMatch);
  }, [legacyMatch, onChange]);

  const results = wards ? searchWards(wards, query ?? "") : [];
  const showList = open && wards !== null;

  useEffect(() => {
    if (showList && active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [showList, active, listId]);

  function select(ward: string) {
    onChange(ward);
    setUnmatched("");
    setQuery(null);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => Math.min(Math.max(current + step, 0), results.length - 1));
    } else if (event.key === "Enter" && showList && results[active]) {
      event.preventDefault(); // chọn mục đang sáng, không gửi form
      select(results[active]);
    } else if (event.key === "Escape" && showList) {
      event.preventDefault();
      setOpen(false);
      setQuery(null);
      setActive(-1);
    }
  }

  const placeholder = !province ? "Chọn tỉnh trước" : loading ? "Đang tải danh sách…" : "Chọn hoặc gõ để tìm xã / phường";

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        value={query ?? value}
        placeholder={placeholder}
        disabled={!wards}
        aria-expanded={showList}
        // Chỉ trỏ tới danh sách khi nó thật sự có trên trang (đang mở và có kết quả)
        aria-controls={showList && results.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(event.target.value.trim() ? 0 : -1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setQuery(null);
          setActive(-1);
        }}
        onKeyDown={handleKeyDown}
        className={`${className} truncate pr-11 disabled:cursor-not-allowed disabled:bg-surface`}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`pointer-events-none absolute right-4 top-6 h-5 w-5 -translate-y-1/2 fill-none stroke-ink-muted transition-transform duration-200 ${showList ? "rotate-180" : ""}`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>

      {showList && (
        <div
          onMouseDown={(event) => event.preventDefault()} // giữ focus ở ô nhập khi chạm vào danh sách hoặc kéo thanh cuộn
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-lg border border-line bg-white py-1 shadow-card"
        >
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Xã / Phường / Đặc khu">
              {results.map((ward, index) => (
                <li
                  key={ward}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={ward === value}
                  onClick={() => select(ward)}
                  onMouseMove={() => setActive(index)}
                  className={`flex min-h-11 cursor-pointer items-center px-4 py-2 text-ink ${index === active ? "bg-primary-soft" : ""} ${ward === value ? "font-semibold" : ""}`}
                >
                  {ward}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-ink-muted">Không có xã / phường nào khớp “{query?.trim()}”.</p>
          )}
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {showList ? `${results.length} kết quả` : ""}
      </p>

      {failed && (
        <p role="alert" className="mt-1.5 text-sm text-sale">
          Không tải được danh sách xã / phường.{" "}
          <button
            type="button"
            onClick={() => {
              setFailedProvince("");
              setAttempt((current) => current + 1);
            }}
            className="font-medium underline underline-offset-4"
          >
            Thử lại
          </button>
        </p>
      )}
      {unmatched && !value && (
        <p className="mt-1.5 text-sm text-gold-ink">
          Địa chỉ đã lưu ghi “{unmatched}”, chưa có trong danh sách xã / phường. Vui lòng chọn lại.
        </p>
      )}
    </div>
  );
}
