"use client";

// Dữ liệu của toàn bộ website: sản phẩm, người dùng, đơn hàng, giỏ hàng và người đang đăng nhập.
//
// Cách hoạt động:
// 1. Trên server và ở lần render đầu tiên trong trình duyệt, `isReady` là false và mọi danh sách đều rỗng.
//    Các trang hiện trạng thái đang tải, nên HTML từ server và lần render đầu ở trình duyệt giống hệt nhau (không lỗi hydration).
// 2. Sau lần render đầu (useEffect), ta điền các khóa localStorage còn thiếu bằng dữ liệu mặc định,
//    đọc mọi thứ từ localStorage, rồi đặt `isReady` thành true.
// 3. Mỗi thao tác bên dưới đều LƯU danh sách mới vào localStorage trước, rồi mới cập nhật state React.
//    Nếu trình duyệt từ chối lưu, state không đổi và thao tác trả về một thông báo lỗi.
//
// Dữ liệu cửa hàng chỉ ở trình duyệt, và các kiểm tra "bảo mật" chỉ dành cho bản demo. Server chỉ làm vài việc nhỏ:
// CAPTCHA, đăng nhập quản trị, nhận webhook chuyển khoản và kiểm tra đăng nhập Google.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import CartToast, { type Toast } from "@/components/ui/CartToast";
import StorageNotice from "@/components/ui/StorageNotice";
import { ADMIN_LOGIN_PATH, hasAdminHint } from "@/lib/adminConstants";
import { MAX_QUANTITY, cleanQuantity, getCartLines, maxOrderable, selectedLines } from "@/lib/cart";
import { applyCodes, isSystemCode, type AppliedCodes } from "@/lib/coupons";
import { customerCanCancel, formatOrderCode, isNotShipped, orderNumberFromCode, orderStatusProblem, samePhone, type CheckoutFields } from "@/lib/orders";
import { hasPassword, isSamePassword } from "@/lib/password";
import { applyTransfers, makePaymentRef } from "@/lib/payments";
import { createProductId, editedProduct, type ProductInput } from "@/lib/products";
import {
  STORAGE_KEYS,
  canSaveData,
  clearCurrentUserId,
  createId,
  initializeStorage,
  loadStoredData,
  readJSON,
  saveAll,
  saveCurrentUserId,
  writeJSON,
  type SaveStep,
} from "@/lib/storage";
import { normalizeEmail, normalizePhone, type RegisterValues } from "@/lib/validation";
import { MAX_COMMENT_LENGTH, reviewEligibility } from "@/lib/reviews";
import { cleanAddress, validateAddress } from "@/lib/address";
import type { CartItem, Coupon, GoogleProfile, SavedAddress, Order, OrderItem, OrderStatus, PaymentMethod, PaymentTransfer, Product, Review, User } from "@/types";

// Kết quả mà mọi thao tác trả về. `field` cho biết thông báo thuộc về ô nhập nào (nếu có).
export type ActionResult = { ok: true } | { ok: false; message: string; field?: string };

export type PlaceOrderOptions = { gift?: { message: string }; forOther?: boolean; codes?: AppliedCodes };

export type PlaceOrderResult = { ok: true; order: Order } | { ok: false; message: string };

const OK: ActionResult = { ok: true };
const CART_LINK = { href: "/gio-hang", label: "Xem giỏ" };

function fail(message: string, field?: string): ActionResult {
  return { ok: false, message, field };
}

const SAVE_ERROR = "Không thể lưu dữ liệu vào trình duyệt. Vui lòng thử lại.";
const NO_PERMISSION = "Bạn không có quyền thực hiện thao tác này.";
const WRONG_LOGIN = "Email hoặc mật khẩu không đúng";

