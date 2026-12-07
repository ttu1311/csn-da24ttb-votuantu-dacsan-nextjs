import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { btnBase, btnSecondary } from "@/components/ui/buttons";
import { occasions } from "@/data/occasions";
import { ANY, budgets, unavailableReason, type BoxCriteria } from "@/lib/giftBox";
import type { Product } from "@/types";

// Bề rộng phần mờ ở mép hàng chip (2rem, khớp các class bên dưới)
const FADE = 32;

// Dịp tặng và ngân sách dạng chip bấm được, cùng nút "Gợi ý ngẫu nhiên". Không chọn gì cũng được.
// Dưới md: mỗi nhóm là một hàng cuộn ngang, nút ngẫu nhiên thu gọn thành biểu tượng cạnh tiêu đề "Dịp tặng".
export default function GiftCriteria({
  products,
  criteria,
  onChange,
  onSurprise,
}: {
  products: Product[];
  criteria: BoxCriteria;
  onChange: (patch: Partial<BoxCriteria>) => void;
  onSurprise: () => void;
}) {
  // Lựa chọn "bất kỳ" đứng đầu: nó được chọn sẵn, nên hàng cuộn ngang trên điện thoại mở ra ở đầu hàng, không bị cuộn sẵn tới cuối
  const occasionOptions = [{ id: ANY, label: "Dịp nào cũng được" }, ...occasions];
  const budgetOptions = [...budgets].sort((a, b) => Number(b.id === ANY) - Number(a.id === ANY));
  // Đổi tiêu chí nào cũng có thể làm chip dài ra (dấu tích, "Chưa có món"), nên cả hai hàng cùng canh lại
  const watch = `${criteria.occasion} ${criteria.budget}`;
  return (
    <div className="flex min-w-0 flex-col justify-center gap-2.5 rounded-2xl bg-white p-3 md:gap-5 md:p-6">
      <ChipGroup
        title="Dịp tặng"
        watch={watch}
        action={
          <button
            type="button"
            onClick={onSurprise}
            aria-label="Gợi ý ngẫu nhiên"
            title="Gợi ý ngẫu nhiên"
            className="-mb-1.5 -mt-2.5 flex h-9 w-12 shrink-0 items-center justify-center rounded-full border-2 border-primary text-primary transition-colors duration-200 hover:bg-primary-soft md:hidden"
          >
            <Icon name="dice" size={20} />
          </button>
        }
      >
        {occasionOptions.map((item) => (
          <CriteriaChip
            key={item.id}
            label={item.label}
            pressed={criteria.occasion === item.id}
            unavailable={unavailableReason(products, criteria, { occasion: item.id })}
            onClick={() => onChange({ occasion: item.id })}
          />
        ))}
      </ChipGroup>
      <ChipGroup title="Ngân sách mỗi món" watch={watch}>
        {budgetOptions.map((item) => (
          <CriteriaChip
            key={item.id}
            label={item.label}
            pressed={criteria.budget === item.id}
            unavailable={unavailableReason(products, criteria, { budget: item.id })}
            onClick={() => onChange({ budget: item.id })}
          />
        ))}
      </ChipGroup>
      <button type="button" onClick={onSurprise} className={`${btnBase} ${btnSecondary} w-fit max-md:hidden`}>
        <Icon name="dice" size={20} />
        Gợi ý ngẫu nhiên
      </button>
    </div>
  );
}

// Một nhóm chip. Dưới md là một hàng cuộn ngang: mép còn chip bị khuất thì mờ dần, chip đang chọn tự cuộn vào tầm nhìn.
// Từ md các chip xuống dòng như thường (hàng không cuộn được nên không mờ gì).
function ChipGroup({ title, watch, action, children }: { title: string; watch: string; action?: ReactNode; children: ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState({ left: false, right: false });

  function measure() {
    const row = rowRef.current;
    if (!row) return;
    const left = row.scrollLeft > 1;
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setHidden((current) => (current.left === left && current.right === right ? current : { left, right }));
  }

  // ResizeObserver gọi ngay khi bắt đầu theo dõi, rồi mỗi khi hàng đổi bề rộng
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // Chỉ cuộn trong hàng (không dùng scrollIntoView, để trang không bị kéo theo)
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector('[aria-pressed="true"]');
    if (!row || !chip) return;
    const box = row.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    if (rect.left < box.left + FADE) row.scrollBy({ left: rect.left - box.left - FADE });
    else if (rect.right > box.right - FADE) row.scrollBy({ left: rect.right - box.right + FADE });
    measure();
  }, [watch]);

  const fade =
    hidden.left && hidden.right
      ? "[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]"
      : hidden.left
        ? "[mask-image:linear-gradient(to_right,transparent,black_2rem)]"
        : hidden.right
          ? "[mask-image:linear-gradient(to_left,transparent,black_2rem)]"
          : "";

  return (
    <div role="group" aria-label={title} className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-3 md:mb-2.5">
        <h2 className="text-sm font-semibold text-ink md:text-base">{title}</h2>
        {action}
      </div>
      <div
        ref={rowRef}
        onScroll={measure}
        onFocus={(event) => {
          // Bàn phím: đưa chip ra hẳn khỏi mép mờ. Không làm khi bấm chuột, vì hàng trượt đi sẽ làm hụt cú bấm
          if (event.target.matches(":focus-visible")) event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
        // Đệm trên dưới và hai bên để vòng focus không bị hàng cuộn cắt mất
        className={`flex gap-2 motion-safe:scroll-smooth max-md:-mx-3 max-md:-my-1.5 max-md:scroll-px-8 max-md:overflow-x-auto max-md:px-3 max-md:py-1.5 max-md:[scrollbar-width:none] md:flex-wrap max-md:[&::-webkit-scrollbar]:hidden ${fade}`}
      >
        {children}
      </div>
    </div>
  );
}

// Một chip dịp / ngân sách. `unavailable` = câu giải thích khi chọn chip này sẽ cho hộp trống cả ba miền:
// chip bị khóa, nhạt đi (viền đứt, chữ phụ) và ghi nhỏ "Chưa có món". Chip đang chọn (mở thẳng URL) vẫn giữ màu đã chọn.
function CriteriaChip({ label, pressed, unavailable, onClick }: { label: string; pressed: boolean; unavailable: string | null; onClick: () => void }) {
  const look = pressed
    ? "border-primary bg-primary text-white"
    : unavailable
      ? "cursor-not-allowed border-dashed border-line bg-surface text-ink-muted"
      : "border-line bg-white text-ink hover:border-primary hover:text-primary";
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={unavailable !== null}
      title={unavailable ?? undefined}
      onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 flex-wrap items-center gap-x-1.5 rounded-full border px-4 py-1 text-sm font-medium transition-colors duration-200 ${look}`}
    >
      {pressed && <Icon name="check" size={14} />}
      <span className="whitespace-nowrap">{label}</span>
      {unavailable && <span className="whitespace-nowrap text-xs font-normal">· Chưa có món</span>}
    </button>
  );
}
