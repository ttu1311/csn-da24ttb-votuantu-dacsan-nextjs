"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import PeriodTrend from "@/components/admin/PeriodTrend";
import Sparkline from "@/components/admin/charts/Sparkline";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import { formatVND } from "@/lib/format";
import { adminOrdersUrl, isAwaitingPayment } from "@/lib/orders";
import { paymentSummary } from "@/lib/payments";
import { SPARK_DAYS, TREND_DAYS, soldOutProducts, trendSummary } from "@/lib/stats";

// Ô tròn màu nhạt chứa icon (cùng bộ icon với menu admin)
function IconBadge({ icon, tone }: { icon: IconName; tone: string }) {
  return (
    <span aria-hidden="true" className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${tone}`}>
      <Icon name={icon} size={22} />
    </span>
  );
}

const cardBase = "group relative flex h-full flex-col rounded-xl border p-5";
const cardLink =
  "transition-[transform,box-shadow,border-color] duration-200 hover:border-primary/40 hover:shadow-card motion-safe:hover:-translate-y-0.5";

// Thẻ có liên kết: cả thẻ bấm được, có mũi tên nhỏ hiện ra khi rê chuột / focus bàn phím
function Card({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  if (!href) return <div className={`${cardBase} ${className}`}>{children}</div>;
  return (
    <Link href={href} className={`${cardBase} ${cardLink} ${className}`}>
      {children}
      <Icon
        name="arrow"
        size={18}
        className="absolute right-4 top-4 -translate-x-1 text-primary opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
      />
    </Link>
  );
}

const labelStyle = "whitespace-nowrap text-sm font-semibold text-ink-muted";
const numberStyle = "mt-1 text-3xl font-bold tabular-nums leading-tight";
const subStyle = "mt-1 text-sm text-ink-muted";

// Nhãn thẻ; thẻ có số của 30 ngày qua thì thêm nhãn nhỏ "30 ngày qua" ngay cạnh (xuống dưới khi thẻ hẹp)
function CardLabel({ children, period }: { children: ReactNode; period?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
      <p className={labelStyle}>{children}</p>
      {period && (
        <span className="whitespace-nowrap rounded-full border border-ink-muted/25 px-2 py-px text-xs font-semibold text-ink-muted">
          {TREND_DAYS} ngày qua
        </span>
      )}
    </div>
  );
}

function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-line motion-reduce:animate-none ${className}`} />;
}

// Khung xương cho tới khi dữ liệu đọc xong (không hiện số 0)
function CardSkeleton({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`${cardBase} border-line bg-white ${className}`}>
      <Skeleton className="h-11 w-11 rounded-full" />
      <Skeleton className="mt-4 h-4 w-24" />
      <Skeleton className="mt-2 h-8 w-32" />
      <Skeleton className="mt-3 h-3 w-40 max-w-full" />
    </div>
  );
}

// Lưới 4 cột từ lg: hàng trên Doanh thu (2 phần) + Đơn hàng + Chờ thanh toán, hàng dưới Sản phẩm + Người dùng (mỗi thẻ 2 phần).
// Dưới lg: 2 cột, Doanh thu chiếm cả hàng, bốn thẻ còn lại chia hai hàng hai thẻ.
const grid = "grid grid-cols-2 gap-4 lg:grid-cols-4";
const wide = "col-span-2";