type StoreValue = {
  isReady: boolean; // false cho tới khi dữ liệu được đọc xong từ localStorage
  products: Product[];
  users: User[];
  orders: Order[];
  cart: CartItem[];
  reviews: Review[];
  coupons: Coupon[]; // mã giảm giá chủ cửa hàng đã tạo
  productViews: Record<string, number>; // id sản phẩm -> số lần trang chi tiết được mở (trên trình duyệt này)
  wishlist: string[]; // id các sản phẩm yêu thích của người đang đăng nhập (rỗng khi chưa đăng nhập)
  currentUser: User | null;

  // Quản trị viên KHÔNG phải một tài khoản trong localStorage: "là admin" nghĩa là trình duyệt có cookie phiên quản trị hợp lệ,
  // do server cấp ở /dang-nhap-quan-tri và kiểm tra qua /api/admin/session (xem src/lib/adminSession.ts).
  // isAdmin chỉ để giao diện và các lớp chặn trong file này; quyền vào /admin do src/proxy.ts kiểm tra ở server.
  // Dữ liệu cửa hàng vẫn ở localStorage nên KHÔNG được bảo vệ: các lớp chặn !isAdmin bên dưới chỉ là lớp phụ cho giao diện.
  isAdmin: boolean;
  refreshAdminSession: () => Promise<boolean>; // hỏi lại server; trả về true nếu phiên quản trị còn hợp lệ
  // Đăng xuất QUẢN TRỊ: server xóa cookie phiên, rồi tải lại trang đăng nhập quản trị. Không đụng tới tài khoản khách (logout).
  // false = server chưa xóa được phiên (mất mạng, lỗi): vẫn đang đăng nhập, đã báo ở góc màn hình.
  adminLogout: () => Promise<boolean>;

  // Thêm / bỏ một sản phẩm khỏi danh sách yêu thích. Cần đăng nhập: chưa đăng nhập thì trả về lỗi với field "login".
  toggleWishlist: (productId: string) => ActionResult;

  // Một lần mở trang chi tiết sản phẩm (dùng để xếp "Sản phẩm bán chạy" khi chưa bán được)
  recordView: (productId: string) => void;

  // Sản phẩm (Admin)
  addProduct: (input: ProductInput) => ActionResult;
  // keepStock: Admin không sửa ô tồn kho, giữ số hiện tại trong kho
  updateProduct: (id: string, input: ProductInput, options?: { keepStock?: boolean }) => ActionResult;
  deleteProduct: (id: string) => ActionResult;

  // Giỏ hàng
  // true = giỏ có thêm hàng (false: hết hàng, giỏ đã có đủ số còn lại, hoặc trình duyệt từ chối lưu)
  addToCart: (productId: string, quantity: number) => boolean;
  // Thêm nhiều sản phẩm (mỗi món 1) một lần, với MỘT thông báo (dùng cho "Hộp quà ba miền")
  // true = đã thêm ít nhất một món (false: không món nào còn đủ hàng, hoặc trình duyệt từ chối lưu)
  addManyToCart: (productIds: string[], message: string) => boolean;
  // Các thao tác ở trang giỏ hàng: false = không lưu được (đã báo ở góc màn hình)
  setCartQuantity: (productId: string, quantity: number) => boolean;
  removeFromCart: (productId: string) => boolean;
  // Ô tick ở giỏ hàng: chỉ món đã chọn mới được thanh toán
  setCartSelected: (productId: string, selected: boolean) => boolean;
  setAllCartSelected: (selected: boolean) => boolean;
  // "Mua ngay": đưa món vào giỏ rồi CHỈ chọn món này để thanh toán. false = không mua được (hết hàng, lỗi lưu)
  buyNow: (productId: string, quantity: number) => boolean;
  clearCart: () => boolean; // làm trống cả giỏ hàng

  // Tài khoản
  register: (values: RegisterValues) => ActionResult;
  login: (email: string, password: string, remember: boolean) => ActionResult;
  // profile đã được server kiểm tra (/api/auth/google). Email đã có tài khoản thì vào tài khoản đó, chưa có thì tạo mới.
  loginWithGoogle: (profile: GoogleProfile, remember: boolean) => ActionResult;
  logout: () => void;
  // address: có = lưu luôn địa chỉ mặc định (trang thanh toán, lần đầu "Mua cho bản thân")
  updateProfile: (fullName: string, phone: string, address?: SavedAddress) => ActionResult;
  changePassword: (currentPassword: string, newPassword: string) => ActionResult;
  updateAddress: (address: SavedAddress) => ActionResult; // địa chỉ giao hàng mặc định

  // Đơn hàng
  // options.gift: có = gói quà (miễn phí) kèm lời nhắn trên thiệp; options.forOther: mua tặng người thân
  placeOrder: (customer: CheckoutFields, paymentMethod: PaymentMethod, options?: PlaceOrderOptions) => PlaceOrderResult;
  updateOrderStatus: (code: string, status: OrderStatus) => ActionResult;
  // Khách tự hủy đơn còn "Chờ xác nhận". Chủ đơn: tài khoản đã đặt, hoặc (khách tra cứu đơn) đúng số điện thoại đặt hàng.
  cancelOrderByCustomer: (code: string, phone?: string) => ActionResult;
  // Ghi các lần chuyển khoản mà server nhận được cho nội dung `ref` (gọi từ usePaymentCheck, không cần quyền admin)
  recordTransfers: (ref: string, transfers: PaymentTransfer[]) => ActionResult;
  // Admin xác nhận tay đã nhận chuyển khoản: phương án dự phòng khi webhook không báo
  confirmPayment: (code: string) => ActionResult;
  deleteOrder: (code: string) => ActionResult;

  // Đánh giá: chỉ khách đã nhận hàng; viết lại thì thay đánh giá cũ của chính mình
  submitReview: (productId: string, rating: number, comment: string) => ActionResult;
  deleteReview: (reviewId: string) => ActionResult; // người viết hoặc ADMIN

  // Mã giảm giá (Admin). Mã đã kiểm tra bằng validateCouponForm (src/lib/coupons.ts).
  addCoupon: (coupon: Coupon) => ActionResult;
  setCouponActive: (code: string, active: boolean) => ActionResult;
  deleteCoupon: (code: string) => ActionResult;

  // Người dùng (Admin): chỉ còn xem và xóa tài khoản khách hàng (không còn vai trò để đổi)
  deleteUser: (userId: string) => ActionResult;
};

const StoreContext = createContext<StoreValue | null>(null);

