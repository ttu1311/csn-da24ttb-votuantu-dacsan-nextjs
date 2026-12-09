"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import AccountMenu from "@/components/layout/AccountMenu";
import { FestiveGuestIcon } from "@/components/season/FestiveAccount";
import Icon from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import { useSeason } from "@/hooks/useSeason";
import { getCartLines } from "@/lib/cart";
import { loyaltyStatus } from "@/lib/loyalty";
import { endSignOut } from "@/lib/signOut";

const iconButton =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-surface";

// Biểu tượng tài khoản + biểu tượng giỏ hàng ở bên phải header.
// Chúng cần người dùng đang đăng nhập và giỏ hàng, vốn nằm trong trình duyệt, nên đây là client component.
export default function HeaderActions() {
  const { isReady, currentUser, cart, products, orders } = useStore();
  const pathname = usePathname();
  const festive = useSeason() === "christmas";

  // Đăng xuất chủ động xong khi đường dẫn đã thực sự là "/": tắt cờ để RequireLogin lại làm việc bình thường (src/lib/signOut.ts).
  // Header luôn có mặt ở mọi trang cửa hàng nên đây là chỗ theo dõi đường dẫn.
  useEffect(() => {
    if (pathname === "/") endSignOut();
  }, [pathname]);

  // Chỉ đếm các sản phẩm vẫn còn tồn tại
  const cartCount = getCartLines(cart, products).reduce((sum, line) => sum + line.quantity, 0);
  // Ẩn khi giỏ trống, và cho tới khi giỏ đã lưu được tải xong (tránh hiện sai huy hiệu ở lần vẽ đầu tiên)
  const showBadge = isReady && cartCount > 0;

  return (
    <div className="ml-auto flex items-center gap-2 max-[359px]:gap-0.5 lg:ml-0">
      {/* Đã đăng nhập: biểu tượng tài khoản kèm TÊN, để khách và Admin biết mình đang đăng nhập; bấm vào xổ xuống menu tài khoản
          (AccountMenu). Chưa đăng nhập: chỉ có biểu tượng, bấm vào mở trang đăng nhập (mùa Giáng sinh biểu tượng đội mũ;
          chờ isReady để khách đã đăng nhập không thấy mũ này chớp lên lúc đang tải). */}
      {isReady && currentUser ? (
        <AccountMenu name={currentUser.name} loyalty={loyaltyStatus(orders, currentUser.id)} />
      ) : (
        <Link href="/dang-nhap" aria-label="Đăng nhập" className={iconButton}>
          {isReady && festive ? <FestiveGuestIcon /> : <Icon name="user" size={24} />}
        </Link>
      )}
      <Link
        href="/gio-hang"
        aria-label={showBadge ? `Giỏ hàng, ${cartCount} sản phẩm` : "Giỏ hàng"}
        className={iconButton}
      >
        <Icon name="bag" size={24} />
        {showBadge && (
          // key: số đổi thì huy hiệu nảy lên một lần, để khách thấy hàng vừa vào giỏ
          <span
            key={cartCount}
            aria-hidden="true"
            className="absolute right-0 top-0.5 h-5 min-w-5 animate-cart-pop rounded-full bg-primary px-1 text-center text-xs font-semibold leading-5 text-white"
          >
            {cartCount}
          </span>
        )}
      </Link>
    </div>
  );
}
