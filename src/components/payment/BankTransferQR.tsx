"use client";

import { create } from "qrcode";
import { useMemo, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { bankAccount } from "@/data/payment";
import { usePaymentCheck } from "@/hooks/usePaymentCheck";
import { formatVND } from "@/lib/format";
import { paymentStatusOf } from "@/lib/orders";
import { paymentSummary } from "@/lib/payments";
import { vietQrPayload } from "@/lib/vietqr";
import type { Order } from "@/types";

const QUIET_ZONE = 4; // lề trắng quanh mã (ô), theo chuẩn QR

// Khung chuyển khoản của MỘT đơn (đọc đơn mới nhất từ store). Chưa đủ tiền: mã QR đúng số còn thiếu, và tự hỏi server
// mỗi vài giây. Đủ tiền: báo thành công. Đơn 0₫ không cần chuyển khoản (không bao giờ tạo mã QR số tiền 0).
// embedded: khung nằm trong một thẻ khác (thẻ đơn ở Lịch sử mua hàng). Dưới sm bỏ viền và lề trong, chỉ còn đường kẻ phía trên,
// để màn 360px không bị nhiều lớp lề chồng nhau.
export default function BankTransferQR({ orderCode, embedded = false }: { orderCode: string; embedded?: boolean }) {
  const { orders } = useStore();
  const order = orders.find((item) => item.code === orderCode);
  if (!order || order.paymentMethod !== "BANK_TRANSFER" || order.total <= 0) return null;
  const frame = embedded ? "max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-0 max-sm:pb-0 max-sm:pt-4" : "";
  if (paymentStatusOf(order) === "PAID") return <PaidCard order={order} frame={frame} />;
  if (order.status === "CANCELLED") return null;
  return <BankTransferCard order={order} frame={frame} />;
}

function PaidCard({ order, frame }: { order: Order; frame: string }) {
  const { received, excess } = paymentSummary(order);
  return (
    <section role="status" aria-label={`Thanh toán đơn ${order.code}`} className={`rounded-xl border border-che bg-che-soft p-5 text-left text-che ${frame}`}>
      <h3 className="font-display text-xl font-semibold">Thanh toán thành công</h3>
      <p className="mt-1">
        Đơn {order.code} đã thanh toán{received > 0 && `, cửa hàng nhận được ${formatVND(received)}`}.
      </p>
      {excess > 0 && <p className="mt-1">Bạn chuyển dư {formatVND(excess)}, cửa hàng sẽ hoàn lại.</p>}
    </section>
  );
}

function BankTransferCard({ order, frame }: { order: Order; frame: string }) {
  const { received, remaining } = paymentSummary(order);
  const amount = remaining; // chưa nhận gì thì là cả đơn
  const content = order.paymentRef ?? order.code; // đơn cũ không có paymentRef
  const payload = vietQrPayload({ bin: bankAccount.bin, accountNo: bankAccount.accountNo, amount, message: content });
  const { stopped, restart } = usePaymentCheck(order.paymentRef ? [order.paymentRef] : [], { poll: true });

  const rows: { label: string; value: string; copy?: string; strong?: boolean }[] = [
    { label: "Ngân hàng", value: bankAccount.bankName },
    { label: "Số tài khoản", value: bankAccount.accountNo, copy: bankAccount.accountNo },
    { label: "Chủ tài khoản", value: bankAccount.accountName },
    { label: "Số tiền", value: formatVND(amount), copy: String(amount), strong: true },
    { label: "Nội dung", value: content, copy: content, strong: true },
  ];

  return (
    <section aria-label={`Chuyển khoản cho đơn ${order.code}`} className={`rounded-xl border border-line bg-white p-5 text-left ${frame}`}>
      {received > 0 && (
        <div role="status" className="mb-4 rounded-lg bg-gold-soft px-4 py-3 text-gold-ink">
          <p className="font-semibold">Thanh toán một phần</p>
          <p className="mt-1">
            Đã nhận <span className="whitespace-nowrap font-bold">{formatVND(received)}</span>, còn thiếu{" "}
            <span className="whitespace-nowrap font-bold">{formatVND(remaining)}</span>. Mã QR dưới đây đúng phần còn thiếu.
          </p>
          <p className="mt-1 text-sm">Đơn đã nhận tiền nên không tự hủy được; cần thay đổi hãy liên hệ cửa hàng.</p>
        </div>
      )}
      <h3 className="font-display text-xl font-semibold text-ink">Quét mã QR để chuyển khoản</h3>
      <p className="mt-1 text-sm text-ink-muted">
        Mở ứng dụng ngân hàng, quét mã: số tiền và nội dung đã được điền sẵn.
      </p>

      {bankAccount.isSample && (
        <p role="note" className="mt-3 rounded-lg bg-sale/10 px-4 py-3 text-sm font-medium text-sale">
          Đây là tài khoản MẪU để thử giao diện. Vui lòng không chuyển tiền thật.
        </p>
      )}

      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <QrImage payload={payload} label={`Mã QR chuyển ${formatVND(amount)} tới ${bankAccount.bankName}, nội dung ${content}`} />

        {/* Điện thoại: nhãn ở một dòng, giá trị và nút "Sao chép" cùng hàng bên dưới. Từ sm: nhãn, giá trị, nút trên một hàng */}
        <dl className="min-w-0 space-y-3 text-sm sm:space-y-2">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:flex sm:flex-wrap">
              <dt className="col-span-2 text-ink-muted sm:w-28 sm:shrink-0">{row.label}</dt>
              <dd className={`min-w-0 break-all ${row.strong ? "font-bold text-primary" : "font-medium text-ink"}`}>
                {row.value}
              </dd>
              {row.copy && <CopyButton text={row.copy} label={row.label} />}
            </div>
          ))}
        </dl>
      </div>

      <p className="mt-4 text-sm text-ink-muted">
        Giữ nguyên nội dung <span className="font-semibold text-ink">{content}</span> để cửa hàng đối chiếu đúng đơn của bạn.
      </p>
      <p className="mt-2 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-ink">
        {order.paymentRef
          ? "Trang này tự kiểm tra: nhận đủ tiền thì đơn chuyển sang “Đã thanh toán”. Chưa thấy đổi thì cửa hàng sẽ xác nhận sau."
          : "Đơn đang ở trạng thái “Chờ thanh toán”. Cửa hàng sẽ xác nhận sau khi nhận được tiền, đơn chuyển sang “Đã thanh toán”."}
      </p>
      {stopped && (
        <button type="button" onClick={restart} className="mt-2 min-h-11 text-sm font-medium text-primary underline underline-offset-4">
          Đã ngừng tự kiểm tra. Kiểm tra lại
        </button>
      )}
    </section>
  );
}

function QrImage({ payload, label }: { payload: string; label: string }) {
  // Vẽ mã thành một <path> SVG: mỗi ô đen là một hình vuông 1x1
  const qr = useMemo(() => {
    const { modules } = create(payload, { errorCorrectionLevel: "M" });
    let path = "";
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.get(row, col)) path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
      }
    }
    return { path, size: modules.size + QUIET_ZONE * 2 };
  }, [payload]);

  return (
    <svg
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="mx-auto h-48 w-48 rounded-lg border border-line"
    >
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.path} fill="#000" />
    </svg>
  );
}

// Nút "Sao chép" cạnh số tài khoản, số tiền và nội dung. Vùng bấm tối thiểu 44 × 44px như các nút khác của site.
function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Trình duyệt chặn bộ nhớ tạm: khách vẫn tự chép được chữ đang hiện
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Sao chép ${label.toLowerCase()}`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-3 text-sm font-medium text-primary transition-colors duration-200 hover:bg-primary-soft"
    >
      {copied ? "Đã chép" : "Sao chép"}
    </button>
  );
}
