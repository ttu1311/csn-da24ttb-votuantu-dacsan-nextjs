// Các kiểu dữ liệu của Đặc sản 3 Miền.
// Mọi danh sách bên dưới đều được lưu trong localStorage của trình duyệt (xem src/lib/storage.ts).

export type Region = "bac" | "trung" | "nam";

export interface Product {
  id: string; // ví dụ "tra-thai-nguyen", dùng trong URL /san-pham/tra-thai-nguyen. Không bao giờ đổi.
  name: string;
  shortDescription: string; // hiển thị cạnh giá ở trang chi tiết
  description: string; // các đoạn văn cách nhau bằng một dòng trống
  price: number; // tính bằng VND (số nguyên)
  oldPrice?: number; // tùy chọn: hiện giá gạch ngang và phần giảm giá
  image: string; // đường dẫn trong /public, ví dụ "/images/p-o-mai.jpg"
  region: Region;
  brand: string;
  origin: string; // nơi sản xuất
  pack: string; // ví dụ "Gói 200g"
  stock: number; // số lượng còn trong kho. Đặt hàng thì giảm; 0 = "Hết hàng" (không thêm vào giỏ được)
  occasions?: string[]; // id các "dịp tặng" (src/data/occasions.ts), ví dụ ["qua-tet", "an-vat"]
  story?: ProductStory; // "Câu chuyện sản phẩm" ở trang chi tiết
  createdAt: string; // ngày ISO, dùng cho cách sắp xếp "Mới nhất"
  // Ngày ISO quản trị viên thêm sản phẩm ở trang quản trị, chỉ dùng cho nhãn "Mới" (productBadges). Không có hoặc null = không bao giờ
  // là "Mới": sản phẩm mẫu (kể cả các đợt seedBatches) và sản phẩm đã lưu trước khi có trường này.
  addedAt?: string | null;
}

// Hướng dẫn dùng sản phẩm, hiện ở trang chi tiết. Mục nào trống thì không hiện.
export interface ProductStory {
  enjoy: string; // Cách thưởng thức
  storage: string; // Bảo quản
  season?: string; // Mùa ngon nhất (chỉ ghi khi món đó có mùa rõ ràng)
}

// Loại thương hiệu, để khách biết "thương hiệu" này thực chất là gì.
// "Đặc sản địa phương": sản vật nổi tiếng của một vùng, không phải làng nghề và chưa có chỉ dẫn địa lý được kiểm chứng.
// "Chỉ dẫn địa lý" chỉ dùng khi phạm vi được cấp có gồm đúng loại hàng đang bán (ví dụ cấp cho quả tươi thì hàng sấy không tính).
export type BrandKind = "Thương hiệu" | "Nhãn hiệu tập thể" | "Nhãn hiệu chứng nhận" | "Chỉ dẫn địa lý" | "Nghề truyền thống" | "Đặc sản địa phương";

// Thông tin về một thương hiệu (xem src/data/brands.ts). Sản phẩm chỉ giữ TÊN thương hiệu (Product.brand).
export interface Brand {
  name: string; // trùng với Product.brand
  kind: BrandKind;
  place: string; // nơi gắn với thương hiệu, ví dụ "Năm Căn, Cà Mau"
  about: string; // vài câu giới thiệu
}

// Tài khoản KHÁCH HÀNG (lưu trong localStorage). Không có vai trò: quản trị viên không phải một tài khoản ở đây,
// mà đăng nhập riêng ở /dang-nhap-quan-tri, mật khẩu kiểm tra ở server (xem src/lib/adminSession.ts).
// Bản ghi lưu từ phiên bản cũ có trường "role" đã được bỏ đi (removeLegacyAdminAccount trong src/lib/storage.ts).
export interface User {
  id: string;
  name: string;
  email: string; // luôn lưu bằng chữ thường, duy nhất
  phone: string; // "" khi chưa biết
  // Không có ở tài khoản tạo bằng "Đăng nhập với Google" (không đăng nhập bằng mật khẩu được).
  // CHỮ THƯỜNG, có chủ đích: tài khoản chỉ nằm trong trình duyệt (không lưu ở server), nên mật khẩu vốn không thể được bảo vệ.
  // Xem src/lib/password.ts và "Demo accounts and passwords" trong README.md. Đừng bao giờ dùng mật khẩu thật ở đây.
  password?: string;
  googleSub?: string; // mã định danh tài khoản Google đã liên kết (claim `sub`)
  picture?: string; // ảnh đại diện Google (chưa hiển thị ở đâu)
  address?: SavedAddress; // địa chỉ giao hàng mặc định ("Mua cho bản thân" ở trang thanh toán). Không có = chưa lưu.
  createdAt: string; // ngày ISO
}

// Địa chỉ 2 cấp sau sáp nhập: Tỉnh/Thành phố → Xã/Phường/Đặc khu, cộng số nhà, đường
export interface SavedAddress {
  province: string; // một trong src/data/provinces.ts
  ward: string; // Xã / Phường / Đặc khu
  street: string; // số nhà, tên đường, thôn/ấp
}

