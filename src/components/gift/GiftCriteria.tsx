import Icon from "@/components/ui/Icon";
import { btnBase, btnSecondary } from "@/components/ui/buttons";
import { occasions } from "@/data/occasions";
import { ANY, budgets, unavailableReason, type BoxCriteria } from "@/lib/giftBox";
import type { Product } from "@/types";

// Dịp tặng và ngân sách dạng chip bấm được, cùng nút "Gợi ý ngẫu nhiên". Không chọn gì cũng được.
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
  const occasionOptions = [...occasions, { id: ANY, label: "Dịp nào cũng được" }];
  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-white p-4 sm:p-6">
      <ChipGroup title="Dịp tặng">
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
      <ChipGroup title="Ngân sách mỗi món">
        {budgets.map((item) => (
          <CriteriaChip
            key={item.id}
            label={item.label}
            pressed={criteria.budget === item.id}
            unavailable={unavailableReason(products, criteria, { budget: item.id })}
            onClick={() => onChange({ budget: item.id })}
          />
        ))}
      </ChipGroup>
      <button type="button" onClick={onSurprise} className={`${btnBase} ${btnSecondary} w-full sm:w-fit`}>
        <Icon name="dice" size={20} />
        Gợi ý ngẫu nhiên
      </button>
    </div>
  );
}

function ChipGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <h2 className="mb-2.5 font-semibold text-ink">{title}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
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
      className={`inline-flex min-h-10 flex-wrap items-center gap-x-1.5 rounded-full border px-4 py-1 text-sm font-medium transition-colors duration-200 ${look}`}
    >
      {pressed && <Icon name="check" size={14} />}
      <span className="whitespace-nowrap">{label}</span>
      {unavailable && <span className="whitespace-nowrap text-xs font-normal">· Chưa có món</span>}
    </button>
  );
}
