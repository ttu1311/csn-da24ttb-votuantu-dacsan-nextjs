"use client";

import Link from "next/link";
import { useState } from "react";
import AddressFields from "@/components/address/AddressFields";
import BankTransferQR from "@/components/payment/BankTransferQR";
import ContentSidebar from "@/components/layout/PageLayout";
import { btnBase, btnPrimary, btnSecondary } from "@/components/ui/buttons";
import LoadingState from "@/components/ui/LoadingState";
import { useStore } from "@/context/StoreContext";
import FreeShippingProgress from "@/components/cart/FreeShippingProgress";
import { calculateTotals, getCartLines, selectedLines, type CartLine } from "@/lib/cart";
import {
  WELCOME_COUPON,
  applyCodes,
  codeExists,
  codeProblem,
  codeSlot,
  describeCode,
  describeCoupon,
  normalizeCouponCode,
  type AppliedCodes,
} from "@/lib/coupons";
import { formatVND } from "@/lib/format";
import { loyaltyTiers } from "@/lib/loyalty";
import { emptyAddress, formatAddress, validateAddress } from "@/lib/address";
import {
  MAX_LENGTH,
  checkoutFieldOrder,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutFields,
  paymentStatusOf,
} from "@/lib/orders";
import { keepLastWords } from "@/lib/text";
import { isValidPhone } from "@/lib/validation";
import type { Order, PaymentMethod, SavedAddress, User } from "@/types";

const fieldStyle =
  "h-12 w-full rounded-lg border bg-white px-4 text-ink transition-colors duration-200 placeholder:text-[#686D69] focus:outline-none focus:ring-[3px]";
const fieldOk = "border-line focus:border-primary focus:ring-primary-soft";
const fieldBad = "border-sale focus:border-sale focus:ring-sale/20";

const recipientOptions: { value: "self" | "other"; label: string; hint: string }[] = [
  { value: "self", label: "Mua cho bản thân", hint: "Giao tới địa chỉ mặc định trong tài khoản" },
  { value: "other", label: "Mua tặng người thân", hint: "Nhập tên, số điện thoại và địa chỉ người nhận" },
];

const paymentOptions: { value: PaymentMethod; label: string }[] = [
  { value: "COD", label: "Thanh toán khi nhận hàng (COD)" },
  { value: "BANK_TRANSFER", label: "Chuyển khoản ngân hàng (quét mã QR)" },
];

type Recipient = "self" | "other";

type CheckoutFormProps = {
  lines: CartLine[]; // chỉ các món khách đã tick ở giỏ hàng
  leftInCart: number; // số món chưa tick, vẫn ở lại trong giỏ sau khi đặt hàng
  user: User; // người đang đăng nhập (trang thanh toán bắt buộc đăng nhập)
  onPlaced: (order: Order, addressNotSaved: boolean) => void;
};

// Hồ sơ đã đủ để giao hàng cho chính khách: có số điện thoại và địa chỉ mặc định hợp lệ
function hasDeliveryProfile(user: User): user is User & { address: SavedAddress } {
  return Boolean(isValidPhone(user.phone) && user.address && Object.keys(validateAddress(user.address)).length === 0);
}