// Cộng (+1) hoặc trừ (-1) tồn kho theo các món của một đơn. Sản phẩm đã bị xóa thì bỏ qua. Kho không bao giờ âm.
function changeStock(products: Product[], items: OrderItem[], direction: 1 | -1) {
  return products.map((product) => {
    const quantity = items.filter((item) => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0);
    return quantity === 0 ? product : { ...product, stock: Math.max(0, product.stock + direction * quantity) };
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [productViews, setProductViews] = useState<Record<string, number>>({});
  const [wishlists, setWishlists] = useState<Record<string, string[]>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [storageBlocked, setStorageBlocked] = useState(false); // trình duyệt không cho lưu: hiện StorageNotice
  const [toast, setToast] = useState<Toast | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Hỏi server phiên quản trị của trình duyệt này còn hợp lệ không (cookie httpOnly, JavaScript không đọc được trực tiếp)
  const refreshAdminSession = useCallback(async () => {
    let admin = false;
    try {
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      admin = response.ok && Boolean(((await response.json()) as { admin?: unknown }).admin);
    } catch {
      admin = false; // mất mạng: coi như không phải admin (không mở thêm quyền gì)
    }
    setIsAdmin(admin);
    return admin;
  }, []);

  const adminLogout = useCallback(async () => {
    let done = false;
    try {
      done = (await fetch("/api/admin/logout", { method: "POST" })).ok;
    } catch {
      // mất mạng: cookie phiên vẫn còn, coi như chưa đăng xuất
    }
    if (!done) {
      setToast({ id: Date.now(), message: "Chưa đăng xuất được, vui lòng thử lại.", error: true });
      return false;
    }
    setIsAdmin(false);
    // Tải lại hẳn: cookie đã bị xóa nên proxy không cho vào /admin nữa
    window.location.assign(ADMIN_LOGIN_PATH);
    return true;
  }, []);

  // Chạy một lần, chỉ ở trình duyệt (server không có localStorage)
  useEffect(() => {
    function loadFromStorage() {
      const data = loadStoredData();
      setProducts(data.products);
      setUsers(data.users);
      setOrders(data.orders);
      setCart(data.cart);
      setReviews(data.reviews);
      setCoupons(data.coupons);
      setProductViews(data.productViews);
      setWishlists(data.wishlists);
      setCurrentUserId(data.currentUserId);
    }

    function checkStorage() {
      setStorageBlocked(!canSaveData());
    }

    // Chỉ hỏi server khi có cờ gợi ý (đặt lúc đăng nhập quản trị), để khách thường không phải gọi API này ở mỗi trang
    function checkAdmin() {
      if (hasAdminHint()) void refreshAdminSession();
    }

    initializeStorage();
    loadFromStorage();
    checkStorage();
    checkAdmin();
    // Lần render thứ hai ở đây là có chủ đích: lần render đầu phải khớp HTML từ server (ở đó không có localStorage),
    // và chỉ sau đó ta mới hiển thị dữ liệu đã lưu. Đây là cách chuẩn để tránh lỗi hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsReady(true);

    // Một tab khác đã đổi localStorage (ví dụ Admin sửa sản phẩm ở đó): đọc lại
    window.addEventListener("storage", loadFromStorage);
    return () => window.removeEventListener("storage", loadFromStorage);
  }, [refreshAdminSession]);

  // Người đang đăng nhập được tra trong danh sách người dùng, nên tên mới có hiệu lực ngay
  const currentUser = users.find((user) => user.id === currentUserId) ?? null;
  const wishlist = currentUser ? (wishlists[currentUser.id] ?? []) : [];

  // ---------- Lưu: localStorage trước, rồi đến state React ----------

  // false = trình duyệt từ chối lưu (storage đầy hoặc bị chặn): state không đổi
  function persist<T>(key: string, next: T, setState: (value: T) => void) {
    if (!writeJSON(key, next)) return false;
    setState(next);
    return true;
  }

  const saveProducts = (next: Product[]) => persist(STORAGE_KEYS.products, next, setProducts);
  const saveUsers = (next: User[]) => persist(STORAGE_KEYS.users, next, setUsers);
  const saveOrders = (next: Order[]) => persist(STORAGE_KEYS.orders, next, setOrders);
  const saveReviews = (next: Review[]) => persist(STORAGE_KEYS.reviews, next, setReviews);
  const saveCart = (next: CartItem[]) => persist(STORAGE_KEYS.cart, next, setCart);
  const saveWishlists = (next: Record<string, string[]>) => persist(STORAGE_KEYS.wishlists, next, setWishlists);
  const saveCoupons = (next: Coupon[]) => persist(STORAGE_KEYS.coupons, next, setCoupons);

  // Mọi thao tác đơn hàng có đổi kho đi qua đây: lưu kho, rồi lưu đơn, rồi các bước thêm (nếu có).
  // Bước nào thất bại thì các bước trước được đặt lại như cũ: đúng dữ liệu trong storage ngay trước khi ghi, không phải state
  // (state có thể đã cũ khi thao tác chạy sau lúc chờ server, xem cancelOrderByCustomer).
  function saveStockAndOrders(nextProducts: Product[], nextOrders: Order[], ...more: SaveStep[]) {
    const oldProducts = readJSON<Product[]>(STORAGE_KEYS.products) ?? products;
    const oldOrders = readJSON<Order[]>(STORAGE_KEYS.orders) ?? orders;
    return saveAll([
      [() => saveProducts(nextProducts), () => saveProducts(oldProducts)],
      [() => saveOrders(nextOrders), () => saveOrders(oldOrders)],
      ...more,
    ]);
  }

  // Thông báo lỗi ở góc màn hình. link: liên kết kèm theo (mặc định không có)
  function showError(message: string, link?: Toast["link"]) {
    setToast({ id: Date.now(), message, error: true, link });
  }

  // Lưu giỏ cho các thao tác không có thông báo riêng: không lưu được thì báo ở góc màn hình
  function saveCartOrWarn(next: CartItem[]) {
    if (saveCart(next)) return true;
    showError(SAVE_ERROR);
    return false;
  }

  // ---------- Sản phẩm (Admin) ----------

  function addProduct(input: ProductInput): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id: createProductId(input.name, products.map((p) => p.id)),
      createdAt: now,
      addedAt: now, // chỉ sản phẩm thêm ở đây mới có thể mang nhãn "Mới" (productBadges)
    };
    return saveProducts([...products, product]) ? OK : fail(SAVE_ERROR);
  }

  function updateProduct(id: string, input: ProductInput, { keepStock = false }: { keepStock?: boolean } = {}): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    if (!products.some((p) => p.id === id)) return fail("Sản phẩm này không còn tồn tại.");
    const next = products.map((p) => (p.id === id ? editedProduct(p, input, keepStock) : p));
    return saveProducts(next) ? OK : fail(SAVE_ERROR);
  }

  function deleteProduct(id: string): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    const steps: SaveStep[] = [[() => saveProducts(products.filter((p) => p.id !== id)), () => saveProducts(products)]];
    // Đơn hàng cũ giữ bản sao tên và giá của riêng chúng, nên chỉ giỏ hàng cần dọn
    if (cart.some((item) => item.productId === id)) {
      steps.push([() => saveCart(cart.filter((item) => item.productId !== id)), () => saveCart(cart)]);
    }
    return saveAll(steps) ? OK : fail(SAVE_ERROR);
  }

  // ---------- Giỏ hàng ----------

  // Số lượng không bao giờ vượt quá tồn kho: thêm quá thì giỏ chỉ giữ tới mức còn hàng, và thông báo nói rõ
  function addToCart(productId: string, quantity: number): boolean {
    const product = products.find((p) => p.id === productId);
    const name = product?.name ?? "sản phẩm";
    const limit = product ? maxOrderable(product) : 0;
    const inCart = cart.find((item) => item.productId === productId)?.quantity ?? 0;
    if (limit === 0) {
      showError(`${name} đã hết hàng`);
      return false;
    }
    if (inCart >= limit) {
      showError(`Chỉ còn ${limit} ${name}: giỏ hàng của bạn đã có đủ số này`, CART_LINK);
      return false;
    }
    const nextQuantity = Math.min(limit, cleanQuantity(inCart + cleanQuantity(quantity)));
    // Vừa bấm "Thêm vào giỏ" thì món đó được tick sẵn (khách bỏ tick được ở trang giỏ hàng)
    const saved = saveCart(
      inCart > 0
        ? cart.map((item) => (item.productId === productId ? { ...item, quantity: nextQuantity, selected: true } : item))
        : [...cart, { productId, quantity: nextQuantity, selected: true }]
    );
    if (!saved) {
      showError(SAVE_ERROR);
      return false;
    }
    const capped = nextQuantity < inCart + cleanQuantity(quantity);
    setToast({
      id: Date.now(),
      message: capped ? `Chỉ còn ${limit} ${name}: giỏ hàng đã có ${nextQuantity}` : `Đã thêm ${name} vào giỏ hàng`,
    });
    return true;
  }

  function addManyToCart(productIds: string[], message: string): boolean {
    let next = cart;
    const skipped: string[] = []; // món đã hết hàng, hoặc giỏ đã có đủ số còn lại
    for (const productId of productIds) {
      const product = products.find((p) => p.id === productId);
      const inCart = next.find((item) => item.productId === productId)?.quantity ?? 0;
      if (!product || inCart + 1 > maxOrderable(product)) {
        if (product) skipped.push(product.name);
        continue;
      }
      next = inCart > 0
        ? next.map((item) => (item.productId === productId ? { ...item, quantity: inCart + 1, selected: true } : item))
        : [...next, { productId, quantity: 1, selected: true }];
    }
    const note = skipped.length > 0 ? ` (không đủ hàng: ${skipped.join(", ")})` : "";
    // Không món nào vào thêm được giỏ: không báo thành công
    if (next === cart) {
      showError(`Chưa thêm được món nào vào giỏ${note}`, CART_LINK);
      return false;
    }
    if (!saveCart(next)) {
      showError(SAVE_ERROR);
      return false;
    }
    setToast({ id: Date.now(), message: message + note });
    return true;
  }

  function setCartQuantity(productId: string, quantity: number) {
    const product = products.find((p) => p.id === productId);
    // Không vượt tồn kho (nhưng ít nhất 1: muốn bỏ hẳn thì dùng nút "Xóa")
    const amount = Math.max(1, Math.min(cleanQuantity(quantity), product ? maxOrderable(product) : MAX_QUANTITY));
    return saveCartOrWarn(cart.map((item) => (item.productId === productId ? { ...item, quantity: amount } : item)));
  }

  function clearCart() {
    return saveCartOrWarn([]);
  }

  function setCartSelected(productId: string, selected: boolean) {
    return saveCartOrWarn(cart.map((item) => (item.productId === productId ? { ...item, selected } : item)));
  }

  function setAllCartSelected(selected: boolean) {
    return saveCartOrWarn(cart.map((item) => ({ ...item, selected })));
  }

  function buyNow(productId: string, quantity: number): boolean {
    const product = products.find((p) => p.id === productId);
    const limit = product ? maxOrderable(product) : 0;
    if (!product || limit === 0) {
      showError(`${product?.name ?? "Sản phẩm"} đã hết hàng`);
      return false;
    }
    const inCart = cart.find((item) => item.productId === productId)?.quantity ?? 0;
    const nextQuantity = Math.min(limit, cleanQuantity(inCart + cleanQuantity(quantity)));
    const withItem =
      inCart > 0
        ? cart.map((item) => (item.productId === productId ? { ...item, quantity: nextQuantity } : item))
        : [...cart, { productId, quantity: nextQuantity }];
    // Chỉ món này được chọn; các món khác vẫn ở trong giỏ, chưa tick
    return saveCartOrWarn(withItem.map((item) => ({ ...item, selected: item.productId === productId })));
  }

  function removeFromCart(productId: string) {
    return saveCartOrWarn(cart.filter((item) => item.productId !== productId));
  }

  // ---------- Tài khoản ----------

  // Tạo tài khoản khách hàng và đăng nhập luôn. Mọi tài khoản trong localStorage đều là khách hàng (không có vai trò quản trị).
  function register(values: RegisterValues): ActionResult {
    // Đọc bản mới nhất trong storage: hàm này được gọi sau khi chờ xác minh CAPTCHA, state lúc gọi có thể đã cũ
    const current = readJSON<User[]>(STORAGE_KEYS.users) ?? users;
    const email = normalizeEmail(values.email);
    const taken = current.find((user) => user.email === email);
    if (taken) return fail(taken.password ? "Email này đã được đăng ký" : "Email này đã đăng ký bằng Google. Hãy đăng nhập bằng Google ở trang Đăng nhập.", "email");

    const user: User = {
      id: createId("u"),
      name: values.fullName.trim(),
      email,
      phone: normalizePhone(values.phone),
      password: values.password, // chữ thường: chỉ dành cho demo front-end (xem src/lib/password.ts)
      createdAt: new Date().toISOString(),
    };
    // Không lưu được đăng nhập thì bỏ luôn tài khoản vừa tạo, để khách đăng ký lại được bằng email đó
    const saved = saveAll([
      [() => saveUsers([...current, user]), () => saveUsers(current)],
      [() => saveCurrentUserId(user.id, false), () => {}],
    ]);
    if (!saved) return fail(SAVE_ERROR);
    setCurrentUserId(user.id);
    return OK;
  }

  function login(email: string, password: string, remember: boolean): ActionResult {
    const user = users.find((u) => u.email === normalizeEmail(email));
    // Cùng một thông báo cho email sai và mật khẩu sai
    if (!user || !isSamePassword(password, user.password)) return fail(WRONG_LOGIN);

    if (!saveCurrentUserId(user.id, remember)) return fail(SAVE_ERROR);
    setCurrentUserId(user.id);
    return OK;
  }

  // Tìm theo mã định danh Google trước, rồi theo email. Tài khoản mới không có mật khẩu.
  function loginWithGoogle(profile: GoogleProfile, remember: boolean): ActionResult {
    // Đọc bản mới nhất trong storage: hàm này được gọi sau khi chờ server kiểm tra Google, state lúc gọi có thể đã cũ
    const current = readJSON<User[]>(STORAGE_KEYS.users) ?? users;
    const email = normalizeEmail(profile.email);
    const existing = current.find((u) => u.googleSub === profile.sub) ?? current.find((u) => u.email === email);
    const google = { googleSub: profile.sub, picture: profile.picture };
    const user: User = existing
      ? { ...existing, ...google }
      : { id: createId("u"), name: profile.name, email, phone: "", createdAt: new Date().toISOString(), ...google };
    const nextUsers = existing ? current.map((u) => (u.id === user.id ? user : u)) : [...current, user];
    const saved = saveAll([
      [() => saveUsers(nextUsers), () => saveUsers(current)],
      [() => saveCurrentUserId(user.id, remember), () => {}],
    ]);
    if (!saved) return fail(SAVE_ERROR);
    setCurrentUserId(user.id);
    return OK;
  }

  // Chỉ quên người đang đăng nhập. Người dùng, sản phẩm, đơn hàng và giỏ hàng vẫn còn.
  function logout() {
    clearCurrentUserId();
    setCurrentUserId(null);
  }

  // Tên và số điện thoại của người đang đăng nhập. Email không đổi được ở đây.
  function updateProfile(fullName: string, phone: string, address?: SavedAddress): ActionResult {
    if (!currentUser) return fail("Vui lòng đăng nhập lại.");
    if (address && Object.keys(validateAddress(address)).length > 0) return fail("Địa chỉ chưa hợp lệ");
    const next = users.map((user) =>
      user.id === currentUser.id
        ? { ...user, name: fullName.trim(), phone: normalizePhone(phone), ...(address ? { address: cleanAddress(address) } : {}) }
        : user
    );
    return saveUsers(next) ? OK : fail(SAVE_ERROR);
  }

  function updateAddress(address: SavedAddress): ActionResult {
    if (!currentUser) return fail("Vui lòng đăng nhập lại.");
    const errors = validateAddress(address);
    const firstField = Object.keys(errors)[0] as keyof SavedAddress | undefined;
    if (firstField) return fail(errors[firstField] ?? "Địa chỉ chưa hợp lệ", firstField);
    const next = users.map((user) => (user.id === currentUser.id ? { ...user, address: cleanAddress(address) } : user));
    return saveUsers(next) ? OK : fail(SAVE_ERROR);
  }

  function changePassword(currentPassword: string, newPassword: string): ActionResult {
    if (!currentUser) return fail("Vui lòng đăng nhập lại.");
    if (!hasPassword(currentUser)) return fail("Tài khoản này đăng nhập bằng Google, không có mật khẩu.");
    if (!isSamePassword(currentPassword, currentUser.password)) {
      return fail("Mật khẩu hiện tại không đúng", "currentPassword");
    }

    const next = users.map((user) => (user.id === currentUser.id ? { ...user, password: newPassword } : user));
    return saveUsers(next) ? OK : fail(SAVE_ERROR);
  }

  // ---------- Đơn hàng ----------

  // Tạo đơn hàng từ giỏ hàng, dùng giá HIỆN TẠI trong localStorage. BẮT BUỘC ĐĂNG NHẬP: không có khách vãng lai mua hàng.
  function placeOrder(customer: CheckoutFields, paymentMethod: PaymentMethod, options: PlaceOrderOptions = {}): PlaceOrderResult {
    if (!currentUser) return { ok: false, message: "Vui lòng đăng nhập để đặt hàng." };
    const { gift, forOther, codes = {} } = options;
    // Chỉ các món khách đã tick ở giỏ hàng; món chưa tick ở lại trong giỏ
    const allLines = getCartLines(cart, products);
    const lines = selectedLines(allLines);
    if (allLines.length === 0) return { ok: false, message: "Giỏ hàng của bạn đang trống." };
    if (lines.length === 0) return { ok: false, message: "Bạn chưa chọn sản phẩm nào để mua. Hãy tick chọn ở trang giỏ hàng." };

    // Kiểm tra tồn kho NGAY LÚC đặt (tab khác hoặc khách khác có thể vừa mua hết)
    const short = lines.find(({ product, quantity }) => quantity > product.stock);
    if (short) {
      return {
        ok: false,
        message:
          short.product.stock === 0
            ? `${short.product.name} đã hết hàng. Vui lòng xóa khỏi giỏ hàng để tiếp tục.`
            : `${short.product.name} chỉ còn ${short.product.stock} sản phẩm. Vui lòng giảm số lượng trong giỏ hàng.`,
      };
    }

    // Bản sao của từng sản phẩm tại thời điểm mua: thay đổi giá về sau không bao giờ làm đổi đơn này
    const items: OrderItem[] = lines.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity,
    }));
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    // Mã giảm giá được kiểm tra lại ở đây (không chỉ ở giao diện): mã còn dùng được, đủ điều kiện, khách chưa dùng
    const priced = applyCodes(codes, { user: currentUser, orders, coupons, subtotal });
    if (!priced.ok) return { ok: false, message: priced.message };
    const { totals } = priced;

    // Lớn hơn số cuối cùng từng dùng một đơn vị, nên mã của một đơn đã xóa không bao giờ được cấp lại
    const lastNumber = Math.max(
      readJSON<number>(STORAGE_KEYS.orderSeq) ?? 0,
      ...orders.map((order) => orderNumberFromCode(order.code))
    );

    const order: Order = {
      code: formatOrderCode(lastNumber + 1),
      userId: currentUser.id,
      customerName: customer.fullName.trim(),
      phone: normalizePhone(customer.phone),
      email: normalizeEmail(customer.email),
      province: customer.address.province.trim(),
      ward: customer.address.ward.trim(), // địa chỉ 2 cấp: không còn quận/huyện
      address: customer.address.street.trim(),
      note: customer.note.trim(),
      paymentMethod,
      // Đơn chuyển khoản 0₫: không có gì để chuyển, nên không chờ thanh toán (và không có mã QR)
      ...(paymentMethod === "BANK_TRANSFER" ? { paymentStatus: totals.total > 0 ? ("UNPAID" as const) : ("PAID" as const) } : {}),
      ...(paymentMethod === "BANK_TRANSFER" && totals.total > 0 ? { paymentRef: makePaymentRef(lastNumber + 1) } : {}),
      status: "PENDING",
      items,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      discount: totals.discount,
      ...(codes.coupon ? { coupon: codes.coupon } : {}),
      ...(codes.shippingCoupon ? { shippingCoupon: codes.shippingCoupon } : {}),
      total: totals.total,
      ...(gift ? { gift: { message: gift.message.trim().slice(0, 200) } } : {}),
      ...(forOther ? { forOther: true } : {}),
      createdAt: new Date().toISOString(),
    };

    // Trừ kho, lưu đơn, rồi bỏ các món ĐÃ MUA khỏi giỏ (món chưa tick vẫn còn). Bước nào lỗi thì đặt lại các bước trước.
    // TẠM THỜI (kho không lưu ở server): kho chỉ đúng trên trình duyệt này. Kho thật cần server trừ kho trong một giao dịch.
    const bought = new Set(lines.map((line) => line.product.id));
    const saved = saveStockAndOrders(changeStock(products, items, -1), [...orders, order], [
      () => saveCart(cart.filter((item) => !bought.has(item.productId))),
      () => saveCart(cart),
    ]);
    if (!saved) {
      return { ok: false, message: "Không thể lưu đơn hàng. Giỏ hàng của bạn vẫn được giữ nguyên, vui lòng thử lại." };
    }
    writeJSON(STORAGE_KEYS.orderSeq, lastNumber + 1); // lưu lỗi cũng không sao: số kế tiếp còn tính từ các đơn đã có
    return { ok: true, order };
  }

  function updateOrderStatus(code: string, status: OrderStatus): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    const order = orders.find((item) => item.code === code);
    if (!order) return fail("Đơn hàng này không còn tồn tại.");
    if (order.status === status) return OK;
    const problem = orderStatusProblem(order, status);
    if (problem) return fail(problem);
    const next = orders.map((item) => (item.code === code ? { ...item, status } : item));
    // Hủy đơn chưa giao: trả hàng lại kho
    const saved = status === "CANCELLED" ? saveStockAndOrders(changeStock(products, order.items, +1), next) : saveOrders(next);
    return saved ? OK : fail(SAVE_ERROR);
  }

  function cancelOrderByCustomer(code: string, phone?: string): ActionResult {
    // Đọc bản mới nhất trong storage (như recordTransfers): đơn chuyển khoản hủy sau khi chờ server, state lúc gọi có thể đã cũ
    const currentOrders = readJSON<Order[]>(STORAGE_KEYS.orders) ?? orders;
    const currentProducts = readJSON<Product[]>(STORAGE_KEYS.products) ?? products;
    const order = currentOrders.find((item) => item.code === code);
    if (!order) return fail("Đơn hàng này không còn tồn tại.");
    const isOwner = (currentUser !== null && order.userId === currentUser.id) || (phone !== undefined && samePhone(order.phone, phone));
    if (!isOwner) return fail(NO_PERMISSION);
    if (order.status === "CANCELLED") return fail("Đơn này đã được hủy.");
    if (order.status === "PENDING" && !customerCanCancel(order)) {
      return fail("Cửa hàng đã nhận tiền của đơn này nên không thể tự hủy. Vui lòng liên hệ cửa hàng.");
    }
    if (!customerCanCancel(order)) {
      return fail("Cửa hàng đã xác nhận đơn này nên không thể hủy nữa. Cần thay đổi, vui lòng liên hệ cửa hàng.");
    }
    const next = currentOrders.map((item) => (item.code === code ? { ...item, status: "CANCELLED" as const, cancelledByCustomer: true as const } : item));
    return saveStockAndOrders(changeStock(currentProducts, order.items, +1), next) ? OK : fail(SAVE_ERROR);
  }

  function recordTransfers(ref: string, transfers: PaymentTransfer[]): ActionResult {
    // Đọc bản mới nhất trong storage: hàm này được gọi sau khi chờ server, state lúc gọi có thể đã cũ
    const current = readJSON<Order[]>(STORAGE_KEYS.orders) ?? orders;
    const order = current.find((item) => item.paymentRef === ref);
    if (!order) return fail("Đơn hàng này không còn tồn tại.");
    const updated = applyTransfers(order, transfers);
    if (updated === order) return OK;
    return saveOrders(current.map((item) => (item === order ? updated : item))) ? OK : fail(SAVE_ERROR);
  }

  function confirmPayment(code: string): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    const order = orders.find((item) => item.code === code);
    if (!order) return fail("Đơn hàng này không còn tồn tại.");
    if (order.paymentMethod !== "BANK_TRANSFER") return fail("Đơn này thanh toán khi nhận hàng.");
    if (order.status === "CANCELLED") return fail("Đơn đã hủy nên không xác nhận thanh toán được.");
    // Xác nhận lần hai không làm gì (không ghi đè ngày đã nhận tiền)
    if (order.paymentStatus === "PAID") return OK;
    const next = orders.map((item) =>
      item.code === code
        ? {
            ...item,
            paymentStatus: "PAID" as const,
            paidAt: new Date().toISOString(),
            // Đã nhận tiền thì đơn đang chờ cũng được xác nhận luôn
            status: item.status === "PENDING" ? ("CONFIRMED" as const) : item.status,
          }
        : item
    );
    return saveOrders(next) ? OK : fail(SAVE_ERROR);
  }

  function deleteOrder(code: string): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    const order = orders.find((item) => item.code === code);
    if (!order) return OK;
    const next = orders.filter((item) => item.code !== code);
    // Xóa đơn chưa giao: trả hàng lại kho (đơn đã hủy thì đã trả lúc hủy; đơn đã giao thì hàng đã đi)
    const saved = isNotShipped(order.status) ? saveStockAndOrders(changeStock(products, order.items, +1), next) : saveOrders(next);
    return saved ? OK : fail(SAVE_ERROR);
  }

  // ---------- Yêu thích (lưu theo tài khoản) ----------

  function toggleWishlist(productId: string): ActionResult {
    if (!currentUser) return fail("Vui lòng đăng nhập để lưu sản phẩm yêu thích.", "login");
    const isSaved = wishlist.includes(productId);
    // Món mới thích đứng đầu danh sách
    const nextList = isSaved ? wishlist.filter((id) => id !== productId) : [productId, ...wishlist];
    if (!saveWishlists({ ...wishlists, [currentUser.id]: nextList })) {
      showError(SAVE_ERROR);
      return fail(SAVE_ERROR);
    }
    const name = products.find((p) => p.id === productId)?.name ?? "Sản phẩm";
    setToast({
      id: Date.now(),
      message: isSaved ? `Đã bỏ ${name} khỏi yêu thích` : `Đã thêm ${name} vào yêu thích`,
      link: { href: "/tai-khoan/yeu-thich", label: "Xem yêu thích" },
    });
    return OK;
  }

  // ---------- Lượt xem sản phẩm ----------

  function recordView(productId: string) {
    const next = { ...productViews, [productId]: (productViews[productId] ?? 0) + 1 };
    // Lượt xem chỉ để xếp hạng "Sản phẩm bán chạy": không lưu được thì bỏ qua lượt này, không cần báo
    persist(STORAGE_KEYS.productViews, next, setProductViews);
  }

  // ---------- Đánh giá ----------

  function submitReview(productId: string, rating: number, comment: string): ActionResult {
    if (!currentUser) return fail("Vui lòng đăng nhập để đánh giá.");
    // Kiểm tra lại ở đây (không chỉ ở giao diện): chỉ khách đã nhận hàng mới được đánh giá
    if (reviewEligibility(currentUser, orders, productId) !== "can-review") {
      return fail("Bạn chỉ có thể đánh giá sản phẩm sau khi đã nhận hàng.");
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Vui lòng chọn số sao (1–5)", "rating");
    const text = comment.trim();
    if (text.length < 10) return fail("Nhận xét cần ít nhất 10 ký tự", "comment");
    if (text.length > MAX_COMMENT_LENGTH) return fail(`Nhận xét tối đa ${MAX_COMMENT_LENGTH} ký tự`, "comment");

    const review: Review = {
      id: createId("r"),
      productId,
      userId: currentUser.id,
      userName: currentUser.name,
      rating,
      comment: text,
      createdAt: new Date().toISOString(),
    };
    // Mỗi khách một đánh giá cho mỗi sản phẩm: viết lại thì thay bản cũ
    const others = reviews.filter((r) => !(r.productId === productId && r.userId === currentUser.id));
    return saveReviews([...others, review]) ? OK : fail(SAVE_ERROR);
  }

  function deleteReview(reviewId: string): ActionResult {
    const review = reviews.find((r) => r.id === reviewId);
    if (!review) return fail("Đánh giá này không còn tồn tại.");
    if (!isAdmin && (!currentUser || review.userId !== currentUser.id)) return fail(NO_PERMISSION);
    return saveReviews(reviews.filter((r) => r.id !== reviewId)) ? OK : fail(SAVE_ERROR);
  }

  // ---------- Mã giảm giá (Admin) ----------

  function addCoupon(coupon: Coupon): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    if (isSystemCode(coupon.code)) return fail("Mã này là mã hệ thống, không tạo trùng được", "code");
    if (coupons.some((item) => item.code === coupon.code)) return fail("Mã này đã có", "code");
    return saveCoupons([...coupons, coupon]) ? OK : fail(SAVE_ERROR);
  }

  function setCouponActive(code: string, active: boolean): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    if (!coupons.some((coupon) => coupon.code === code)) return fail("Mã này không còn tồn tại.");
    return saveCoupons(coupons.map((coupon) => (coupon.code === code ? { ...coupon, active } : coupon))) ? OK : fail(SAVE_ERROR);
  }

  // Đơn đã dùng mã vẫn giữ tên mã và số tiền đã giảm
  function deleteCoupon(code: string): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    return saveCoupons(coupons.filter((coupon) => coupon.code !== code)) ? OK : fail(SAVE_ERROR);
  }

  // ---------- Người dùng (Admin) ----------

  function deleteUser(userId: string): ActionResult {
    if (!isAdmin) return fail(NO_PERMISSION);
    if (!users.some((user) => user.id === userId)) return fail("Người dùng này không còn tồn tại.");

    const steps: SaveStep[] = [[() => saveUsers(users.filter((user) => user.id !== userId)), () => saveUsers(users)]];
    // Danh sách yêu thích thuộc về tài khoản: xóa tài khoản thì xóa luôn
    if (wishlists[userId]) {
      const rest = { ...wishlists };
      delete rest[userId];
      steps.push([() => saveWishlists(rest), () => saveWishlists(wishlists)]);
    }
    // Đơn hàng của người dùng này được giữ lại, như đơn của khách chưa đăng nhập, để không mất lịch sử đặt hàng
    if (orders.some((order) => order.userId === userId)) {
      const detached = orders.map((order) => (order.userId === userId ? { ...order, userId: null } : order));
      steps.push([() => saveOrders(detached), () => saveOrders(orders)]);
    }
    if (!saveAll(steps)) return fail(SAVE_ERROR);
    // Trình duyệt này đang đăng nhập đúng tài khoản khách vừa bị xóa: đăng xuất tài khoản khách đó
    if (userId === currentUserId) logout();
    return OK;
  }

  return (
    <StoreContext.Provider
      value={{
        isReady,
        products,
        users,
        orders,
        cart,
        reviews,
        coupons,
        productViews,
        wishlist,
        currentUser,
        isAdmin,
        refreshAdminSession,
        adminLogout,
        recordView,
        toggleWishlist,
        addProduct,
        updateProduct,
        deleteProduct,
        addToCart,
        addManyToCart,
        setCartQuantity,
        removeFromCart,
        setCartSelected,
        setAllCartSelected,
        buyNow,
        clearCart,
        register,
        login,
        loginWithGoogle,
        logout,
        updateProfile,
        changePassword,
        updateAddress,
        placeOrder,
        updateOrderStatus,
        cancelOrderByCustomer,
        recordTransfers,
        confirmPayment,
        deleteOrder,
        submitReview,
        deleteReview,
        addCoupon,
        setCouponActive,
        deleteCoupon,
        deleteUser,
      }}
    >
      {storageBlocked && <StorageNotice />}
      {children}
      <CartToast toast={toast} onClose={closeToast} />
    </StoreContext.Provider>
  );
}

// Dùng trong bất kỳ client component nào: const { products, addToCart } = useStore();
export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside <StoreProvider>");
  return context;
}
