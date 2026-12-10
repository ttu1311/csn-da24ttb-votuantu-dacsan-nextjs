// Nơi DUY NHẤT làm việc với localStorage / sessionStorage.
// Các hàm này phải chạy ở trình duyệt (trong useEffect hoặc trình xử lý sự kiện), không bao giờ chạy khi render trên server.
import { caMauProducts, initialProducts, initialUsers } from "@/data/initialData";
import { fullProvinceProducts, lamDongSwapProducts, threeRegionProducts } from "@/data/moreProducts";
import { placeholderBrand, renamedImages, seedUpdates } from "@/data/seedUpdates";
import { INITIAL_STOCK } from "@/lib/cart";
import type { CartItem, Coupon, Order, Product, Review, User } from "@/types";

export const STORAGE_KEYS = {
  products: "tuantustore-products",
  users: "tuantustore-users",
  currentUser: "tuantustore-current-user",
  cart: "tuantustore-cart",
  orders: "tuantustore-orders",
  orderSeq: "tuantustore-order-seq", // số thứ tự đơn hàng đã dùng gần nhất (1 -> "TT-000001")
  seedBatches: "tuantustore-seed-batches", // các seedBatches bên dưới mà trình duyệt này đã nhận
  recentlyViewed: "tuantustore-recently-viewed", // id các sản phẩm vừa xem, mới nhất đứng đầu
  reviews: "tuantustore-reviews", // đánh giá sản phẩm của khách đã nhận hàng
  productViews: "tuantustore-product-views", // id sản phẩm -> số lần trang chi tiết được mở (xếp hạng "Sản phẩm bán chạy" khi chưa bán được)
  wishlists: "tuantustore-wishlists", // id người dùng -> id các sản phẩm yêu thích (lưu theo tài khoản)
  coupons: "tuantustore-coupons", // mã giảm giá chủ cửa hàng tạo ở /admin/ma-giam-gia
  recentSearches: "tuantustore-recent-searches", // tối đa 5 từ khóa vừa tìm ở ô tìm kiếm trên header, mới nhất đứng đầu (src/lib/search.ts)
  migrations: "tuantustore-migrations", // id các bước dọn dữ liệu MỘT LẦN đã chạy trên trình duyệt này (xem runMigrations)
} as const;

// Các nhóm sản phẩm được thêm vào dữ liệu mẫu SAU phiên bản đầu tiên của website.
// Để thêm sản phẩm về sau: đưa chúng vào initialProducts VÀ thêm một nhóm mới ở đây với id mới.
const seedBatches: { id: string; products: Product[] }[] = [
  { id: "ca-mau", products: caMauProducts },
  { id: "ba-mien-60", products: threeRegionProducts }, // ban đầu 47 món, mỗi miền đủ 20 món (tháng 11/2026)
  { id: "du-34-tinh", products: fullProvinceProducts }, // 5 món thay 5 món cũ để đủ 34 tỉnh (tháng 11/2026), xem replacedSamples
  { id: "dau-tay-da-lat", products: lamDongSwapProducts }, // Dâu tây sấy dẻo Đà Lạt thay Trà atiso Đà Lạt (tháng 11/2026)
];

// Vùng lưu của trình duyệt, truyền bằng TÊN: khi trình duyệt chặn lưu trữ thì chỉ riêng việc đọc window.localStorage
// cũng ném lỗi, nên phải đọc nó BÊN TRONG try.
type StorageArea = "localStorage" | "sessionStorage";

// Đọc một giá trị JSON. Trả về null khi thiếu khóa, văn bản không phải JSON hợp lệ hoặc storage bị chặn.
export function readJSON<T>(key: string, area: StorageArea = "localStorage"): T | null {
  try {
    const text = window[area].getItem(key);
    return text === null ? null : (JSON.parse(text) as T);
  } catch {
    return null;
  }
}