// Form giao hàng + tóm tắt đơn hàng. Chỉ hiển thị khi giỏ hàng có sản phẩm.
// Khách chọn "Mua cho bản thân" (dùng địa chỉ mặc định trong tài khoản, không nhập lại)
// hoặc "Mua tặng người thân" (nhập người nhận).
function CheckoutForm({ lines, leftInCart, user, onPlaced }: CheckoutFormProps) {
  const { placeOrder, updateProfile, orders, coupons } = useStore();
  const [recipient, setRecipient] = useState<Recipient>("self");
  // Mỗi lựa chọn giữ form riêng, nên chuyển qua lại không làm mất chữ đã gõ
  const [forms, setForms] = useState<Record<Recipient, CheckoutFields>>({
    self: {
      fullName: user.name,
      phone: user.phone,
      email: user.email,
      address: user.address ?? emptyAddress,
      note: "",
    },
    other: { fullName: "", phone: "", email: user.email, address: emptyAddress, note: "" },
  });
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [payment, setPayment] = useState<PaymentMethod>("COD");
  // Gói quà: miễn phí, kèm lời nhắn in trên thiệp (không bắt buộc)
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  // Lần đầu "Mua cho bản thân" khi hồ sơ chưa có địa chỉ: lưu luôn làm địa chỉ mặc định
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [saveError, setSaveError] = useState(""); // lỗi không thuộc về một ô nào
  // Mã giảm giá: chữ khách gõ, các mã đã áp dụng (tối đa một mã giảm giá + một mã miễn phí vận chuyển) và lỗi của ô mã
  const [couponText, setCouponText] = useState("");
  const [codes, setCodes] = useState<AppliedCodes>({});
  const [couponError, setCouponError] = useState("");

  // Mua cho bản thân với hồ sơ đầy đủ: không có ô nào để nhập, chỉ hiện địa chỉ đã lưu
  const useSavedAddress = recipient === "self" && hasDeliveryProfile(user);
  const values = forms[recipient];

  // Giá lấy từ danh sách sản phẩm hiện tại trong localStorage
  const lineTotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const couponContext = { user, orders, coupons, subtotal: lineTotal };
  // Mã đã áp dụng mà nay không còn hợp lệ (ví dụ Admin vừa tắt mã ở tab khác): tính như chưa có mã và nói rõ ở ô mã
  const priced = applyCodes(codes, couponContext);
  const { subtotal, shippingFee, discount, total } = priced.ok ? priced.totals : calculateTotals(lineTotal);
  const shippingCode = priced.ok ? codes.shippingCoupon : undefined; // mã miễn phí vận chuyển đang thật sự được tính
  const codeError = couponError || (priced.ok ? "" : priced.message);
  // Gợi ý mã CHAOBAN: khách đủ điều kiện (đơn đầu tiên) và chưa có mã giảm giá nào
  const suggestWelcome = !codes.coupon && codeProblem(WELCOME_COUPON.code, couponContext) === null;
  // Mã tặng theo hạng mà khách đã nhận và chưa dùng: hiện sẵn để bấm "Áp dụng" khi chưa có mã giảm giá nào
  const giftCodes = codes.coupon ? [] : loyaltyTiers.filter((tier) => codeProblem(tier.code, couponContext) === null);

  function applyCoupon() {
    const code = normalizeCouponCode(couponText);
    if (!code) {
      setCouponError("Vui lòng nhập mã giảm giá.");
      return;
    }
    if (applyCode(code)) setCouponText("");
  }

  // Kiểm tra rồi áp một mã; trả về true nếu đã áp
  function applyCode(code: string) {
    const slot = codeSlot(code, coupons) === "shipping" ? "shippingCoupon" : "coupon";
    const current = codes[slot];
    const problem = !codeExists(code, coupons)
      ? "Mã giảm giá không đúng."
      : current === code
        ? "Bạn đã áp dụng mã này."
        : current
          ? slot === "coupon"
            ? `Mỗi đơn chỉ dùng một mã giảm giá. Bỏ mã ${current} trước nếu muốn đổi.`
            : `Đơn đã có mã miễn phí vận chuyển ${current}.`
          : codeProblem(code, couponContext);
    setCouponError(problem ?? "");
    if (!problem) setCodes({ ...codes, [slot]: code });
    return !problem;
  }

  // Nút "Áp dụng" ở dòng gợi ý biến mất sau khi bấm: chuyển focus về ô nhập mã để không bị mất
  function applySuggested(code: string) {
    applyCode(code);
    document.getElementById("coupon")?.focus();
  }

  function removeCode(slot: keyof AppliedCodes) {
    setCodes({ ...codes, [slot]: undefined });
    setCouponError("");
  }

  function clearError(field: keyof CheckoutErrors) {
    setSaveError("");
    // Xóa lỗi của ô này ngay khi người dùng sửa nó
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  }

  function handleChange(field: "fullName" | "phone" | "email", value: string) {
    setForms({ ...forms, [recipient]: { ...values, [field]: value } });
    clearError(field);
  }

  function handleAddressChange(field: keyof SavedAddress, value: string) {
    setForms((current) => ({
      ...current,
      [recipient]: { ...current[recipient], address: { ...current[recipient].address, [field]: value } },
    }));
    clearError(field);
  }

  function chooseRecipient(next: Recipient) {
    setRecipient(next);
    setErrors({});
    setSaveError("");
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaveError("");

    // Email luôn là email tài khoản (không có ô email)
    const customer: CheckoutFields =
      useSavedAddress && user.address
        ? { fullName: user.name, phone: user.phone, email: user.email, address: user.address, note }
        : { ...values, email: user.email, note };

    const newErrors = validateCheckout(customer);
    setErrors(newErrors);
    const firstInvalid = checkoutFieldOrder.find((field) => newErrors[field]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    // Lưu đơn hàng vào localStorage. Giỏ hàng chỉ được làm trống nếu đơn đã lưu thành công.
    const result = placeOrder(customer, payment, {
      gift: giftWrap ? { message: giftMessage } : undefined,
      forOther: recipient === "other",
      codes,
    });
    if (!result.ok) {
      setSaveError(result.message);
      return;
    }
    // Lần đầu mua cho bản thân: lưu họ tên, số điện thoại và địa chỉ vào hồ sơ cho những lần sau.
    // Lưu hồ sơ thất bại không làm hỏng đơn đã đặt, nhưng phải nói cho khách biết.
    const keepAddress = recipient === "self" && !useSavedAddress && saveAsDefault;
    onPlaced(result.order, keepAddress && !updateProfile(customer.fullName, customer.phone, customer.address).ok);
  }

  // Một ô nhập chữ có nhãn kèm thông báo lỗi
  function renderField(
    field: "fullName" | "phone" | "email",
    label: string,
    options: { type?: string; autoComplete?: string } = {}
  ) {
    const error = errors[field];
    return (
      <div>
        <label htmlFor={field} className="mb-2 block font-medium text-ink">
          {label}
        </label>
        <input
          id={field}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete}
          value={values[field]}
          maxLength={MAX_LENGTH[field]}
          onChange={(event) => handleChange(field, event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field}-error` : undefined}
          className={`${fieldStyle} ${error ? fieldBad : fieldOk}`}
        />
        {error && (
          <p id={`${field}-error`} className="mt-1.5 text-sm text-sale">
            {error}
          </p>
        )}
      </div>
    );
  }

  const summaryRows = [
    { label: "Tạm tính", value: formatVND(subtotal) },
    {
      label: shippingCode ? `Phí vận chuyển (mã ${shippingCode})` : "Phí vận chuyển",
      value: shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee),
    },
    // Không có mã giảm giá thì không giảm, không hiện dòng này
    ...(discount > 0 ? [{ label: codes.coupon ? `Giảm giá (mã ${codes.coupon})` : "Giảm giá", value: `−${formatVND(discount)}` }] : []),
    ...(giftWrap ? [{ label: "Gói quà & thiệp", value: "Miễn phí" }] : []),
  ];

  return (
    // Cả trang là một <form>: Nội dung (trái) = các ô giao hàng và phương thức thanh toán,
    // Sidebar (phải) = tóm tắt đơn hàng cùng nút "Đặt hàng", luôn nằm trong tầm nhìn khi cuộn.
    <form noValidate onSubmit={handleSubmit}>
      <ContentSidebar
        sidebarLabel="Đơn hàng của bạn"
        sticky
        sidebar={
          <div className="rounded-xl border border-line bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">Đơn hàng của bạn</h2>

            <ul className="mt-4 divide-y divide-line">
              {lines.map((line) => (
                <li key={line.product.id} className="flex justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{line.product.name}</p>
                    <p className="text-sm text-ink-muted">Số lượng: {line.quantity}</p>
                  </div>
                  <span className="whitespace-nowrap font-medium text-ink">{formatVND(line.product.price * line.quantity)}</span>
                </li>
              ))}
            </ul>

            {leftInCart > 0 && (
              <p className="rounded-lg bg-surface px-3 py-2 text-sm text-ink-muted">
                {leftInCart} sản phẩm chưa chọn vẫn ở lại trong giỏ hàng.
              </p>
            )}

            {/* Đã có mã miễn phí vận chuyển thì không cần nhắc "mua thêm để được miễn phí vận chuyển" */}
            {!shippingCode && (
              <div className="mt-2 border-t border-line pt-4">
                <FreeShippingProgress subtotal={subtotal} />
              </div>
            )}

            {/* Mã giảm giá. Enter trong ô này áp dụng mã, KHÔNG gửi đơn hàng. */}
            <div className="mt-4 border-t border-line pt-4">
              <label htmlFor="coupon" className="mb-2 block font-medium text-ink">
                Mã giảm giá
              </label>
              {(["coupon", "shippingCoupon"] as const).map((slot) => {
                const code = codes[slot];
                if (!code) return null;
                return (
                  <div key={slot} className="mb-2 flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-che-soft px-4 py-1">
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{code}</span>: {describeCode(code, coupons)}
                    </p>
                    <button type="button" onClick={() => removeCode(slot)} className="min-h-11 text-sm font-medium text-primary underline underline-offset-4">
                      Bỏ mã
                    </button>
                  </div>
                );
              })}
              {suggestWelcome && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-gold-soft px-4 py-1">
                  <p className="text-sm text-gold-ink">
                    Đơn đầu tiên của bạn? Dùng mã <span className="font-semibold">{WELCOME_COUPON.code}</span> giảm{" "}
                    {formatVND(WELCOME_COUPON.amount)}
                  </p>
                  <button type="button" onClick={() => applySuggested(WELCOME_COUPON.code)} aria-label={`Áp dụng mã ${WELCOME_COUPON.code}`} className="min-h-11 text-sm font-medium text-primary underline underline-offset-4">
                    Áp dụng
                  </button>
                </div>
              )}
              {giftCodes.map((tier) => (
                <div key={tier.code} className="mb-2 flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-gold-soft px-4 py-1">
                  <p className="py-1 text-sm text-gold-ink">
                    Quà hạng {tier.label}: <span className="font-semibold">{tier.code}</span>
                    <span className="block">{describeCoupon(tier.offer)}</span>
                  </p>
                  <button type="button" onClick={() => applySuggested(tier.code)} aria-label={`Áp dụng mã ${tier.code}`} className="min-h-11 text-sm font-medium text-primary underline underline-offset-4">
                    Áp dụng
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  id="coupon"
                  type="text"
                  autoComplete="off"
                  value={couponText}
                  maxLength={30}
                  onChange={(event) => {
                    setCouponText(event.target.value);
                    setCouponError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyCoupon();
                    }
                  }}
                  placeholder="Nhập mã"
                  aria-invalid={codeError ? true : undefined}
                  aria-describedby={codeError ? "coupon-error" : "coupon-hint"}
                  className={`${fieldStyle} min-w-0 flex-1 uppercase placeholder:normal-case ${codeError ? fieldBad : fieldOk}`}
                />
                <button type="button" onClick={applyCoupon} className={`${btnBase} ${btnSecondary} shrink-0`}>
                  Áp dụng
                </button>
              </div>
              {codeError ? (
                <p id="coupon-error" role="alert" className="mt-1.5 text-sm text-sale">
                  {codeError}
                </p>
              ) : (
                <p id="coupon-hint" className="mt-1.5 text-sm text-ink-muted">
                  Mỗi đơn dùng được một mã giảm giá và một mã miễn phí vận chuyển. Xem mã tặng theo hạng ở{" "}
                  <Link href="/tai-khoan/khach-hang-than-thiet" className="font-medium text-primary underline underline-offset-4">
                    Khách hàng thân thiết
                  </Link>
                  .
                </p>
              )}
            </div>

            <dl className="mt-4 space-y-3 border-t border-line pt-4">
              {summaryRows.map((row) => (
                <div key={row.label} className="flex justify-between gap-4">
                  <dt className="min-w-0 text-ink-muted">{row.label}</dt>
                  <dd className="whitespace-nowrap font-medium text-ink">{row.value}</dd>
                </div>
              ))}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line pt-4">
                <dt className="text-lg font-semibold text-ink">Tổng cộng</dt>
                <dd className="whitespace-nowrap text-2xl font-bold text-primary">{formatVND(total)}</dd>
              </div>
            </dl>

            <button type="submit" className={`${btnBase} ${btnPrimary} mt-6 w-full`}>
              Đặt hàng
            </button>

            {Object.values(errors).some(Boolean) && (
              <p role="alert" className="mt-4 text-sm text-sale">
                Vui lòng kiểm tra lại các thông tin được đánh dấu.
              </p>
            )}
            {saveError && (
              <p role="alert" className="mt-4 text-sm text-sale">
                {saveError}
              </p>
            )}
            <Link
              href="/gio-hang"
              className="mt-1 block py-3 text-center text-sm font-medium text-primary underline underline-offset-4"
            >
              Quay lại giỏ hàng
            </Link>
          </div>
        }
      >
        <div className="space-y-8">
          <section aria-labelledby="shipping-title" className="rounded-xl border border-line bg-white p-6">
            <h2 id="shipping-title" className="font-display text-2xl font-semibold text-ink">
              Thông tin giao hàng
            </h2>

            <fieldset className="mt-5">
              <legend className="sr-only">Bạn mua cho ai?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {recipientOptions.map((option) => (
                  <label
                    key={option.value}
                    className="flex cursor-pointer gap-3 rounded-lg border border-line p-4 transition-colors duration-200 hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-primary-soft"
                  >
                    <input
                      type="radio"
                      name="recipient"
                      value={option.value}
                      checked={recipient === option.value}
                      onChange={() => chooseRecipient(option.value)}
                      className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-primary"
                    />
                    <span>
                      <span className="block font-semibold text-ink">{option.label}</span>
                      <span className="block text-sm text-ink-muted">{option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {useSavedAddress && user.address ? (
              // Mua cho bản thân: dùng địa chỉ mặc định trong tài khoản, không bắt nhập lại
              <div className="mt-5 rounded-lg bg-surface p-4">
                <p className="text-sm font-medium text-ink-muted">Giao tới địa chỉ mặc định</p>
                {/* Tên và số điện thoại mỗi thứ một dòng, để màn hẹp không còn dấu ngăn treo cuối dòng */}
                <p className="mt-1 font-semibold text-ink">{keepLastWords(user.name)}</p>
                <p className="font-semibold text-ink">{user.phone}</p>
                <p className="mt-1 text-ink">{formatAddress(user.address)}</p>
                <Link href="/tai-khoan" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4">
                  Đổi địa chỉ mặc định
                </Link>
              </div>
            ) : (
              <>
                {recipient === "self" && (
                  <p className="mt-5 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-ink">
                    Tài khoản của bạn chưa có địa chỉ giao hàng mặc định. Nhập một lần, lần sau không phải nhập lại.
                  </p>
                )}
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {renderField("fullName", recipient === "other" ? "Họ và tên người nhận" : "Họ và tên", { autoComplete: recipient === "other" ? "off" : "name" })}
                  {renderField("phone", recipient === "other" ? "Số điện thoại người nhận" : "Số điện thoại", { type: "tel", autoComplete: recipient === "other" ? "off" : "tel" })}
                  <AddressFields idPrefix="" value={values.address} errors={errors} onChange={handleAddressChange} />
                </div>
                {recipient === "self" && (
                  <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                    <input
                      type="checkbox"
                      checked={saveAsDefault}
                      onChange={(event) => setSaveAsDefault(event.target.checked)}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-primary"
                    />
                    Lưu làm địa chỉ mặc định của tài khoản
                  </label>
                )}
              </>
            )}

            <div className="mt-5">
              <label htmlFor="note" className="mb-2 block font-medium text-ink">
                Ghi chú đơn hàng <span className="font-normal text-ink-muted">(không bắt buộc)</span>
              </label>
              <textarea
                id="note"
                rows={3}
                value={note}
                maxLength={MAX_LENGTH.note}
                onChange={(event) => {
                  setNote(event.target.value);
                  clearError("note");
                }}
                className="w-full rounded-lg border border-line bg-white px-4 py-3 text-ink transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft"
              />
              {errors.note && <p className="mt-1.5 text-sm text-sale">{errors.note}</p>}
            </div>
          </section>

          <fieldset className="m-0 rounded-xl border border-line bg-white p-6">
            <legend className="float-left mb-4 w-full p-0 font-display text-2xl font-semibold text-ink">
              Phương thức thanh toán
            </legend>
            <div className="clear-both space-y-1">
              {paymentOptions.map((option) => (
                <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                  <input
                    type="radio"
                    name="payment"
                    value={option.value}
                    checked={payment === option.value}
                    onChange={() => setPayment(option.value)}
                    className="h-5 w-5 shrink-0 cursor-pointer accent-primary"
                  />
                  {option.label}
                </label>
              ))}
              {payment === "BANK_TRANSFER" && (
                <p className="pl-8 text-sm text-ink-muted">
                  {total > 0
                    ? "Đặt hàng xong, bạn sẽ thấy mã QR có sẵn số tiền và nội dung chuyển khoản (mã đơn)."
                    : "Tổng cộng 0₫ nên đơn này không cần chuyển khoản."}
                </p>
              )}
            </div>
          </fieldset>

          <section aria-labelledby="gift-title" className="rounded-xl border border-line bg-white p-6">
            <h2 id="gift-title" className="font-display text-2xl font-semibold text-ink">
              Gói quà tặng
            </h2>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-ink">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(event) => setGiftWrap(event.target.checked)}
                className="h-5 w-5 shrink-0 cursor-pointer accent-primary"
              />
              <span>
                Gói quà và kèm thiệp <span className="font-semibold text-che">(miễn phí)</span>
              </span>
            </label>
            {giftWrap && (
              <div className="mt-3">
                <label htmlFor="giftMessage" className="mb-2 block font-medium text-ink">
                  Lời nhắn trên thiệp <span className="font-normal text-ink-muted">(không bắt buộc)</span>
                </label>
                <textarea
                  id="giftMessage"
                  rows={3}
                  value={giftMessage}
                  maxLength={200}
                  onChange={(event) => setGiftMessage(event.target.value)}
                  placeholder="Ví dụ: Chúc mẹ năm mới mạnh khỏe!"
                  className="w-full rounded-lg border border-line bg-white px-4 py-3 text-ink transition-colors duration-200 placeholder:text-[#686D69] focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft"
                />
                <p className="mt-1 text-right text-sm text-ink-muted">{giftMessage.length}/200</p>
              </div>
            )}
          </section>
        </div>
      </ContentSidebar>
    </form>
  );
}

export default function CheckoutView() {
  const { isReady, cart, products, currentUser } = useStore();
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [addressNotSaved, setAddressNotSaved] = useState(false); // đơn đã đặt nhưng chưa lưu được địa chỉ mặc định

  // Chờ localStorage, nếu không thông báo giỏ trống sẽ nháy lên mỗi lần tải trang.
  // Chưa đăng nhập: RequireLogin (ở trang) đang chuyển khách tới /dang-nhap, nên cũng chỉ hiện thông báo chờ.
  if (!isReady || !currentUser) return <LoadingState text="Đang tải giỏ hàng…" />;

  // Đơn đã lưu và giỏ đã trống: hiện mã đơn hàng thay vì "Giỏ hàng của bạn đang trống"
  if (placedOrder) {
    return (
      <div role="status" className="rounded-xl border border-line bg-surface px-6 py-16 text-center">
        <p className="font-display text-2xl font-semibold text-ink">Đặt hàng thành công!</p>
        <p className="mt-3 text-ink-muted">Cảm ơn bạn đã mua sắm tại Đặc sản 3 Miền.</p>
        <p className="mt-5 text-ink-muted">
          Mã đơn hàng: <span className="font-semibold text-ink">{placedOrder.code}</span>
        </p>
        <p className="mt-1 text-ink-muted">
          Tổng cộng: <span className="text-lg font-bold text-primary">{formatVND(placedOrder.total)}</span>
        </p>
        {addressNotSaved && (
          <p role="alert" className="mx-auto mt-4 max-w-[34rem] rounded-lg bg-gold-soft px-4 py-3 text-sm font-medium text-gold-ink">
            Đơn đã đặt xong, nhưng chưa lưu được địa chỉ mặc định. Bạn có thể lưu lại ở{" "}
            <Link href="/tai-khoan" className="whitespace-nowrap underline underline-offset-4">
              trang Tài khoản
            </Link>
            .
          </p>
        )}
        {paymentStatusOf(placedOrder) === "UNPAID" && (
          <div className="mx-auto mt-6 max-w-[40rem]">
            <BankTransferQR orderCode={placedOrder.code} amount={placedOrder.total} />
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/san-pham" className={`${btnBase} ${btnPrimary}`}>
            Tiếp tục mua sắm
          </Link>
          <Link href="/tai-khoan/lich-su-mua-hang" className={`${btnBase} ${btnSecondary}`}>
            Xem lịch sử mua hàng
          </Link>
        </div>
      </div>
    );
  }

  const allLines = getCartLines(cart, products);
  const lines = selectedLines(allLines); // chỉ các món đã tick ở giỏ hàng

  if (allLines.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface px-6 py-16 text-center">
        <p className="font-display text-2xl font-semibold text-ink">Giỏ hàng của bạn đang trống</p>
        <Link href="/san-pham" className={`${btnBase} ${btnPrimary} mt-6`}>
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  // Có hàng trong giỏ nhưng chưa tick món nào: quay lại giỏ để chọn
  if (lines.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface px-6 py-16 text-center">
        <p className="font-display text-2xl font-semibold text-ink">Bạn chưa chọn sản phẩm nào để mua</p>
        <p className="mt-2 text-ink-muted">Hãy tick chọn các sản phẩm muốn thanh toán ở trang giỏ hàng.</p>
        <Link href="/gio-hang" className={`${btnBase} ${btnPrimary} mt-6`}>
          Về giỏ hàng để chọn
        </Link>
      </div>
    );
  }

  // Thông báo thành công thay thế form (dài): cuộn lên để nhìn thấy nó, cả trên điện thoại
  function handlePlaced(order: Order, notSaved: boolean) {
    setPlacedOrder(order);
    setAddressNotSaved(notSaved);
    window.scrollTo({ top: 0 });
  }

  return <CheckoutForm lines={lines} leftInCart={allLines.length - lines.length} user={currentUser} onPlaced={handlePlaced} />;
}
