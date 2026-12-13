import { hasPassword } from "@/lib/password";

export type AccountLink = {
  href: string;
  label: string; // vừa là tên trong menu, vừa là tiêu đề lớn của trang (AccountShell)
  needsPassword?: boolean; // chỉ tài khoản có mật khẩu mới thấy và vào được trang này (tài khoản Google không có: xem accountLinksFor)
  narrow?: boolean; // trang chỉ có một form ngắn: khung hẹp, căn giữa trang (xem AccountShell). Không có = dùng hết chiều rộng trang
};

// Các trang con của tài khoản, theo đúng thứ tự trong menu xổ xuống ở header (AccountMenu): đó là cách DUY NHẤT để chuyển
// giữa các mục và đăng xuất, trang tài khoản không còn menu riêng. "Đăng xuất" không phải một trang nên không nằm ở đây.
export const accountLinks: readonly AccountLink[] = [
  { href: "/tai-khoan", label: "Thông tin cá nhân" },
  { href: "/tai-khoan/lich-su-mua-hang", label: "Lịch sử mua hàng" },
  { href: "/tai-khoan/yeu-thich", label: "Sản phẩm yêu thích" },
  { href: "/tai-khoan/khach-hang-than-thiet", label: "Khách hàng thân thiết" },
  { href: "/tai-khoan/doi-mat-khau", label: "Đổi mật khẩu", needsPassword: true, narrow: true },
];

// Các trang mà người này thấy trong menu: tài khoản Google (không có mật khẩu) không có "Đổi mật khẩu".
export function accountLinksFor(user: { password?: string }) {
  return accountLinks.filter((link) => !link.needsPassword || hasPassword(user));
}
