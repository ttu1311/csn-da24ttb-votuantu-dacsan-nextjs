import { FREE_SHIPPING_MIN, SHIPPING_FEE } from "@/lib/cart";
import { WELCOME_COUPON, describeCoupon } from "@/lib/coupons";
import { loyaltyTiers } from "@/lib/loyalty";
import { formatVND } from "@/lib/format";
import { orderStatuses, orderStatusLabels } from "@/lib/orders";
import { storeContact } from "@/data/contact";
import { bankAccount } from "@/data/payment";

// Nội dung các trang hướng dẫn và chính sách (/thong-tin/<slug>), liên kết từ Footer.
// Các con số lấy từ src/lib/cart.ts (phí vận chuyển, mức miễn phí) và src/lib/coupons.ts (mã giảm giá), nên luôn khớp với giỏ hàng.
// Đặc sản 3 Miền là đồ án học tập: đây là chính sách MẪU, mô tả cách cửa hàng vận hành, và mỗi trang đều nói rõ điều đó.

export type InfoSection = {
  heading: string;
  paragraphs?: string[];
  list?: string[]; // danh sách gạch đầu dòng
  steps?: string[]; // danh sách đánh số
};

export type InfoPage = {
  slug: string;
  group: "Hỗ trợ khách hàng" | "Chính sách";
  title: string;
  description: string; // một câu, dùng cho thẻ meta và dưới tiêu đề
  sections?: InfoSection[];
  faq?: { question: string; answer: string }[];
};

const shipping = formatVND(SHIPPING_FEE);
const freeFrom = formatVND(FREE_SHIPPING_MIN);
const statusFlow = orderStatuses.map((status) => orderStatusLabels[status]).join(" → ");

