import type { KeyboardEvent, ReactNode } from "react";
import { regionTheme } from "@/components/products/regionTheme";
import Icon from "@/components/ui/Icon";
import { regionKeys, regions } from "@/lib/regions";
import type { Region } from "@/types";

export const giftTabId = (region: Region) => `gift-tab-${region}`;

// Ba tab theo miền, mỗi miền một màu nhấn như trang Sản phẩm. Dưới tên miền ghi tình trạng của ngăn đó.
// Phím mũi tên / Home / End chuyển tab.
export default function GiftPicker({
  active,
  status,
  onSelect,
  children,
}: {
  active: Region;
  status: (region: Region) => "picked" | "empty" | "missing";
  onSelect: (region: Region) => void;
  children: (region: Region) => ReactNode;
}) {
  function onKeyDown(event: KeyboardEvent) {
    const index = regionKeys.indexOf(active);
    const next = {
      ArrowRight: (index + 1) % regionKeys.length,
      ArrowLeft: (index + regionKeys.length - 1) % regionKeys.length,
      Home: 0,
      End: regionKeys.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(regionKeys[next]);
    document.getElementById(giftTabId(regionKeys[next]))?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label="Chọn món theo miền" onKeyDown={onKeyDown} className="grid grid-cols-3 gap-2 sm:gap-3">
        {regionKeys.map((region) => {
          const selected = region === active;
          const theme = regionTheme[region];
          const state = status(region);
          return (
            <button
              key={region}
              type="button"
              role="tab"
              id={giftTabId(region)}
              aria-selected={selected}
              aria-controls={`gift-${region}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(region)}
              className={`flex min-h-14 min-w-0 md:min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 transition-colors md:py-2 duration-200 ${
                selected ? theme.buttonOn : theme.buttonOff
              }`}
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap font-bold">
                <Icon name={theme.icon} size={18} className="max-sm:hidden" />
                {regions[region].label}
              </span>
              <span className={`flex items-center gap-1 whitespace-nowrap text-xs ${selected ? "" : "text-ink-muted"}`}>
                {state === "picked" && <Icon name="check" size={12} />}
                {state === "picked" ? "Đã chọn" : state === "missing" ? "Chưa có món" : "Chưa chọn"}
              </span>
            </button>
          );
        })}
      </div>
      {regionKeys.map((region) => (
        <div key={region} role="tabpanel" id={`gift-${region}`} aria-labelledby={giftTabId(region)} hidden={region !== active} className="mt-2 md:mt-4">
          {children(region)}
        </div>
      ))}
    </>
  );
}
