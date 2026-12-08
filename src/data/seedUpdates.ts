import { initialProducts } from "@/data/initialData";

// Các thay đổi với sản phẩm mẫu SAU khi chúng đã được lưu trong một số trình duyệt (xem applySeedUpdates trong src/lib/storage.ts).
// Mỗi dòng nói: "với sản phẩm có id này, nếu trường này VẪN LÀ giá trị mẫu cũ (`from`) thì đổi thành giá trị mới trong initialData".
// Nếu Admin đã tự sửa trường đó thì nó không còn khớp `from`, nên bị bỏ qua và thay đổi của Admin được giữ nguyên.
// Các dòng này không có hại khi chạy lại nhiều lần: sau khi đổi, trường không còn khớp `from` nữa.
export type SeedUpdate = {
  id: string;
  field: "name" | "brand" | "origin" | "shortDescription" | "description" | "price";
  from: string | number | RegExp;
};

export const placeholderBrand = /^Thương hiệu [A-Z]$/; // "Thương hiệu A" … giá trị giữ chỗ cũ

export const seedUpdates: SeedUpdate[] = [
  // Thương hiệu giữ chỗ -> thương hiệu thật (mọi sản phẩm mẫu)
  ...initialProducts.map((product): SeedUpdate => ({ id: product.id, field: "brand", from: placeholderBrand })),

  // Xuất xứ cho khớp với thương hiệu mới
  { id: "banh-pia", field: "origin", from: "Vũng Thơm, Sóc Trăng" },
  { id: "keo-dua", field: "origin", from: "Cồn Phụng, Bến Tre" },

  // Khô cá bổi: cá bổi (cá sặc rằn) là cá nước ngọt nuôi ở U Minh, không phải "cá biển nhỏ" như bản cũ viết
  { id: "kho-ca-boi-ca-mau", field: "shortDescription", from: /cá biển nhỏ/ },
  { id: "kho-ca-boi-ca-mau", field: "description", from: /cá biển nhỏ/ },

  // Kẹo dừa: ảnh mới là kẹo dừa ca cao, nên mô tả nói thêm về ca cao
  { id: "keo-dua", field: "shortDescription", from: /^Kẹo dẻo từ nước cốt dừa và đường, thơm béo/ },
  { id: "keo-dua", field: "description", from: /Kẹo được nấu từ nước cốt dừa và đường, sau đó/ },

  // Giá cua mẫu cũ bị gõ thừa hai số 0 (36.000.000₫/kg)
  { id: "cua-bien-nam-can", field: "price", from: 36000000 },

  // Địa giới sau sáp nhập (01/7/2025): xuất xứ chỉ còn tên tỉnh/thành mới, không còn quận/huyện.
  // Tên địa phương nhỏ (Năm Căn, Rạch Gốc, U Minh…) nằm trong tên sản phẩm.
  { id: "cua-bien-nam-can", field: "origin", from: "Năm Căn, Cà Mau" },
  { id: "tom-kho-rach-goc", field: "origin", from: "Rạch Gốc, Cà Mau" },
  { id: "ba-khia-muoi-rach-goc", field: "origin", from: "Rạch Gốc, Cà Mau" },
  { id: "mat-ong-rung-u-minh-ha", field: "origin", from: "U Minh Hạ, Cà Mau" },
  { id: "kho-ca-boi-ca-mau", field: "origin", from: "Trần Văn Thời, Cà Mau" },
  { id: "tra-thai-nguyen", field: "origin", from: "Tân Cương, Thái Nguyên" },
  { id: "o-mai", field: "origin", from: "Phố Hàng Đường, Hà Nội" },
  { id: "banh-kho-me", field: "origin", from: "Cẩm Lệ, Đà Nẵng" },
  { id: "banh-pia", field: "origin", from: "Sóc Trăng" },
  { id: "ca-phe", field: "origin", from: "Buôn Ma Thuột, Đắk Lắk" },
  { id: "nuoc-mam", field: "origin", from: "Phú Quốc, Kiên Giang" },
  { id: "keo-dua", field: "origin", from: "Bến Tre" },
  { id: "kho-ca-boi-ca-mau", field: "name", from: "Khô cá bổi Cà Mau" },
  { id: "tra-thai-nguyen", field: "name", from: "Chè Thái Nguyên" },
  { id: "banh-kho-me", field: "name", from: "Bánh khô mè" },
  { id: "banh-pia", field: "name", from: "Bánh pía" },
  { id: "ca-phe", field: "name", from: "Cà phê hạt" },
  { id: "nuoc-mam", field: "name", from: "Nước mắm cá cơm" },
  { id: "keo-dua", field: "name", from: "Kẹo dừa" },

  // Thương hiệu của long nhãn đổi theo đúng tên nhãn hiệu chứng nhận "Long nhãn Hưng Yên"
  { id: "long-nhan-hung-yen", field: "brand", from: "Nhãn lồng Hưng Yên" },

  // Mô tả thảo quả: ngoặc kép thẳng quanh "vàng đỏ" đổi thành ngoặc cong. So đúng nguyên văn cũ, nên bản Admin đã sửa được giữ nguyên.
  {
    id: "thao-qua-lai-chau",
    field: "description",
    from: "Thảo quả được trồng dưới tán rừng ở các vùng núi cao Lai Châu như Mường Tè, Tam Đường, Tân Uyên. Người dân gọi thảo quả là \"vàng đỏ\" vì đây là cây giúp nhiều hộ thoát nghèo. Quả chín được hái rồi sấy khô.\n\nThảo quả khô có vỏ nâu, nhiều rãnh dọc, hạt bên trong thơm nồng và hơi cay. Đây là gia vị quen thuộc của nước dùng phở, bò kho, thắng cố và các món hầm.",
  },
];