export const infoPages: InfoPage[] = [
  {
    slug: "huong-dan-mua-hang",
    group: "Hỗ trợ khách hàng",
    title: "Hướng dẫn mua hàng",
    description: "Các bước chọn đặc sản, đặt hàng và theo dõi đơn tại Đặc sản 3 Miền.",
    sections: [
      {
        heading: "Đặt hàng trong 5 bước",
        steps: [
          "Tìm đặc sản: gõ tên món vào ô tìm kiếm, hoặc chọn một miền ở khối “Hành trình ba miền” trên trang chủ. Ở trang Sản phẩm bạn có thể lọc theo vùng miền, tỉnh thành và khoảng giá, hoặc chọn một ô ở hàng “Gợi ý nhanh”.",
          "Bấm “Thêm vào giỏ” ở sản phẩm bạn muốn mua. Số trên biểu tượng giỏ hàng cho biết giỏ đang có bao nhiêu món.",
          "Mở giỏ hàng để kiểm tra số lượng, xóa món không cần, và xem còn bao nhiêu nữa thì được miễn phí vận chuyển.",
          "Bấm “Mua hàng”. Bạn cần đăng nhập (hoặc đăng ký tài khoản) để đặt hàng; giỏ hàng vẫn được giữ nguyên. Sau đó điền họ tên, số điện thoại và địa chỉ giao hàng (hoặc dùng địa chỉ mặc định trong tài khoản), rồi chọn phương thức thanh toán.",
          "Bấm “Đặt hàng”. Màn hình hiện mã đơn hàng (ví dụ TT-000001): hãy ghi lại mã này để tra cứu đơn.",
        ],
      },
      {
        heading: "Có cần tài khoản không?",
        paragraphs: [
          "Có. Bạn cần đăng nhập mới đặt hàng được. Xem sản phẩm, tìm kiếm và thêm vào giỏ hàng thì không cần tài khoản.",
          "Khi đăng nhập, thông tin của bạn được điền sẵn khi thanh toán, và mọi đơn hàng được gom trong mục “Lịch sử mua hàng” ở trang Tài khoản. Bạn cũng có thể tra cứu đơn ở trang Tra cứu đơn hàng bằng mã đơn và số điện thoại.",
        ],
      },
      {
        heading: "Theo dõi đơn hàng",
        paragraphs: [`Mỗi đơn hàng đi qua các trạng thái: ${statusFlow}.`],
      },
    ],
  },
  {
    slug: "phuong-thuc-thanh-toan",
    group: "Hỗ trợ khách hàng",
    title: "Phương thức thanh toán",
    description: "Các cách thanh toán khi đặt hàng tại Đặc sản 3 Miền.",
    sections: [
      {
        heading: "Thanh toán khi nhận hàng (COD)",
        paragraphs: ["Bạn trả tiền mặt cho nhân viên giao hàng khi nhận được đơn. Hãy kiểm tra gói hàng trước khi thanh toán."],
      },
      {
        heading: "Chuyển khoản ngân hàng (quét mã QR)",
        steps: [
          "Chọn “Chuyển khoản ngân hàng” khi thanh toán và bấm “Đặt hàng”.",
          "Trang xác nhận hiện mã QR có sẵn số tiền và nội dung chuyển khoản riêng của đơn (ví dụ TT000001K7QX2M). Mở ứng dụng ngân hàng và quét mã.",
          "Đơn ở trạng thái “Chờ thanh toán” cho tới khi tiền về, rồi chuyển sang “Đã thanh toán” (tự động, hoặc do cửa hàng xác nhận). Chuyển chưa đủ thì đơn là “Thanh toán một phần” và mã QR mới hiện đúng số còn thiếu; chuyển dư thì cửa hàng hoàn lại.",
          "Chưa kịp chuyển? Mã QR xem lại được ở “Lịch sử mua hàng” (trang Tài khoản) hoặc trang Tra cứu đơn hàng. Hãy giữ nguyên nội dung chuyển khoản để cửa hàng đối chiếu đúng đơn.",
        ],
      },
      // Chỉ hiện khi chưa điền tài khoản ngân hàng thật (src/data/payment.ts)
      ...(bankAccount.isSample
        ? [
            {
              heading: "Lưu ý về bản demo",
              paragraphs: [
                "Website này là đồ án học tập và mã QR đang dùng tài khoản MẪU: không có cổng thanh toán thật và không thu tiền của bất kỳ ai. Vui lòng không chuyển khoản theo bất kỳ thông tin nào nhân danh Đặc sản 3 Miền.",
              ],
            },
          ]
        : []),
    ],
  },
  {
    slug: "cau-hoi-thuong-gap",
    group: "Hỗ trợ khách hàng",
    title: "Câu hỏi thường gặp",
    description: "Giải đáp nhanh về phí vận chuyển, đơn hàng, sản phẩm và tài khoản.",
    faq: [
      {
        question: "Phí vận chuyển là bao nhiêu?",
        answer: `Phí vận chuyển là ${shipping} cho mỗi đơn. Đơn có tạm tính từ ${freeFrom} trở lên được miễn phí vận chuyển.`,
      },
      {
        question: "Đơn đầu tiên có được giảm giá không?",
        answer: `Có. Đơn đầu tiên của mỗi tài khoản được giảm ${formatVND(WELCOME_COUPON.amount)} với mã ${WELCOME_COUPON.code}: ở trang thanh toán, bấm “Áp dụng” ở dòng gợi ý hoặc tự nhập mã. Mã này không cộng dồn với mã giảm giá khác nhưng dùng chung được với mã miễn phí vận chuyển; nếu đơn đầu bị hủy, bạn dùng lại được ở đơn sau. Ngoài ra, một số sản phẩm có giá ưu đãi riêng, hiện bằng giá cũ gạch ngang và nhãn phần trăm giảm.`,
      },
      {
        question: "Làm sao để có mã giảm giá?",
        answer: `Cửa hàng có chương trình “Khách hàng thân thiết” (trang Tài khoản). Tổng tiền bạn đã trả cho các đơn hoàn thành, kể cả phí vận chuyển, đạt mốc nào thì bạn nhận mã của hạng đó: ${loyaltyTiers.map((tier) => `hạng ${tier.label} từ ${formatVND(tier.min)}, mã ${tier.code} (${describeCoupon(tier.offer).toLowerCase()})`).join("; ")}. Mỗi mã dùng một lần; khi thanh toán, bấm “Áp dụng” ở dòng gợi ý hoặc tự nhập mã.`,
      },
      {
        question: "Tôi dùng được mấy mã giảm giá cho một đơn?",
        answer:
          "Cửa hàng thỉnh thoảng phát thêm mã giảm giá và mã miễn phí vận chuyển. Mỗi đơn dùng được một mã giảm giá và một mã miễn phí vận chuyển; hai mã giảm giá thì không cộng dồn. Bạn cần đăng nhập để dùng mã, và mỗi mã chỉ dùng một lần cho mỗi tài khoản. Đơn bị hủy thì mã được trả lại.",
      },
      {
        question: "Tôi có hủy đơn được không?",
        answer:
          "Được, khi đơn còn “Chờ xác nhận” và cửa hàng chưa nhận tiền chuyển khoản của đơn: bấm “Hủy đơn” ở mục “Lịch sử mua hàng” (trang Tài khoản) hoặc ở trang Tra cứu đơn hàng. Khi cửa hàng đã xác nhận đơn hoặc đã nhận tiền (kể cả một phần) thì không tự hủy được nữa; nếu cần thay đổi, hãy liên hệ cửa hàng.",
      },
      {
        question: "Tôi có cần tạo tài khoản để mua hàng không?",
        answer: "Có, bạn cần đăng nhập để đặt hàng (đăng ký chỉ mất một phút). Xem sản phẩm và thêm vào giỏ hàng thì chưa cần tài khoản, và giỏ hàng được giữ nguyên sau khi bạn đăng nhập.",
      },
      {
        question: "Làm sao biết đơn hàng của tôi đang ở đâu?",
        answer: `Vào trang Tra cứu đơn hàng (liên kết ở cuối trang), nhập mã đơn và số điện thoại đã dùng khi đặt. Trạng thái đi theo thứ tự: ${statusFlow}.`,
      },
      {
        question: "Sản phẩm có rõ nguồn gốc không?",
        answer: "Mỗi sản phẩm ghi nơi làm ra (xuất xứ) và thương hiệu. Phần “Về thương hiệu” ở trang chi tiết giới thiệu thương hiệu đó là gì và còn làm những sản phẩm nào.",
      },
      {
        question: "Đặc sản 3 Miền có phải đại lý chính thức của các thương hiệu không?",
        answer: "Không. Đặc sản 3 Miền là đồ án học tập; tên thương hiệu được ghi theo thông tin công khai để bạn biết sản phẩm thuộc về ai. Giá và quy cách là giá trị mẫu.",
      },
      {
        question: "Tôi muốn đổi hoặc trả hàng thì làm thế nào?",
        answer: "Xem trang Đổi trả & hoàn tiền: sản phẩm lỗi, hư hỏng khi vận chuyển hoặc giao sai được đổi trả trong 7 ngày kể từ khi nhận hàng.",
      },
      {
        question: "Tôi muốn hỏi thêm thì liên hệ cửa hàng bằng cách nào?",
        answer: `Gọi hoặc nhắn Zalo số ${storeContact.phoneDisplay}, hoặc gửi email tới ${storeContact.email}. Giờ làm việc: ${storeContact.hours}.`,
      },
    ],
  },
  {
    slug: "chinh-sach-giao-hang",
    group: "Chính sách",
    title: "Chính sách giao hàng",
    description: "Phí vận chuyển, khu vực và thời gian giao hàng của Đặc sản 3 Miền.",
    sections: [
      {
        heading: "Phí vận chuyển",
        list: [
          `Đơn có tạm tính dưới ${freeFrom}: phí vận chuyển ${shipping}.`,
          `Đơn có tạm tính từ ${freeFrom} trở lên: miễn phí vận chuyển.`,
          "Phí vận chuyển được tính tự động và hiện rõ trong giỏ hàng trước khi bạn đặt.",
        ],
      },
      {
        heading: "Khu vực và thời gian giao hàng",
        list: [
          "Giao hàng toàn quốc.",
          "Thời gian dự kiến: 1–3 ngày với nội thành Hà Nội, TP. Hồ Chí Minh và Đà Nẵng; 3–5 ngày với các tỉnh thành khác.",
          "Hàng tươi sống (ví dụ cua biển) chỉ giao ở những nơi có thể nhận trong ngày, để giữ chất lượng.",
        ],
      },
      {
        heading: "Đóng gói",
        paragraphs: [
          "Đặc sản được đóng gói kín, chống va đập; hàng dễ vỡ (chai nước mắm, mật ong) được chèn thêm lớp đệm. Hãy kiểm tra gói hàng ngay khi nhận.",
        ],
      },
    ],
  },
  {
    slug: "doi-tra-hoan-tien",
    group: "Chính sách",
    title: "Đổi trả & hoàn tiền",
    description: "Khi nào được đổi trả hàng và cách hoàn tiền.",
    sections: [
      {
        heading: "Trường hợp được đổi trả",
        list: [
          "Sản phẩm bị lỗi, hư hỏng hoặc biến chất khi nhận hàng.",
          "Giao sai sản phẩm, sai số lượng so với đơn hàng.",
          "Sản phẩm hết hạn sử dụng tại thời điểm nhận hàng.",
        ],
      },
      {
        heading: "Điều kiện",
        list: [
          `Yêu cầu trong vòng 7 ngày kể từ khi nhận hàng, kèm mã đơn hàng và ảnh chụp sản phẩm: nhắn Zalo ${storeContact.phoneDisplay} hoặc gửi email tới ${storeContact.email}.`,
          "Thực phẩm đã mở bao bì chỉ được đổi trả khi có lỗi từ phía cửa hàng.",
          "Không đổi trả vì lý do khẩu vị, vì đặc sản mỗi vùng có hương vị riêng.",
        ],
      },
      {
        heading: "Hoàn tiền",
        paragraphs: [
          "Tiền được hoàn theo phương thức bạn đã thanh toán (chuyển khoản lại, hoặc hoàn tiền mặt với đơn COD) sau khi cửa hàng xác nhận yêu cầu. Phí vận chuyển của hàng đổi trả do lỗi cửa hàng sẽ do cửa hàng chịu.",
        ],
      },
    ],
  },
  {
    slug: "bao-mat-thong-tin",
    group: "Chính sách",
    title: "Bảo mật thông tin",
    description: "Đặc sản 3 Miền lưu những thông tin gì của bạn và lưu ở đâu.",
    sections: [
      {
        heading: "Thông tin được lưu",
        list: [
          "Khi đăng ký: họ tên, email, số điện thoại và mật khẩu. Đăng nhập bằng Google: họ tên, email, ảnh đại diện và mã định danh tài khoản Google (không có mật khẩu).",
          "Khi đặt hàng: họ tên, số điện thoại, email, địa chỉ giao hàng, ghi chú và các sản phẩm đã mua.",
          "Giỏ hàng, sản phẩm yêu thích và đánh giá bạn viết.",
          "Các sản phẩm bạn vừa xem, số lượt xem và những từ khóa bạn tìm gần đây.",
        ],
      },
      {
        heading: "Thông tin được lưu ở đâu",
        paragraphs: [
          "Tài khoản, giỏ hàng và đơn hàng không được lưu trên máy chủ: các thông tin trên chỉ được lưu trong bộ nhớ (localStorage hoặc sessionStorage) của chính trình duyệt bạn đang dùng. Trình duyệt khác, máy khác hoặc khi bạn xóa dữ liệu trang web thì sẽ không còn thấy các thông tin này.",
          "Riêng chuyển khoản tự xác nhận: máy chủ lưu nội dung chuyển khoản của đơn, số tiền, thời gian và mã giao dịch (không lưu tên, số tài khoản hay nội dung khác của người chuyển) trong 90 ngày.",
          "Vì là bản demo, mật khẩu được lưu ở dạng chữ thường trong trình duyệt. Đừng dùng mật khẩu thật mà bạn dùng ở nơi khác.",
        ],
      },
      {
        heading: "Khi nào có dữ liệu gửi ra ngoài",
        list: [
          "Mở trang: như mọi website, máy chủ đặt website nhận địa chỉ trang bạn mở (kể cả từ khóa tìm kiếm hay mã đơn nằm trên địa chỉ) và địa chỉ IP của bạn.",
          "Đăng ký tài khoản: trang tải ô xác minh CAPTCHA (Cloudflare Turnstile). Kết quả xác minh được gửi tới máy chủ của website rồi tới Cloudflare để kiểm tra; Cloudflare nhận thông tin kỹ thuật của trình duyệt, như địa chỉ IP. Họ tên, email, số điện thoại và mật khẩu của bạn không được gửi đi.",
          "Đăng nhập với Google: trang đăng nhập và đăng ký tải nút của Google, nên Google nhận thông tin kỹ thuật của trình duyệt. Khi bạn đăng nhập, mã xác thực do Google cấp được gửi tới máy chủ của website để kiểm tra.",
          "Chuyển khoản: ngân hàng báo giao dịch cho dịch vụ SePay, SePay gửi về máy chủ của website để ghi nhận thanh toán.",
          "Tìm bằng giọng nói (nút micro ở ô tìm kiếm): dùng tính năng nhận dạng giọng nói của trình duyệt, nên âm thanh được gửi tới máy chủ của hãng trình duyệt (Chrome gửi tới Google) để chuyển thành chữ. Trình duyệt hỏi xin quyền dùng micro; bạn không bấm nút này thì không có âm thanh nào được gửi.",
        ],
      },
      {
        heading: "Mục đích sử dụng",
        paragraphs: ["Thông tin lưu trong trình duyệt chỉ dùng để hiển thị tài khoản, giỏ hàng và đơn hàng của bạn trên chính website này."],
      },
    ],
  },
  {
    slug: "dieu-khoan-su-dung",
    group: "Chính sách",
    title: "Điều khoản sử dụng",
    description: "Những điều cần biết khi sử dụng website Đặc sản 3 Miền.",
    sections: [
      {
        heading: "Về website",
        paragraphs: [
          "Đặc sản 3 Miền là đồ án học tập mô phỏng một cửa hàng đặc sản ba miền. Website không bán hàng thật, không thu tiền và không giao hàng.",
        ],
      },
      {
        heading: "Sản phẩm, giá và thương hiệu",
        list: [
          "Giá và quy cách sản phẩm là giá trị mẫu, không phải giá thị trường.",
          "Tên thương hiệu được ghi theo thông tin công khai để giới thiệu nguồn gốc; Đặc sản 3 Miền không phải đại lý hay nhà phân phối của các thương hiệu này.",
          "Ảnh sản phẩm lấy từ Wikimedia Commons.",
        ],
      },
      {
        heading: "Tài khoản",
        paragraphs: ["Bạn chịu trách nhiệm với thông tin mình nhập. Không dùng thông tin cá nhân thật hoặc mật khẩu thật trên bản demo này."],
      },
    ],
  },
];

export function findInfoPage(slug: string) {
  return infoPages.find((page) => page.slug === slug);
}