// Lưu một giá trị dạng JSON. Trả về false khi trình duyệt từ chối (storage đầy hoặc bị chặn).
export function writeJSON(key: string, value: unknown, area: StorageArea = "localStorage"): boolean {
  try {
    window[area].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Một bước của thao tác nhiều bước: save trả về false nếu không lưu được; undo đặt lại giá trị cũ
export type SaveStep = [save: () => boolean, undo: () => void];

// Chạy các bước theo thứ tự. Một bước thất bại thì đặt lại các bước đã lưu (theo thứ tự ngược). true = đã lưu hết.
export function saveAll(steps: SaveStep[]) {
  for (const [index, [save]] of steps.entries()) {
    if (save()) continue;
    for (const [, undo] of steps.slice(0, index).reverse()) undo();
    return false;
  }
  return true;
}

// Trình duyệt có cho lưu dữ liệu lúc này không (false: bị chặn, hoặc bộ nhớ đã đầy). Thử ghi một khóa tạm rồi xóa ngay.
export function canSaveData() {
  const probe = "tuantustore-storage-check";
  if (!writeJSON(probe, true)) return false;
  try {
    window.localStorage.removeItem(probe);
  } catch {
    return false;
  }
  return true;
}

// Lần truy cập đầu: điền giá trị mặc định cho mọi khóa còn thiếu (hoặc không đọc được).
// Khóa đã có dữ liệu hợp lệ thì KHÔNG BAO GIỜ bị ghi đè, nên tải lại trang vẫn giữ mọi thay đổi.
export function initializeStorage() {
  if (!Array.isArray(readJSON(STORAGE_KEYS.products))) {
    // initialProducts đã chứa mọi nhóm, nên đánh dấu tất cả là đã nhận
    if (writeJSON(STORAGE_KEYS.products, initialProducts)) {
      writeJSON(STORAGE_KEYS.seedBatches, seedBatches.map((batch) => batch.id));
    }
  }
  if (!Array.isArray(readJSON(STORAGE_KEYS.users))) writeJSON(STORAGE_KEYS.users, initialUsers);
  if (!Array.isArray(readJSON(STORAGE_KEYS.cart))) writeJSON(STORAGE_KEYS.cart, []);
  if (!Array.isArray(readJSON(STORAGE_KEYS.orders))) writeJSON(STORAGE_KEYS.orders, []);
  if (typeof readJSON(STORAGE_KEYS.orderSeq) !== "number") writeJSON(STORAGE_KEYS.orderSeq, 0);
  if (!Array.isArray(readJSON(STORAGE_KEYS.reviews))) writeJSON(STORAGE_KEYS.reviews, []); // không có đánh giá mẫu: chỉ đánh giá thật
  if (!Array.isArray(readJSON(STORAGE_KEYS.coupons))) writeJSON(STORAGE_KEYS.coupons, []); // không có mã mẫu
  addNewSeedBatches();
  applySeedUpdates();
  runMigrations();
}

// ---------- Các bước dọn dữ liệu chạy MỘT LẦN trên mỗi trình duyệt ----------
// Mỗi bước có một id; id được ghi vào STORAGE_KEYS.migrations SAU KHI bước đó lưu xong, nên:
// lần ghi thất bại (storage đầy / bị chặn) sẽ được thử lại ở lần truy cập sau, còn bước đã xong thì không bao giờ chạy lại
// (ví dụ: sau này một khách đăng ký đúng email admin@tuantustore.vn thì tài khoản đó không bị xóa nhầm).
const migrations: { id: string; run: () => boolean }[] = [
  { id: "remove-legacy-admin", run: removeLegacyAdminAccount },
  { id: "remove-contact-requests", run: removeContactRequests },
  { id: "remove-music-state", run: removeMusicState },
  { id: "remove-snow-choice", run: removeSnowChoice },
  { id: "products-added-at", run: markExistingProductsNotNew },
  ...replacedSamples().map((sample) => ({ id: `replace-${sample.id}`, run: () => removeReplacedSample(sample) })),
];

function runMigrations() {
  const saved = readJSON<string[]>(STORAGE_KEYS.migrations);
  const done = Array.isArray(saved) ? saved : [];
  for (const migration of migrations) {
    if (done.includes(migration.id) || !migration.run()) continue;
    done.push(migration.id);
    writeJSON(STORAGE_KEYS.migrations, done);
  }
}

// Món mẫu đã được thay bằng món khác (đủ 34 tỉnh, 11/2026; món mới ở fullProvinceProducts và lamDongSwapProducts) cùng giá trị mẫu cũ của nó.
// Một hàm chứ không phải hằng số, vì migrations ở trên được tạo trước khi tới dòng này.
type ReplacedSample = { id: string; name: string; price: number; image: string; brand: string };

function replacedSamples(): ReplacedSample[] {
  return [
    { id: "nuoc-mam-cat-hai", name: "Nước mắm Cát Hải", price: 90000, image: "/images/p-nuoc-mam-cat-hai.jpg", brand: "Nước mắm Cát Hải" },
    { id: "banh-com", name: "Bánh cốm", price: 90000, image: "/images/p-banh-com.jpg", brand: "Hồng Lam" },
    { id: "tra-sen-tay-ho", name: "Trà sen Tây Hồ", price: 350000, image: "/images/p-tra-sen-tay-ho.jpg", brand: "Trà sen Quảng An" },
    { id: "banh-da-nem-lang-cheu", name: "Bánh đa nem làng Chều", price: 30000, image: "/images/p-banh-da-nem-lang-cheu.jpg", brand: "Bánh đa nem làng Chều" },
    { id: "nuoc-mam-nam-o", name: "Nước mắm Nam Ô", price: 110000, image: "/images/p-nuoc-mam-nam-o.jpg", brand: "Nước mắm Nam Ô" },
    // Không có ảnh trà atiso nào trên Commons: thay bằng Dâu tây sấy dẻo Đà Lạt (cùng tỉnh Lâm Đồng)
    { id: "tra-atiso-da-lat", name: "Trà atiso Đà Lạt", price: 55000, image: "/images/p-tra-atiso-da-lat.jpg", brand: "Atiso Đà Lạt" },
  ];
}

// Bỏ một món mẫu đã được thay, CHỈ KHI Admin chưa sửa nó (tên, giá, ảnh, thương hiệu vẫn là giá trị mẫu; thương hiệu giữ chỗ
// "Thương hiệu A"… của bản rất cũ cũng tính là chưa sửa). Admin đã sửa thì giữ nguyên món đó. Đơn hàng cũ không bị đổi.
// Bỏ id khỏi giỏ hàng, danh sách yêu thích, "đã xem gần đây" và lượt xem TRƯỚC, danh sách sản phẩm SAU CÙNG:
// lỗi giữa chừng thì lần sau vẫn tìm thấy món cũ để làm lại. Trả về false nếu chưa lưu được (sẽ thử lại lần sau).
function removeReplacedSample(sample: ReplacedSample) {
  const products = readJSON<Product[]>(STORAGE_KEYS.products);
  if (!Array.isArray(products)) return false;
  const old = products.find((product) => product.id === sample.id);
  if (!old) return true; // trình duyệt mới, hoặc Admin đã xóa món này
  const untouched =
    old.name === sample.name &&
    old.price === sample.price &&
    old.image === sample.image &&
    (old.brand === sample.brand || placeholderBrand.test(old.brand));
  if (!untouched) return true;
  if (!removeProductReferences(sample.id)) return false;
  return writeJSON(STORAGE_KEYS.products, products.filter((product) => product.id !== sample.id));
}

// Bỏ một id sản phẩm khỏi giỏ hàng, yêu thích (mọi tài khoản), "đã xem gần đây" và lượt xem. Chỉ ghi khóa nào thật sự đổi.
function removeProductReferences(id: string) {
  const cart = readJSON<CartItem[]>(STORAGE_KEYS.cart);
  if (Array.isArray(cart) && cart.some((item) => item.productId === id)) {
    if (!writeJSON(STORAGE_KEYS.cart, cart.filter((item) => item.productId !== id))) return false;
  }
  const wishlists = readJSON<Record<string, unknown>>(STORAGE_KEYS.wishlists);
  if (wishlists && typeof wishlists === "object" && !Array.isArray(wishlists)) {
    const has = Object.values(wishlists).some((list) => Array.isArray(list) && list.includes(id));
    if (has) {
      const next = Object.fromEntries(
        Object.entries(wishlists).map(([userId, list]) => [userId, Array.isArray(list) ? list.filter((item) => item !== id) : list])
      );
      if (!writeJSON(STORAGE_KEYS.wishlists, next)) return false;
    }
  }
  const recent = readJSON<unknown[]>(STORAGE_KEYS.recentlyViewed);
  if (Array.isArray(recent) && recent.includes(id)) {
    if (!writeJSON(STORAGE_KEYS.recentlyViewed, recent.filter((item) => item !== id))) return false;
  }
  const views = readJSON<Record<string, unknown>>(STORAGE_KEYS.productViews);
  if (views && typeof views === "object" && !Array.isArray(views) && id in views) {
    const { [id]: _removed, ...rest } = views; // eslint-disable-line @typescript-eslint/no-unused-vars
    if (!writeJSON(STORAGE_KEYS.productViews, rest)) return false;
  }
  return true;
}

// Trang Liên hệ (form "Yêu cầu gọi lại") đã bị bỏ, nên khóa lưu các yêu cầu đó không còn ai đọc: xóa khỏi trình duyệt.
// Khóa này không còn trong STORAGE_KEYS, tên cũ chỉ còn ở đây. Trả về true khi khóa đã hết (kể cả khi chưa từng có),
// false nếu storage bị chặn (sẽ thử lại lần sau).
const LEGACY_CONTACT_REQUESTS_KEY = "tuantustore-contact-requests";

function removeContactRequests() {
  try {
    window.localStorage.removeItem(LEGACY_CONTACT_REQUESTS_KEY);
    return window.localStorage.getItem(LEGACY_CONTACT_REQUESTS_KEY) === null;
  } catch {
    return false;
  }
}

// Nhạc nền đã bị bỏ khỏi website, nên khóa lưu trạng thái trình phát (bài đang nghe, vị trí, âm lượng) không còn ai đọc: xóa đi.
// Cách làm giống removeContactRequests ở trên.
const LEGACY_MUSIC_KEY = "tuantustore-music";

function removeMusicState() {
  try {
    window.localStorage.removeItem(LEGACY_MUSIC_KEY);
    return window.localStorage.getItem(LEGACY_MUSIC_KEY) === null;
  } catch {
    return false;
  }
}

// Tuyết rơi đã bị bỏ khỏi website, nên khóa lưu lựa chọn bật / tắt tuyết không còn ai đọc: xóa đi.
// Cách làm giống removeContactRequests ở trên.
const LEGACY_SNOW_KEY = "tuantustore-snow";

function removeSnowChoice() {
  try {
    window.localStorage.removeItem(LEGACY_SNOW_KEY);
    return window.localStorage.getItem(LEGACY_SNOW_KEY) === null;
  } catch {
    return false;
  }
}

// Nhãn "Mới" chỉ dành cho sản phẩm quản trị viên thêm từ khi có trường addedAt. Sản phẩm đã lưu trong trình duyệt trước đó (mẫu hay
// do Admin thêm đều không phân biệt chắc được) được ghi addedAt: null, tức không bao giờ là "Mới". Các đợt sản phẩm mẫu thêm về sau
// (seedBatches) không có addedAt, nên cũng không là "Mới". Chạy sau addNewSeedBatches. Trả về false nếu chưa lưu được.
function markExistingProductsNotNew() {
  const products = readJSON<Product[]>(STORAGE_KEYS.products);
  if (!Array.isArray(products)) return false;
  if (products.every((product) => product.addedAt !== undefined)) return true;
  return writeJSON(STORAGE_KEYS.products, products.map((product) => (product.addedAt === undefined ? { ...product, addedAt: null } : product)));
}

const LEGACY_ADMIN_ID = "u-admin";
const LEGACY_ADMIN_EMAIL = "admin@tuantustore.vn";

// Phiên bản cũ tạo sẵn tài khoản quản trị mẫu (admin@tuantustore.vn, mật khẩu chữ thường) trong localStorage và cấp quyền
// bằng trường "role". Nay quản trị viên đăng nhập riêng ở /dang-nhap-quan-tri (mật khẩu kiểm tra ở server), nên:
// - xóa bản ghi tài khoản quản trị mẫu đó; đơn hàng của nó được giữ lại như đơn của khách chưa đăng nhập (giống deleteUser),
//   danh sách yêu thích của nó bị xóa, và nếu trình duyệt đang đăng nhập bằng nó thì đăng xuất;
// - bỏ trường "role" ở MỌI tài khoản còn lại (hạ quyền những tài khoản từng được nâng lên ADMIN ở giao diện cũ).
// Ghi đơn hàng / yêu thích / phiên TRƯỚC, danh sách người dùng SAU CÙNG: lỗi giữa chừng thì lần sau vẫn tìm thấy tài khoản cũ để làm lại.
// Trả về false nếu chưa lưu được (sẽ thử lại lần sau).
function removeLegacyAdminAccount() {
  const users = readJSON<unknown[]>(STORAGE_KEYS.users);
  if (!Array.isArray(users)) return false;

  const isLegacyAdmin = (user: unknown) => {
    if (!user || typeof user !== "object") return false;
    const record = user as { id?: unknown; email?: unknown };
    return record.id === LEGACY_ADMIN_ID || (typeof record.email === "string" && record.email.trim().toLowerCase() === LEGACY_ADMIN_EMAIL);
  };
  const removedIds = users.filter(isLegacyAdmin).map((user) => (user as { id?: unknown }).id).filter((id): id is string => typeof id === "string");
  const hasRole = users.some((user) => user !== null && typeof user === "object" && "role" in user);
  if (removedIds.length === 0 && !hasRole) return true; // trình duyệt mới hoặc đã sạch

  if (removedIds.length > 0) {
    const orders = readJSON<Order[]>(STORAGE_KEYS.orders);
    if (Array.isArray(orders) && orders.some((order) => removedIds.includes(order.userId ?? ""))) {
      const detached = orders.map((order) => (removedIds.includes(order.userId ?? "") ? { ...order, userId: null } : order));
      if (!writeJSON(STORAGE_KEYS.orders, detached)) return false;
    }
    const wishlists = readJSON<Record<string, unknown>>(STORAGE_KEYS.wishlists);
    if (wishlists && typeof wishlists === "object" && !Array.isArray(wishlists) && removedIds.some((id) => id in wishlists)) {
      const rest = Object.fromEntries(Object.entries(wishlists).filter(([userId]) => !removedIds.includes(userId)));
      if (!writeJSON(STORAGE_KEYS.wishlists, rest)) return false;
    }
    const current = readCurrentUserId();
    if (current && removedIds.includes(current)) clearCurrentUserId();
  }

  const cleaned = users.filter((user) => !isLegacyAdmin(user)).map((user) => {
    if (!user || typeof user !== "object" || !("role" in user)) return user;
    const { role: _role, ...rest } = user as Record<string, unknown>; // eslint-disable-line @typescript-eslint/no-unused-vars
    return rest;
  });
  return writeJSON(STORAGE_KEYS.users, cleaned);
}

// Trình duyệt đã lưu danh sách sản phẩm TRƯỚC khi một nhóm tồn tại sẽ nhận nhóm đó ở đây, MỘT LẦN:
// - các sản phẩm được THÊM vào cuối danh sách đã lưu; không có gì đã lưu (sản phẩm, giỏ hàng, đơn hàng, người dùng) bị đổi;
// - sản phẩm có id đã có trong danh sách thì bị bỏ qua (ví dụ Admin đã tự tạo "Cua biển Năm Căn");
// - id của nhóm sau đó được ghi nhớ, nên tải lại trang không bao giờ thêm hai lần
//   và sản phẩm Admin đã xóa sau đó không quay lại.
function addNewSeedBatches() {
  const products = readJSON<Product[]>(STORAGE_KEYS.products);
  if (!Array.isArray(products)) return; // storage bị chặn hoặc đầy: thử lại ở lần truy cập sau

  const savedIds = readJSON<string[]>(STORAGE_KEYS.seedBatches);
  const received = Array.isArray(savedIds) ? savedIds : [];
  const newBatches = seedBatches.filter((batch) => !received.includes(batch.id));
  if (newBatches.length === 0) return;

  const existingIds = new Set(products.map((product) => product.id));
  const added = newBatches.flatMap((batch) => batch.products).filter((product) => !existingIds.has(product.id));

  // Các nhóm chỉ được đánh dấu sau khi sản phẩm đã được lưu, nên lần ghi thất bại sẽ được thử lại lần sau
  if (added.length > 0 && !writeJSON(STORAGE_KEYS.products, [...products, ...added])) return;
  writeJSON(STORAGE_KEYS.seedBatches, [...received, ...newBatches.map((batch) => batch.id)]);
}

// Cập nhật sản phẩm mẫu đã được lưu từ trước (thương hiệu thật, sửa mô tả và giá sai), theo danh sách trong seedUpdates.
// Chỉ đổi một trường khi nó VẪN LÀ giá trị mẫu cũ, nên chỗ nào Admin đã tự sửa thì được giữ nguyên.
// Riêng ảnh cũ đã bị xóa (renamedImages) thì được đổi ở MỌI sản phẩm, vì để nguyên chỉ ra ảnh hỏng.
function applySeedUpdates() {
  const products = readJSON<Product[]>(STORAGE_KEYS.products);
  if (!Array.isArray(products)) return;

  const seedById = new Map(initialProducts.map((product) => [product.id, product]));
  let changed = false;

  const updated = products.map((product) => {
    let next = product;
    // Tồn kho thêm về sau: sản phẩm lưu từ trước (cả sản phẩm Admin tự tạo) bắt đầu với INITIAL_STOCK
    if (typeof next.stock !== "number") {
      next = { ...next, stock: INITIAL_STOCK };
      changed = true;
    }
    const newImage = renamedImages[product.image];
    if (newImage) {
      next = { ...next, image: newImage };
      changed = true;
    }

    const seed = seedById.get(product.id);
    if (!seed) return next;

    // Các trường thêm về sau (dịp tặng, câu chuyện sản phẩm): sản phẩm mẫu lưu từ trước chưa có thì nhận từ initialData.
    // Admin lưu sản phẩm luôn ghi cả hai trường (có thể rỗng), nên thứ Admin đã xóa không bị điền lại.
    if (next.occasions === undefined && seed.occasions) {
      next = { ...next, occasions: seed.occasions };
      changed = true;
    }
    if (next.story === undefined && seed.story) {
      next = { ...next, story: seed.story };
      changed = true;
    }

    for (const update of seedUpdates) {
      if (update.id !== product.id) continue;
      const current = next[update.field];
      const isOld = update.from instanceof RegExp ? update.from.test(String(current)) : current === update.from;
      if (!isOld || current === seed[update.field]) continue;
      next = { ...next, [update.field]: seed[update.field] };
      changed = true;
    }
    return next;
  });

  if (changed) writeJSON(STORAGE_KEYS.products, updated);
}

type StoredData = {
  products: Product[];
  users: User[];
  orders: Order[];
  cart: CartItem[];
  reviews: Review[];
  coupons: Coupon[];
  productViews: Record<string, number>;
  wishlists: Record<string, string[]>;
  currentUserId: string | null;
};

// Đọc mọi thứ website cần từ storage
export function loadStoredData(): StoredData {
  return {
    // Không đọc được (trình duyệt chặn lưu trữ, hoặc đầy nên chưa ghi được dữ liệu mẫu): vẫn bày danh sách mẫu để xem
    products: readJSON<Product[]>(STORAGE_KEYS.products) ?? initialProducts,
    users: readJSON<User[]>(STORAGE_KEYS.users) ?? [],
    orders: readJSON<Order[]>(STORAGE_KEYS.orders) ?? [],
    cart: readJSON<CartItem[]>(STORAGE_KEYS.cart) ?? [],
    reviews: readJSON<Review[]>(STORAGE_KEYS.reviews) ?? [],
    coupons: readJSON<Coupon[]>(STORAGE_KEYS.coupons) ?? [],
    productViews: readViews(),
    wishlists: readWishlists(),
    currentUserId: readCurrentUserId(),
  };
}

// Lượt xem: một đối tượng { id: số lần }. Dữ liệu hỏng hoặc không phải số thì bỏ qua.
function readViews(): Record<string, number> {
  const saved = readJSON<Record<string, unknown>>(STORAGE_KEYS.productViews);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] >= 0)
  );
}

