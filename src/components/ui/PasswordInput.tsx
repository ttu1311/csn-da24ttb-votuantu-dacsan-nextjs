"use client";

import { useRef, useState, type ComponentProps } from "react";
import Icon from "@/components/ui/Icon";

// Ô mật khẩu có nút con mắt ở cuối ô (dùng cho mọi ô mật khẩu: đăng nhập, đăng ký, đổi mật khẩu, quản trị).
// Nhận mọi thuộc tính của <input> (id, value, onChange, autoComplete, ref, className…) trừ type.
// className là kiểu của ô nhập; component tự chừa chỗ bên phải cho nút.
// - Nút chỉ hiện khi ô đã có ký tự; ô trống lại (đăng nhập sai, đổi mật khẩu xong…) thì mật khẩu trở về dạng ẩn.
// - Rời trang thì state mất theo, mật khẩu lần sau cũng ẩn.
export default function PasswordInput({
  className = "",
  value,
  ref,
  ...props
}: Omit<ComponentProps<"input">, "type" | "value"> & { value: string }) {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Ô đã trống thì quay về dạng ẩn (đặt state ngay lúc render là cách React khuyên dùng cho trường hợp này)
  if (value === "" && visible) setVisible(false);

  function setRefs(node: HTMLInputElement | null) {
    inputRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    setVisible((current) => !current);
    // Bấm chuột / chạm: con trỏ ở lại trong ô (không cuộn trang). Bàn phím (Enter/Space, detail = 0): để tiêu điểm ở nút.
    if (event.detail > 0) inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="relative">
      <input {...props} ref={setRefs} value={value} type={visible ? "text" : "password"} className={`${className} pr-12`} />
      {value !== "" && (
        <button
          type="button"
          onClick={toggle}
          // Không để nút cướp tiêu điểm khỏi ô khi bấm chuột (giữ nguyên vị trí con trỏ)
          onMouseDown={(event) => event.preventDefault()}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute inset-y-px right-px flex w-11 items-center justify-center rounded-r-lg text-ink-muted transition-colors duration-200 hover:text-ink focus-visible:text-ink"
        >
          <Icon name={visible ? "eye-off" : "eye"} />
        </button>
      )}
    </div>
  );
}
