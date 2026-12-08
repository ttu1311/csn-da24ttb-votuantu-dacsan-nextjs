"use client";

import Link from "next/link";
import AccountCard from "@/components/account/AccountCard";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import Icon from "@/components/ui/Icon";
import { tierStyles } from "@/components/ui/tierStyles";
import { useStore } from "@/context/StoreContext";
import { describeCoupon, orderUsingCodeBy } from "@/lib/coupons";
import { formatVND } from "@/lib/format";
import { loyaltyStatus, loyaltyTiers } from "@/lib/loyalty";

// "Khách hàng thân thiết" trong trang tài khoản: hạng hiện tại và tiến độ, ba hạng với quyền lợi, các mã đã nhận.
// Mọi con số tính từ đơn hàng thật của khách (src/lib/loyalty.ts).
export default function LoyaltySection({ userId }: { userId: string }) {
  const { orders } = useStore();
  const { total, tier, next, remaining } = loyaltyStatus(orders, userId);
  const percent = next ? Math.floor((total / next.min) * 100) : 100;
  const earned = loyaltyTiers.filter((item) => total >= item.min);

  return (
    // Tiêu đề "Khách hàng thân thiết" là tiêu đề của cả trang (AccountShell), không lặp lại ở đây
    <div className="space-y-6">
      <AccountCard>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="flex items-center gap-4">
            <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${tier ? tierStyles[tier.id] : "bg-surface text-ink-muted"}`}>
              <Icon name="award" size={30} />
            </span>
            <p>
              <span className="block text-sm text-ink-muted">Hạng hiện tại</span>
              <span className="block font-display text-2xl font-bold text-ink">{tier ? tier.label : "Chưa có hạng"}</span>
            </p>
          </div>
          <p className="sm:text-right">
            <span className="block text-sm text-ink-muted">Tổng tích lũy</span>
            <span className="block text-3xl font-bold tabular-nums text-primary">{formatVND(total)}</span>
          </p>
        </div>

        <div
          role="progressbar"
          aria-label={next ? `Tiến độ tới hạng ${next.label}` : "Đã đạt hạng cao nhất"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-6 h-3 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-ink">
          {next ? (
            <>
              Còn thiếu <strong className="whitespace-nowrap font-semibold">{formatVND(remaining)}</strong> để lên hạng{" "}
              <strong className="whitespace-nowrap font-semibold">{next.label}</strong>
            </>
          ) : (
            "Bạn đang ở hạng cao nhất"
          )}
        </p>
      </AccountCard>

      <ul className="grid gap-4 md:grid-cols-3">
        {loyaltyTiers.map((item) => {
          const current = item.id === tier?.id;
          const reached = total >= item.min;
          return (
            <li key={item.id} className={`flex flex-col rounded-xl border-2 bg-white p-5 ${current ? "border-primary shadow-card" : "border-line"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${tierStyles[item.id]}`}>
                  <Icon name="award" size={16} />
                  {item.label}
                </span>
                {reached && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-che">
                    <Icon name="check" size={16} />
                    {current ? "Hạng của bạn" : "Đã đạt"}
                  </span>
                )}
              </div>
              <p className="mt-4 text-lg font-bold text-ink">{describeCoupon(item.offer)}</p>
              <p className="mt-1 text-sm text-ink-muted">Tổng mua từ {formatVND(item.min)}</p>
            </li>
          );
        })}
      </ul>

      <AccountCard>
        <h2 className="font-display text-xl font-semibold text-ink">Mã của bạn</h2>
        {earned.length === 0 ? (
          <div className="mt-3">
            <p className="text-ink-muted">Bạn chưa nhận mã nào.</p>
            <Link href="/san-pham" className={`${btnBase} ${btnPrimary} mt-4`}>
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {earned.map((item) => {
              const used = orderUsingCodeBy(orders, userId, item.code);
              return (
                <li key={item.code} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4 last:pb-0">
                  <p>
                    <span className="block font-bold tracking-wide text-ink">{item.code}</span>
                    <span className="block text-sm text-ink-muted">{describeCoupon(item.offer)}</span>
                  </p>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${used ? "bg-surface text-ink-muted" : "bg-che-soft text-che"}`}>
                    {used ? `Đã dùng ở đơn ${used.code}` : "Chưa dùng"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </AccountCard>
    </div>
  );
}