// Danh sách yêu thích: { idNgườiDùng: [idSảnPhẩm, …] }. Phần hỏng (không phải mảng chữ) thì bỏ qua.
function readWishlists(): Record<string, string[]> {
  const saved = readJSON<Record<string, unknown>>(STORAGE_KEYS.wishlists);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).flatMap(([userId, ids]) =>
      Array.isArray(ids) ? [[userId, ids.filter((id): id is string => typeof id === "string")]] : []
    )
  );
}

// ---------- Người đang đăng nhập ----------
// "Ghi nhớ đăng nhập" được tích   -> id người dùng được giữ trong localStorage (còn sau khi đóng trình duyệt).
// "Ghi nhớ đăng nhập" không tích  -> id người dùng được giữ trong sessionStorage (chỉ tab này, mất khi đóng tab).

function readCurrentUserId(): string | null {
  return (
    readJSON<string>(STORAGE_KEYS.currentUser, "sessionStorage") ??
    readJSON<string>(STORAGE_KEYS.currentUser, "localStorage")
  );
}

export function saveCurrentUserId(userId: string, remember: boolean): boolean {
  clearCurrentUserId();
  return writeJSON(STORAGE_KEYS.currentUser, userId, remember ? "localStorage" : "sessionStorage");
}

export function clearCurrentUserId() {
  for (const area of ["localStorage", "sessionStorage"] as const) {
    try {
      window[area].removeItem(STORAGE_KEYS.currentUser);
    } catch {
      // storage bị chặn: không có gì để xóa
    }
  }
}

// Một id ngắn, duy nhất cho các bản ghi mới, ví dụ "u-lx3k9a-4f2b"
export function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
