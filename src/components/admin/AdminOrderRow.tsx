"use client";

import { useState } from "react";
import OrderStatusBadge from "@/components/admin/OrderStatusBadge";
import PaymentStatusBadge from "@/components/payment/PaymentStatusBadge";
import { actionButton, actionDanger, actionEdit, td } from "@/components/admin/tableStyles";
import { useStore } from "@/context/StoreContext";
import { formatAddress } from "@/lib/address";
import { formatDate, formatVND } from "@/lib/format";
import {
  adminOrderStatuses,
  isFinalStatus,
  orderStatusLabels,
  orderStatusProblem,
  paymentMethodLabels,
  paymentStatusLabels,
  paymentStatusOf,
  statusChangeProblem,
} from "@/lib/orders";
import { adminPaymentNote, paymentSummary } from "@/lib/payments";
import type { Order, OrderStatus } from "@/types";

const selectStyle =
  "h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft";

// Một dòng của bảng danh sách đơn hàng. "Xem chi tiết" mở phần chi tiết ngay bên dưới,
// kèm ô đổi trạng thái và nút xóa.
export default function AdminOrderRow({ order, accountText }: { order: Order; accountText: string }) {
  const { updateOrderStatus, deleteOrder, confirmPayment } = useStore();
  const paymentStatus = paymentStatusOf(order);
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<OrderStatus>(order.status);
  // Trạng thái đơn đổi từ ngoài (tiền về qua webhook): ô chọn theo trạng thái mới, để "Cập nhật" không kéo đơn lùi lại
  const [shownStatus, setShownStatus] = useState(order.status);
  if (order.status !== shownStatus) {
    setShownStatus(order.status);
    setSelected(order.status);
  }
  const paymentNote = adminPaymentNote(order);
  // Trạng thái đang chọn không đổi được (ví dụ đơn chuyển khoản chưa đủ tiền mà chọn "Đang giao"): nói lý do ngay, khóa nút "Cập nhật"
  const selectedProblem = orderStatusProblem(order, selected);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSaveStatus() {
    if (
      selected === "CANCELLED" &&
      !window.confirm(`Hủy đơn ${order.code}? Hàng sẽ được trả lại kho, và đơn đã hủy không đổi lại được.`)
    ) {
      return;
    }
    const result = updateOrderStatus(order.code, selected);
    setMessage(result.ok ? { ok: true, text: "Đã cập nhật trạng thái." } : { ok: false, text: result.message });
  }

  // Phương án dự phòng khi webhook không báo: Admin xem sao kê, thấy đủ tiền đúng nội dung thì bấm xác nhận
  function handleConfirmPayment() {
    const { received } = paymentSummary(order);
    const note = received > 0 ? ` (hệ thống mới ghi nhận ${formatVND(received)})` : "";
    if (!window.confirm(`Xác nhận đã nhận đủ ${formatVND(order.total)} cho đơn ${order.code}${note}?`)) return;
    const result = confirmPayment(order.code);
    setMessage(result.ok ? { ok: true, text: "Đã xác nhận thanh toán." } : { ok: false, text: result.message });
  }

  function handleDelete() {
    if (!window.confirm(`Xóa đơn hàng ${order.code}? Thao tác này không thể hoàn tác.`)) return;
    const result = deleteOrder(order.code);
    if (!result.ok) setMessage({ ok: false, text: result.message });
  }

  const customerRows = [
    // Khách đã đăng nhập mua tặng: họ tên, số điện thoại, địa chỉ là của người nhận
    ...(order.forOther ? [["Người nhận", "Người thân của khách (mua tặng)"]] : []),
    ["Họ và tên", order.customerName],
    ["Số điện thoại", order.phone],
    ["Email", order.email],
    ["Địa chỉ giao hàng", formatAddress({ street: order.address, ward: order.ward, district: order.district, province: order.province })],
    ["Ghi chú", order.note || "—"],
    // Có gói quà thì Admin cần biết để gói và in thiệp
    ["Gói quà & thiệp", order.gift ? (order.gift.message ? `“${order.gift.message}”` : "Có (thiệp trống)") : "Không"],
    ["Thanh toán", paymentMethodLabels[order.paymentMethod]],
    ...(paymentStatus
      ? [["Trạng thái thanh toán", paymentStatus === "PAID" && order.paidAt ? `${paymentStatusLabels.PAID} (${formatDate(order.paidAt)})` : paymentStatusLabels[paymentStatus]]]
      : []),
    ...(order.paymentMethod === "BANK_TRANSFER" && order.total > 0 ? [["Nội dung chuyển khoản", order.paymentRef ?? order.code]] : []),
    ...(order.transfers
      ? [
          ["Đã nhận tự động", `${formatVND(paymentSummary(order).received)} (${order.transfers.map((item) => `${formatVND(item.amount)} ngày ${formatDate(item.at)}`).join("; ")})`],
        ]
      : []),
    ...(paymentNote ? [["Lưu ý", paymentNote]] : []),
    ["Tài khoản", accountText],
    ...(order.cancelledByCustomer ? [["Hủy đơn", "Khách tự hủy khi đơn còn chờ xác nhận"]] : []),
  ];

  const totalRows = [
    ["Tạm tính", formatVND(order.subtotal)],
    [order.shippingCoupon ? `Phí vận chuyển (mã ${order.shippingCoupon})` : "Phí vận chuyển", order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)],
    ...(order.discount > 0 ? [[order.coupon ? `Giảm giá (mã ${order.coupon})` : "Giảm giá", `−${formatVND(order.discount)}`]] : []),
  ];

  return (
    <>
      <tr className="group">
        <td className={`${td} font-medium`}>{order.code}</td>
        <td className={td}>{order.customerName}</td>
        <td className={td}>{formatDate(order.createdAt)}</td>
        <td className={`${td} whitespace-nowrap`}>{formatVND(order.total)}</td>
        <td className={td}>
          <div className="flex flex-col items-start gap-1">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge order={order} />
            {paymentNote && <span className="max-w-[14rem] text-xs font-semibold text-sale">{paymentNote}</span>}
          </div>
        </td>
        <td className={td}>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`${isOpen ? "Ẩn" : "Xem"} chi tiết đơn ${order.code}`}
            onClick={() => setIsOpen(!isOpen)}
            className={actionEdit}
          >
            {isOpen ? "Ẩn chi tiết" : "Xem chi tiết"}
          </button>
        </td>
      </tr>

      {isOpen && (
        <tr>
          <td colSpan={6} className="border-b border-line bg-surface p-0">
            {/* Ghim vào mép trái và rộng bằng thẻ đang nhìn thấy (100cqw), nên trên điện thoại phần chi tiết
               không bao giờ rộng hơn màn hình trong khi bảng vẫn cuộn ngang */}
            <div className="sticky left-0 box-border w-[100cqw] px-4 py-5">
              <div className="grid gap-6 lg:grid-cols-2">
                <dl className="min-w-0 space-y-2 text-sm">
                  {customerRows.map(([label, value]) => (
                    <div key={label} className="flex gap-3">
                      <dt className="w-32 shrink-0 text-ink-muted">{label}</dt>
                      <dd className="min-w-0 break-words font-medium text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="min-w-0 text-sm">
                  <ul className="divide-y divide-line rounded-lg border border-line bg-white">
                    {order.items.map((item) => (
                      <li key={item.productId} className="flex justify-between gap-4 px-4 py-2">
                        <span className="min-w-0 text-ink">
                          {item.name}
                          <span className="block text-xs text-ink-muted">
                            {formatVND(item.price)} x {item.quantity}
                          </span>
                        </span>
                        <span className="whitespace-nowrap font-medium text-ink">{formatVND(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-3 space-y-1">
                    {totalRows.map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4">
                        <dt className="text-ink-muted">{label}</dt>
                        <dd className="text-ink">{value}</dd>
                      </div>
                    ))}
                    <div className="flex justify-between gap-4 border-t border-line pt-2">
                      <dt className="font-semibold text-ink">Tổng cộng</dt>
                      <dd className="font-bold text-primary">{formatVND(order.total)}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <label htmlFor={`status-${order.code}`} className="text-sm font-medium text-ink">
                  Trạng thái
                </label>
                <select
                  id={`status-${order.code}`}
                  value={selected}
                  disabled={isFinalStatus(order.status)} // "Đã hủy" và "Hoàn thành" là trạng thái cuối
                  onChange={(event) => {
                    setSelected(event.target.value as OrderStatus);
                    setMessage(null);
                  }}
                  className={selectStyle}
                >
                  {adminOrderStatuses.map((status) => (
                    // Trạng thái không chuyển tới được thì mờ (statusChangeProblem)
                    <option key={status} value={status} disabled={statusChangeProblem(order.status, status) !== null}>
                      {orderStatusLabels[status]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleSaveStatus}
                  disabled={selected === order.status || selectedProblem !== null}
                  className={`${actionEdit} disabled:opacity-50`}
                >
                  Cập nhật
                </button>
                {(paymentStatus === "UNPAID" || paymentStatus === "PARTIAL") && (
                  <button type="button" onClick={handleConfirmPayment} className={`${actionButton} border-primary text-primary hover:bg-primary-soft`}>
                    Xác nhận đã nhận tiền
                  </button>
                )}
                <button type="button" onClick={handleDelete} className={`${actionDanger} sm:ml-auto`}>
                  Xóa đơn hàng
                </button>
                {selectedProblem && (
                  <p role="alert" className="basis-full text-sm text-sale">
                    {selectedProblem}
                  </p>
                )}
                {message && (
                  <p
                    role={message.ok ? "status" : "alert"}
                    className={`basis-full text-sm ${message.ok ? "text-primary" : "text-sale"}`}
                  >
                    {message.text}
                  </p>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