// Giỏ hàng chỉ lưu sản phẩm nào và bao nhiêu. Tên, giá và ảnh lấy từ danh sách sản phẩm.
export interface CartItem {
  productId: string;
  quantity: number;
  // Ô tick ở trang giỏ hàng: chỉ các món đã chọn mới được thanh toán, món chưa chọn ở lại trong giỏ.
  // Không có trường này (giỏ lưu từ trước) = đã chọn, để giỏ cũ vẫn thanh toán như trước.
  selected?: boolean;
}

// CANCELLED = "Đã hủy": chỉ hủy được đơn CHƯA GIAO (Chờ xác nhận / Đã xác nhận); hàng được trả lại kho
export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPING" | "COMPLETED" | "CANCELLED";

export type PaymentMethod = "COD" | "BANK_TRANSFER";

// Thông tin Google đã được server kiểm tra (/api/auth/google)
export type GoogleProfile = { sub: string; email: string; name: string; picture: string };

// Chỉ đơn chuyển khoản mới có: UNPAID = "Chờ thanh toán", PARTIAL = "Thanh toán một phần", PAID = "Đã thanh toán".
// Webhook SePay báo tiền về (src/lib/payments.ts); Admin vẫn xác nhận tay được.
export type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID";

// Một lần chuyển khoản nhận được: id giao dịch SePay, số tiền (VND), thời gian ISO
export type PaymentTransfer = { id: number; amount: number; at: string };

// Bản sao của sản phẩm tại thời điểm mua,
// để thay đổi sản phẩm về sau (tên, giá) không bao giờ làm đổi một đơn hàng cũ.
export interface OrderItem {
  productId: string;
  name: string;
  price: number; // đơn giá tại thời điểm mua
  quantity: number;
}

export interface Order {
  code: string; // "TT-000001": duy nhất, hiển thị cho khách hàng
  userId: string | null; // null = đơn đặt trước khi bắt buộc đăng nhập (khách vãng lai), hoặc tài khoản đặt đơn đã bị xóa
  customerName: string;
  phone: string;
  email: string;
  province: string;
  district?: string; // CHỈ có ở đơn cũ (trước khi bỏ cấp Quận/Huyện); đơn mới không có
  ward: string; // Xã / Phường / Đặc khu
  address: string; // số nhà, tên đường
  note: string; // "" khi khách không viết gì
  forOther?: boolean; // true = khách đã đăng nhập mua tặng người thân: họ tên, số điện thoại, địa chỉ là của người nhận
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus; // chỉ có ở đơn chuyển khoản (đơn chuyển khoản cũ không có = chưa thanh toán)
  paidAt?: string; // ngày ISO đủ tiền (webhook), hoặc ngày Admin xác nhận đã nhận tiền
  paymentRef?: string; // nội dung chuyển khoản riêng của đơn (đơn cũ không có: nội dung là mã đơn, chỉ xác nhận tay)
  amountPaid?: number; // tổng tiền nhận được qua webhook
  transfers?: PaymentTransfer[]; // từng lần chuyển, không trùng id
  status: OrderStatus;
  cancelledByCustomer?: true; // khách tự hủy khi đơn còn "Chờ xác nhận" (không có = Admin hủy, hoặc đơn chưa hủy)
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  coupon?: string; // mã giảm giá đã dùng (ví dụ "HANGBAC", "CHAOBAN"; đơn cũ có thể lưu mã đã ngừng "HANHTRINH50" / "HOCHIEU50", xem src/lib/coupons.ts); không có = không dùng mã (đơn cũ: giảm cố định 20.000₫)
  shippingCoupon?: string; // mã miễn phí vận chuyển đã dùng (khi đó shippingFee = 0)
  total: number;
  // Có = khách chọn gói quà (miễn phí) khi thanh toán; `message` là lời nhắn in trên thiệp ("" = thiệp trống).
  // Không có ở đơn cũ và đơn không gói quà.
  gift?: { message: string };
  createdAt: string; // ngày ISO
}

// Mã giảm giá do chủ cửa hàng tạo ở /admin/ma-giam-gia (mã hệ thống CHAOBAN và mã tặng theo hạng thì cố định trong code, không nằm ở đây).
// PERCENT: giảm value% tạm tính; AMOUNT: giảm value đồng; FREE_SHIPPING: miễn phí vận chuyển (value = 0).
export type CouponKind = "PERCENT" | "AMOUNT" | "FREE_SHIPPING";

export interface Coupon {
  code: string; // chữ in hoa và số, không dấu cách, ví dụ "TET2027"
  kind: CouponKind;
  value: number;
  maxDiscount?: number; // chỉ mã PERCENT: giảm tối đa (VND)
  minSubtotal?: number; // tạm tính tối thiểu (VND)
  usageLimit?: number; // tổng số lượt dùng của mọi khách; không có = không giới hạn
  active: boolean; // Admin tạm tắt mã mà không cần xóa
  createdAt: string; // ngày ISO
}

// Đánh giá của một khách đã NHẬN hàng (có đơn "Hoàn thành" chứa sản phẩm đó). Mỗi khách một đánh giá cho mỗi sản phẩm.
export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string; // tên lúc viết đánh giá
  rating: number; // 1–5 sao
  comment: string;
  createdAt: string; // ngày ISO
}