// Ảnh đã đổi tên hoặc đã xóa khỏi public/images -> ảnh thay thế.
// Áp dụng cho MỌI sản phẩm đang dùng ảnh cũ (kể cả sản phẩm Admin tự tạo), vì tệp cũ không còn nữa.
export const renamedImages: Record<string, string> = {
  "/images/placeholder-mat-ong-rung-u-minh-ha.jpg": "/images/p-mat-ong-u-minh-ha.jpg",
  "/images/placeholder-kho-ca-boi.jpg": "/images/p-kho-ca-boi.jpg",
  "/images/p-keo-dua.jpg": "/images/p-keo-dua-ben-tre.jpg",
  // Rà ảnh Miền Bắc (11/2026): ảnh cũ có chữ, nhãn hoặc không thấy sản phẩm, đã thay bằng ảnh Wikimedia Commons khác
  "/images/p-mien-dong-binh-lieu.jpg": "/images/p-mien-dong-binh-lieu-v3.jpg", // v2 (miến đậu xanh) đã được thay tiếp bằng v3
  "/images/p-mat-ong-bac-ha-meo-vac.jpg": "/images/p-mat-ong-bac-ha-meo-vac-v2.jpg",
  "/images/p-tuong-ban.jpg": "/images/p-tuong-ban-v3.jpg",
  "/images/p-hat-de-trung-khanh.jpg": "/images/p-hat-de-trung-khanh-v2.jpg",
  // Rà ảnh Miền Trung và Miền Nam (11/2026), cùng ảnh Miến dong thay lần hai
  "/images/p-khoai-deo-quang-binh.jpg": "/images/p-khoai-deo-quang-binh-v2.jpg",
  "/images/p-nho-say-ninh-thuan.jpg": "/images/p-nho-say-ninh-thuan-v2.jpg",
  "/images/p-nuoc-mam-phan-thiet.jpg": "/images/p-nuoc-mam-phan-thiet-v2.jpg",
  "/images/p-toi-ly-son.jpg": "/images/p-toi-ly-son-v2.jpg",
  "/images/p-banh-kho-me.jpg": "/images/p-banh-kho-me-v2.jpg",
  "/images/p-ca-phe-khe-sanh.jpg": "/images/p-ca-phe-khe-sanh-v2.jpg",
  "/images/p-ca-phe.jpg": "/images/p-ca-phe-v2.jpg",
  "/images/p-mien-dong-binh-lieu-v2.jpg": "/images/p-mien-dong-binh-lieu-v3.jpg",
  "/images/p-banh-trang-phoi-suong.jpg": "/images/p-banh-trang-phoi-suong-v2.jpg",
  "/images/p-hu-tieu-my-tho.jpg": "/images/p-hu-tieu-my-tho-v2.jpg",
  "/images/p-kho-ca-dua-can-gio.jpg": "/images/p-kho-ca-dua-can-gio-v2.jpg",
  "/images/p-lap-xuong-soc-trang.jpg": "/images/p-lap-xuong-soc-trang-v2.jpg",
  "/images/p-banh-pia.jpg": "/images/p-banh-pia-v2.jpg",
  "/images/p-duong-thot-not.jpg": "/images/p-duong-thot-not-v2.jpg",
  "/images/p-nuoc-mam.jpg": "/images/p-nuoc-mam-v2.jpg",
  // Ba ảnh miền của trang chủ cũ đã xóa (không còn nơi nào dùng); phòng khi Admin từng gán một ảnh này cho sản phẩm
  "/images/region-bac.jpg": "/images/banner/banner-sang-mien-bac.webp",
  "/images/region-trung.jpg": "/images/banner/banner-sang-mien-trung.webp",
  "/images/region-nam.jpg": "/images/banner/banner-sang-mien-nam.webp",
};
