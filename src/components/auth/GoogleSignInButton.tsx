"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { GoogleProfile } from "@/types";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleIdentity = {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};

const googleIdentity = () => (window as { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id;

// Google yêu cầu chỉ gọi initialize MỘT lần mỗi lần tải trang, nên callback chuyển tiếp tới nút đang hiện
let initialized = false;
let handleCredential: (credential: string) => void = () => {};

// Nút "Đăng nhập bằng Google" (Google Identity Services) ở trang đăng nhập. ID token được gửi lên
// /api/auth/google để kiểm tra, rồi loginWithGoogle đăng nhập hoặc tạo tài khoản. Không cần CAPTCHA.
// Chưa đặt NEXT_PUBLIC_GOOGLE_CLIENT_ID thì không hiện gì.
export default function GoogleSignInButton({ remember }: { remember: boolean }) {
  const { loginWithGoogle } = useStore();
  const [error, setError] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    handleCredential = async (credential) => {
      setError("");
      try {
        const response = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential }),
        });
        const data = (await response.json()) as GoogleProfile & { message?: string };
        if (!response.ok) return setError(data.message ?? "Đăng nhập Google không thành công.");
        const result = loginWithGoogle(data, remember);
        if (!result.ok) setError(result.message);
      } catch {
        setError("Không kết nối được máy chủ. Vui lòng thử lại.");
      }
    };
  });

  if (!CLIENT_ID) return null;

  function render() {
    const google = googleIdentity();
    const box = boxRef.current;
    if (!google || !box || !CLIENT_ID) return;
    if (!initialized) {
      google.initialize({ client_id: CLIENT_ID, callback: (response) => handleCredential(response.credential) });
      initialized = true;
    }
    // Google vẽ nút rộng tối đa 400px. Cỡ "medium" để nút không tự đổi thành "Đăng nhập với tên …" kèm email
    // (Google chỉ cá nhân hóa nút cỡ "large"): https://developers.google.com/identity/gsi/web/guides/personalized-button
    google.renderButton(box, { type: "standard", theme: "outline", size: "medium", text: "signin_with", logo_alignment: "center", locale: "vi", width: Math.min(400, box.offsetWidth) });
  }

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">hoặc</p>
      {/* onReady chạy lại mỗi lần nút được dựng, kể cả khi script đã tải từ trước */}
      <Script src="https://accounts.google.com/gsi/client" onReady={render} />
      <div ref={boxRef} className="flex min-h-11 justify-center" />
      {error && (
        <p role="alert" className="text-sm text-sale">
          {error}
        </p>
      )}
    </div>
  );
}
