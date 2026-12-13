"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { fetchTransfers } from "@/hooks/usePaymentCheck";
import { customerCanCancel, paymentRefBeforeCancel } from "@/lib/orders";

const MONEY_RECEIVED = "Đơn đã nhận tiền nên không thể tự hủy, vui lòng liên hệ cửa hàng.";
const CHECK_FAILED = "Chưa kiểm tra được thanh toán của đơn này nên chưa hủy được. Vui lòng thử lại sau.";

// Nút "Hủy đơn" cho khách (Lịch sử mua hàng, Tra cứu đơn hàng). Chỉ hiện khi khách còn tự hủy được đơn (customerCanCancel);
// bấm xong phải xác nhận thêm một lần. phone: số điện thoại khách đã nhập ở trang tra cứu (khách không đăng nhập).
// Đơn chuyển khoản: hỏi server ngay trước khi hủy. Đã có tiền (đủ hay một phần) thì ghi vào đơn và không hủy;
// không hỏi được server thì cũng không hủy. Thông báo vẫn hiện sau khi nút biến mất (đơn vừa được ghi nhận tiền).
export default function CancelOrderButton({ code, phone, className }: { code: string; phone?: string; className?: string }) {
  const store = useStore();
  // Sau khi chờ server, dùng các thao tác của lần render mới nhất (dữ liệu có thể đã đổi trong lúc chờ)
  const latest = useRef(store);
  useEffect(() => {
    latest.current = store;
  });
  const [confirming, setConfirming] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const order = store.orders.find((item) => item.code === code);
  const canCancel = order !== undefined && customerCanCancel(order);
  if (!canCancel && !error) return null;

  async function cancel() {
    if (!order) return;
    setConfirming(false);
    setError("");
    const ref = paymentRefBeforeCancel(order);
    if (ref) {
      setChecking(true);
      try {
        const transfers = await fetchTransfers(ref);
        if (transfers.length > 0) {
          // Ghi tiền vào đơn (persist pattern trong recordTransfers): đơn thành "Thanh toán một phần" / "Đã thanh toán"
          latest.current.recordTransfers(ref, transfers);
          setError(MONEY_RECEIVED);
          return;
        }
      } catch {
        setError(CHECK_FAILED);
        return;
      } finally {
        setChecking(false);
      }
    }
    const result = latest.current.cancelOrderByCustomer(code, phone);
    if (!result.ok) setError(result.message);
  }

  return (
    <div className={className}>
      {canCancel &&
        (confirming ? (
          <div className="rounded-lg border border-sale/30 bg-sale/5 px-4 py-3 text-sm">
            <p className="text-ink">
              Hủy đơn <span className="font-semibold">{code}</span>? Đơn đã hủy không khôi phục được.
            </p>
            <div className="mt-1 flex flex-wrap gap-x-4">
              <button type="button" onClick={cancel} className="min-h-11 font-semibold text-sale">
                Xác nhận hủy
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="min-h-11 font-medium text-ink-muted">
                Không hủy
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={checking}
            onClick={() => {
              setError("");
              setConfirming(true);
            }}
            className="min-h-11 text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-sale disabled:cursor-wait disabled:no-underline"
          >
            {checking ? "Đang kiểm tra thanh toán…" : "Hủy đơn"}
          </button>
        ))}
      {error && (
        <p role="alert" className="mt-1 text-sm text-sale">
          {error}
        </p>
      )}
    </div>
  );
}