// 5 thẻ số liệu ở trang Tổng quan: mọi con số đều được đếm từ dữ liệu trong localStorage
export default function AdminStatCards() {
  const { isReady, products, orders, users } = useStore();

  if (!isReady) {
    return (
      <div className={grid}>
        <p role="status" className="sr-only">
          Đang tải số liệu
        </p>
        <CardSkeleton className={wide} />
        <CardSkeleton className="col-span-1" />
        <CardSkeleton className="col-span-1" />
        <CardSkeleton className="col-span-1 lg:col-span-2" />
        <CardSkeleton className="col-span-1 lg:col-span-2" />
      </div>
    );
  }

  const completed = orders.filter((order) => order.status === "COMPLETED");
  // Doanh thu = tổng của các đơn đã HOÀN THÀNH (COMPLETED)
  const revenue = completed.reduce((sum, order) => sum + order.total, 0);
  const cancelled = orders.filter((order) => order.status === "CANCELLED").length;
  // Đơn chuyển khoản chưa nhận tiền (đơn đã hủy thì thôi)
  const unpaid = orders.filter(isAwaitingPayment);
  const unpaidTotal = unpaid.reduce((sum, order) => sum + paymentSummary(order).remaining, 0); // chỉ phần còn thiếu
  const soldOut = soldOutProducts(products).length;

  const revenueTrend = trendSummary(orders, (order) => (order.status === "COMPLETED" ? order.total : 0));
  const orderTrend = trendSummary(orders, () => 1);
  const hasUnpaid = unpaid.length > 0;

  return (
    <div className={grid}>
      {/* Thẻ chính: Doanh thu */}
      <Card className={`${wide} border-gold-light/60 bg-gradient-to-br from-gold-soft via-primary-soft to-surface`}>
        <IconBadge icon="chart" tone="bg-white/80 text-primary" />
        <div className="sm:flex sm:items-end sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <CardLabel period>Doanh thu</CardLabel>
            <p className="mt-1 text-4xl font-bold tabular-nums leading-tight text-primary-dark">{formatVND(revenueTrend.current)}</p>
            <p className={subStyle}>
              Tổng từ trước tới nay: <span className="font-semibold tabular-nums text-ink">{formatVND(revenue)}</span>
            </p>
            <p className="text-xs text-ink-muted">Từ {completed.length} đơn hoàn thành</p>
            <div className="mt-3 border-t border-gold-light/50 pt-3">
              <PeriodTrend change={revenueTrend.change} noun="doanh thu" />
            </div>
          </div>
          <div className="mt-4 w-full shrink-0 sm:mt-0 sm:w-44">
            <Sparkline values={revenueTrend.daily} color="--c-primary" height={56} />
            <p className="mt-1 text-xs text-ink-muted">{SPARK_DAYS} ngày gần nhất</p>
          </div>
        </div>
      </Card>

      <Card href={adminOrdersUrl()} className="col-span-1 border-line bg-white">
        <IconBadge icon="receipt" tone="bg-che-soft text-che" />
        <CardLabel period>Đơn hàng</CardLabel>
        <p className={`${numberStyle} text-ink`}>{orderTrend.current}</p>
        <p className={subStyle}>
          Tổng từ trước tới nay: <span className="font-semibold tabular-nums text-ink">{orders.length}</span>
        </p>
        <p className="text-xs text-ink-muted">{cancelled > 0 ? `${cancelled} đơn đã hủy` : "Không có đơn hủy"}</p>
        <div className="mt-3 flex-1 border-t border-line pt-3">
          <PeriodTrend change={orderTrend.change} noun="đơn hàng" />
        </div>
        <div className="mt-3">
          <Sparkline values={orderTrend.daily} color="--c-che" height={32} />
        </div>
      </Card>

      {/* Chờ thanh toán: có đơn thì nền hổ phách + chấm nhấp nháy + chữ "Cần xác nhận" */}
      <Card href={adminOrdersUrl({ awaitingPayment: true })} className={`col-span-1 ${hasUnpaid ? "border-gold bg-gold-soft" : "border-line bg-white"}`}>
        <IconBadge icon="clock" tone={hasUnpaid ? "bg-white/80 text-gold-ink" : "bg-gold-soft text-gold-ink"} />
        <CardLabel>Chờ thanh toán</CardLabel>
        <p className={`${numberStyle} ${hasUnpaid ? "text-gold-ink" : "text-ink"}`}>{unpaid.length}</p>
        <p className={subStyle}>{hasUnpaid ? `${formatVND(unpaidTotal)} chuyển khoản chưa nhận` : "Không có đơn chờ"}</p>
        {hasUnpaid && (
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-gold-ink">
            <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gold" />
            </span>
            Cần xác nhận
          </p>
        )}
      </Card>

      <Card href="/admin/san-pham" className="col-span-1 border-line bg-white lg:col-span-2">
        <IconBadge icon="box" tone="bg-brown-soft text-brown" />
        <CardLabel>Sản phẩm</CardLabel>
        <p className={`${numberStyle} text-ink`}>{products.length}</p>
        <p className={`${subStyle} ${soldOut > 0 ? "font-semibold text-sale" : ""}`}>
          {soldOut > 0 ? `${soldOut} sản phẩm hết hàng` : "Không có món hết hàng"}
        </p>
      </Card>

      <Card href="/admin/nguoi-dung" className="col-span-1 border-line bg-white lg:col-span-2">
        <IconBadge icon="user" tone="bg-primary-soft text-primary-dark" />
        <CardLabel>Người dùng</CardLabel>
        <p className={`${numberStyle} text-ink`}>{users.length}</p>
        <p className={subStyle}>Tài khoản khách hàng</p>
      </Card>
    </div>
  );
}
