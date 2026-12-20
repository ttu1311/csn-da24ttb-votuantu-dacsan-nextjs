"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { accountLinks } from "@/components/account/accountLinks";
import RequireLogin from "@/components/auth/RequireLogin";
import LoadingState from "@/components/ui/LoadingState";
import { useStore } from "@/context/StoreContext";
import { hasPassword } from "@/lib/password";

export default function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isReady, currentUser } = useStore();
  const current = accountLinks.find((link) => link.href === pathname);
  const narrow = current?.narrow;
  // Trang chỉ dành cho tài khoản có mật khẩu (Đổi mật khẩu) mà người đang đăng nhập bằng Google: về trang thông tin cá nhân, không báo gì
  const redirectToProfile = Boolean(isReady && currentUser && current?.needsPassword && !hasPassword(currentUser));

  useEffect(() => {
    if (redirectToProfile) router.replace("/tai-khoan");
  }, [redirectToProfile, router]);

  if (redirectToProfile) return <LoadingState />;

  return (
    <>
      <div className={narrow ? "text-center" : undefined}>
        <p className="mb-2 text-sm font-semibold text-ink-muted">Tài khoản của tôi</p>
        <h1 className="mb-8 font-display text-3xl font-semibold leading-tight text-ink md:text-title">
          {current?.label ?? "Tài khoản của tôi"}
        </h1>
      </div>
      <RequireLogin>{narrow ? <div className="mx-auto max-w-xl">{children}</div> : children}</RequireLogin>
    </>
  );
}
