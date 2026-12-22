"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { PaymentTransfer } from "@/types";

const INTERVAL_MS = 5000;

// Các lần chuyển server đã nhận cho nội dung `ref`. Ném lỗi khi không hỏi được: mất mạng, hoặc PaymentStatusError (503, 429…).
export async function fetchTransfers(ref: string): Promise<PaymentTransfer[]> {
  const response = await fetch(`/api/payments/status?code=${encodeURIComponent(ref)}`, { cache: "no-store" });
  if (!response.ok) throw new PaymentStatusError(response.status);
  return ((await response.json()) as { transfers: PaymentTransfer[] }).transfers;
}
const STOP_AFTER_MS = 15 * 60 * 1000; // trang để mở quá lâu thì thôi hỏi, khách bấm "Kiểm tra lại"
// Server trả các mã này thì hỏi lại cũng vô ích: mã chuyển khoản sai dạng (400), server chưa cấu hình Redis (503)
const GIVE_UP_STATUSES = [400, 503];

// Server trả lời nhưng không thành công (mã HTTP trong status)
export class PaymentStatusError extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

// Hỏi server xem các nội dung chuyển khoản (paymentRef) đã nhận được tiền chưa, rồi ghi vào đơn (recordTransfers).
// Mặc định hỏi một lần khi mở trang. poll: hỏi lại mỗi 5 giây, bỏ qua lúc tab đang ẩn, thôi hỏi sau 15 phút
// hoặc ngay khi server báo lỗi không tự hết (GIVE_UP_STATUSES); khi đó `stopped` là true và khách bấm "Kiểm tra lại".
export function usePaymentCheck(refs: string[], { poll = false }: { poll?: boolean } = {}) {
  const { recordTransfers } = useStore();
  const record = useRef(recordTransfers);
  useEffect(() => {
    record.current = recordTransfers;
  });
  const [stopped, setStopped] = useState(false);
  const [round, setRound] = useState(0); // tăng lên = bắt đầu hỏi lại
  const list = refs.join(",");

  useEffect(() => {
    if (!list) return;
    let cancelled = false;
    let timer: number | undefined;
    const startedAt = Date.now();

    async function check() {
      let giveUp = false;
      if (!poll || document.visibilityState === "visible") {
        for (const ref of list.split(",")) {
          try {
            const transfers = await fetchTransfers(ref);
            if (cancelled) return;
            if (transfers.length > 0) record.current(ref, transfers);
          } catch (error) {
            // Mã sai dạng (400): hỏi nốt các mã còn lại ở lượt này rồi thôi hỏi hẳn. Server chưa cấu hình (503): thôi ngay, các mã khác cũng vậy.
            // Mất mạng, quá tần suất (429), lỗi tạm: lần sau hỏi lại.
            if (error instanceof PaymentStatusError && GIVE_UP_STATUSES.includes(error.status)) {
              giveUp = true;
              if (error.status === 503) break;
            }
          }
        }
      }
      if (cancelled || !poll) return;
      if (giveUp || Date.now() - startedAt >= STOP_AFTER_MS) setStopped(true);
      else timer = window.setTimeout(check, INTERVAL_MS);
    }

    void check();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [list, poll, round]);

  function restart() {
    setStopped(false);
    setRound((value) => value + 1);
  }

  return { stopped, restart };
}
