"use client";

import { usePathname, useSearchParams } from "next/navigation";
import AdminOrderRow from "@/components/admin/AdminOrderRow";
import { chipBase, chipOff, chipOn, table, tableWrap, td, th } from "@/components/admin/tableStyles";
import Icon from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import { usePaymentCheck } from "@/hooks/usePaymentCheck";
import {
  AWAITING_PAYMENT_SLUG,
  adminOrderStatuses,
  isAwaitingPayment,
  orderStatusColors,
  orderStatusFromSlug,
  orderStatusLabels,
  orderStatusSlugs,
} from "@/lib/orders";
import { ordersByStatus } from "@/lib/stats";
import { replaceParams } from "@/lib/urlParams";
import type { OrderStatus } from "@/types";

// Tất cả đơn hàng tạo từ trang thanh toán, mới nhất lên đầu.
// Lọc theo địa chỉ trang: ?trang-thai=cho-xac-nhan|da-xac-nhan|dang-giao|hoan-thanh|da-huy và ?thanh-toan=chua-thanh-toan
// (đơn chuyển khoản chưa nhận tiền). Giá trị lạ hoặc không có thì hiện tất cả. Hàng chip phía trên bảng đổi các tham số đó.
export default function AdminOrderTable() {
  const { orders, users } = useStore();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = orderStatusFromSlug(searchParams.get("trang-thai"));
  const awaitingPayment = searchParams.get("thanh-toan") === AWAITING_PAYMENT_SLUG;
  // ?khach=<id tài khoản>: chỉ đơn của khách đó (từ khung "Khách hàng mua nhiều nhất" ở trang Thống kê). Không có tài khoản nào khớp thì bỏ qua.
  const customer = users.find((user) => user.id === searchParams.get("khach")) ?? null;

  const counts = ordersByStatus(orders);
  const awaitingCount = orders.filter(isAwaitingPayment).length;
  const sorted = [...orders]
    .filter((order) => (status === null || order.status === status) && (!awaitingPayment || isAwaitingPayment(order)) && (customer === null || order.userId === customer.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filtering = status !== null || awaitingPayment || customer !== null;

  // Mở trang: hỏi server một lần cho các đơn có nội dung chuyển khoản riêng, mới nhất trước, tối đa 50 đơn. Gồm cả đơn
  // đã đủ tiền và đã hủy, để thấy tiền chuyển dư hoặc tiền về sau khi hủy.
  usePaymentCheck(
    [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .flatMap((order) => (order.paymentRef ? [order.paymentRef] : []))
      .slice(0, 50)
  );

  function chooseStatus(next: OrderStatus | null) {
    replaceParams(pathname, searchParams, (params) => {
      if (next) params.set("trang-thai", orderStatusSlugs[next]);
      else params.delete("trang-thai");
    });
  }

  // "Tất cả" và "Xem tất cả đơn": bỏ mọi bộ lọc
  function clearFilters() {
    replaceParams(pathname, searchParams, (params) => {
      params.delete("trang-thai");
      params.delete("thanh-toan");
      params.delete("khach");
    });
  }

  function toggleAwaiting() {
    replaceParams(pathname, searchParams, (params) => {
      if (awaitingPayment) params.delete("thanh-toan");
      else params.set("thanh-toan", AWAITING_PAYMENT_SLUG);
    });
  }

  // Email tài khoản của đơn hàng. "Khách vãng lai" chỉ còn với đơn cũ (đặt trước khi bắt buộc đăng nhập) hoặc đơn của tài khoản đã bị xóa
  function accountText(userId: string | null) {
    const user = users.find((u) => u.id === userId);
    return user ? user.email : "Khách vãng lai";
  }

  return (
    <>
      {/* Hàng chip lọc: "Tất cả", từng trạng thái (kèm số đơn), và riêng "Chờ thanh toán" (chuyển khoản chưa nhận tiền) */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Lọc đơn theo trạng thái" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!filtering} onClick={clearFilters} className={`${chipBase} ${!filtering ? chipOn : chipOff}`}>
            Tất cả <span className="tabular-nums">({orders.length})</span>
          </button>
          {adminOrderStatuses.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={status === item}
              onClick={() => chooseStatus(item)}
              className={`${chipBase} ${status === item ? chipOn : chipOff}`}
            >
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: orderStatusColors[item] }} />
              {orderStatusLabels[item]} <span className="tabular-nums">({counts[item]})</span>
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={awaitingPayment} onClick={toggleAwaiting} className={`${chipBase} ${awaitingPayment ? chipOn : chipOff}`}>
          Chờ thanh toán <span className="tabular-nums">({awaitingCount})</span>
        </button>
      </div>

      {customer && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          Đơn của khách:
          <span className="inline-flex items-center gap-2 rounded-full border border-primary bg-primary-soft py-1 pl-3 pr-1 font-semibold text-primary">
            {customer.name} · {customer.email}
            <button
              type="button"
              aria-label="Bỏ lọc theo khách"
              onClick={() => replaceParams(pathname, searchParams, (params) => params.delete("khach"))}
              className="grid h-7 w-7 place-items-center rounded-full hover:bg-white"
            >
              <Icon name="x" size={14} />
            </button>
          </span>
        </p>
      )}

      {/* [container-type:inline-size]: cho phần chi tiết đơn dùng 100cqw = chiều rộng đang nhìn thấy của thẻ này */}
      <div className={`${tableWrap} [container-type:inline-size]`}>
        <table className={`${table} min-w-[760px]`}>
          <thead>
            <tr>
              <th className={th}>Mã đơn</th>
              <th className={th}>Khách hàng</th>
              <th className={th}>Ngày đặt</th>
              <th className={th}>Tổng tiền</th>
              <th className={th}>Trạng thái</th>
              <th className={th}>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={6} className={`${td} py-10 text-center text-ink-muted`}>
                  {filtering ? (
                    <>
                      Không có đơn nào khớp bộ lọc.{" "}
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="font-semibold text-primary underline underline-offset-4"
                      >
                        Xem tất cả đơn
                      </button>
                    </>
                  ) : (
                    "Chưa có đơn hàng nào."
                  )}
                </td>
              </tr>
            ) : (
              sorted.map((order) => (
                <AdminOrderRow key={order.code} order={order} accountText={accountText(order.userId)} />
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
