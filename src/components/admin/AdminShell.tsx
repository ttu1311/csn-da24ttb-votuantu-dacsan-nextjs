"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminNav from "@/components/admin/AdminNav";
import Icon from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import Logo from "@/components/brand/Logo";
import { ADMIN_LOGIN_PATH } from "@/lib/adminConstants";

// Khung của mọi trang /admin: menu bên + thanh trên + nội dung, và nút "Đăng xuất".
// "Đăng xuất" có hai chỗ nhưng chỉ một chỗ hiện tại mỗi cỡ màn hình: ở cuối menu bên từ lg, ở thanh trên dưới lg (menu lúc đó là hàng ngang).
// Lớp bảo vệ CHÍNH nằm ở server: src/proxy.ts không gửi trang /admin khi không có cookie phiên quản trị hợp lệ.
// Ở đây chỉ kiểm tra lại (phiên có thể vừa hết hạn trong lúc đang dùng): không hợp lệ thì về trang đăng nhập quản trị.
// Cho tới khi localStorage được đọc xong và phiên được xác nhận, chỉ hiện "Đang tải…", nên nội dung Admin không bị nháy lên.
// PHẠM VI: bảo vệ LỐI VÀO giao diện admin. Dữ liệu cửa hàng vẫn ở localStorage của từng trình duyệt và KHÔNG được bảo vệ.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { isReady, refreshAdminSession, adminLogout } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [sessionOk, setSessionOk] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    void refreshAdminSession().then((ok) => {
      if (!active) return;
      if (ok) setSessionOk(true);
      else router.replace(`${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(pathname)}`);
    });
    return () => {
      active = false;
    };
  }, [refreshAdminSession, pathname, router]);

  async function logout() {
    setLoggingOut(true);
    if (!(await adminLogout())) setLoggingOut(false); // chưa đăng xuất được (đã báo ở góc màn hình): mở lại nút
  }

  if (!isReady || !sessionOk) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p role="status" className="text-ink-muted">
          Đang tải…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <Link
          href="/admin"
          aria-label="Đặc sản 3 Miền — Quản trị"
          className="flex h-16 items-center whitespace-nowrap px-5"
        >
          <Logo size="sm" label="Đặc sản 3 Miền — Quản trị" />
        </Link>
        <AdminNav />

        {/* Cuối menu bên (chỉ từ lg): người đang đăng nhập, về cửa hàng (tab mới) và đăng xuất */}
        <div className="hidden border-t border-line p-4 lg:block">
          <p className="px-2 text-sm text-ink-muted">
            Đang đăng nhập: <span className="font-semibold text-ink">Quản trị viên</span>
          </p>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex min-h-12 items-center gap-3 rounded-lg px-2 font-medium text-ink-muted transition-colors duration-200 hover:bg-surface hover:text-ink"
          >
            <Icon name="external" size={20} />
            Xem cửa hàng
            <span className="sr-only">(mở trong tab mới)</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="mt-1 flex min-h-12 w-full items-center gap-3 rounded-lg border border-line px-2 font-semibold text-ink transition-colors duration-200 hover:bg-surface hover:text-sale disabled:opacity-60"
          >
            <Icon name="logout" size={20} />
            {loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-line bg-white px-4 md:px-6">
          <span className="whitespace-nowrap font-semibold text-ink">Quản trị hệ thống</span>
          <span className="flex min-w-0 items-center gap-3 text-sm text-ink-muted lg:hidden">
            <span className="hidden truncate sm:inline">Quản trị viên</span>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Xem cửa hàng"
              title="Xem cửa hàng"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-surface"
            >
              <Icon name="external" size={20} />
            </Link>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3 font-semibold text-ink transition-colors duration-200 hover:bg-surface hover:text-sale disabled:opacity-60"
            >
              {loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
            </button>
          </span>
        </header>
        <main id="main-content" className="p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
