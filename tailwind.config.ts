import type { Config } from "tailwindcss";

// Các design token của Đặc sản 3 Miền. Đổi một giá trị ở đây thì cả website thay đổi theo.
// Màu chủ đạo là cam nghệ (primary), cộng một màu cho mỗi vùng:
// chè (xanh lá trà) cho Bắc, cà phê (rang đậm) cho Trung, nước mắm (hổ phách) cho Nam.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  future: {
    // Kiểu :hover chỉ áp dụng trên thiết bị thật sự có thể rê chuột (không phải màn hình cảm ứng)
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        // Mã màu thật nằm ở src/app/globals.css (biến --c-*): đổi màu ở đó, dev server cập nhật ngay, không cần xóa cache
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        ink: { DEFAULT: "rgb(var(--c-ink) / <alpha-value>)", muted: "rgb(var(--c-ink-muted) / <alpha-value>)" },
        line: "rgb(var(--c-line) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        primary: { DEFAULT: "rgb(var(--c-primary) / <alpha-value>)", dark: "rgb(var(--c-primary-dark) / <alpha-value>)", soft: "rgb(var(--c-primary-soft) / <alpha-value>)" },
        che: { DEFAULT: "rgb(var(--c-che) / <alpha-value>)", soft: "rgb(var(--c-che-soft) / <alpha-value>)" },
        brown: { DEFAULT: "rgb(var(--c-brown) / <alpha-value>)", soft: "rgb(var(--c-brown-soft) / <alpha-value>)" },
        gold: { DEFAULT: "rgb(var(--c-gold) / <alpha-value>)", ink: "rgb(var(--c-gold-ink) / <alpha-value>)", soft: "rgb(var(--c-gold-soft) / <alpha-value>)", light: "rgb(var(--c-gold-light) / <alpha-value>)" },
        sale: "rgb(var(--c-sale) / <alpha-value>)",
        xmas: { red: "rgb(var(--c-xmas-red) / <alpha-value>)", pine: "rgb(var(--c-xmas-pine) / <alpha-value>)", ice: "rgb(var(--c-xmas-ice) / <alpha-value>)", frost: "rgb(var(--c-xmas-frost) / <alpha-value>)", velvet: "rgb(var(--c-xmas-velvet) / <alpha-value>)" },
        tier: {
          "silver-ink": "rgb(var(--c-tier-silver-ink) / <alpha-value>)",
          "gold-ink": "rgb(var(--c-tier-gold-ink) / <alpha-value>)",
          "diamond-ink": "rgb(var(--c-tier-diamond-ink) / <alpha-value>)",
          "spark-violet": "rgb(var(--c-tier-spark-violet) / <alpha-value>)",
          "spark-sky": "rgb(var(--c-tier-spark-sky) / <alpha-value>)",
        },
      },
      // Dải màu của hạng thành viên (mã màu ở globals.css)
      backgroundImage: {
        "tier-silver": "var(--tier-silver-fill)",
        "tier-silver-ring": "var(--tier-silver-ring)",
        "tier-gold": "var(--tier-gold-fill)",
        "tier-gold-ring": "var(--tier-gold-ring)",
        "tier-diamond": "var(--tier-diamond-fill)",
        "tier-diamond-ring": "var(--tier-diamond-ring)",
      },
      fontFamily: {
        // Cả website dùng Arial (font có sẵn trong máy, không tải font web). `display` (tiêu đề) và `sans` (chữ thường)
        // giống nhau, giữ hai tên để các class font-display ở tiêu đề vẫn dùng được. Riêng tên cửa hàng ở logo dùng Lora
        // (--font-brand, nạp ở src/app/layout.tsx).
        display: ["Arial", '"Helvetica Neue"', "Helvetica", "sans-serif"],
        sans: ["Arial", '"Helvetica Neue"', "Helvetica", "sans-serif"],
      },
      fontSize: {
        // Arial rộng hơn font hẹp trước đây (Phudu), nên tiêu đề nhỏ lại; dòng cao hơn để dấu tiếng Việt không chạm dòng trên
        title: ["2.25rem", { lineHeight: "1.2" }], // tiêu đề các phần (36px)
      },
      maxWidth: {
        container: "1280px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(28, 35, 51, 0.05), 0 10px 28px rgba(28, 35, 51, 0.08)",
      },
      scrollPadding: {
        header: "140px", // từ lg: header một hàng cộng thanh menu (khoảng 130px)
        "header-stacked": "200px", // dưới lg: ô tìm kiếm xuống hàng riêng nên header cao khoảng 186px
      },
      // Chuyển động của trang chủ. Người bật "giảm chuyển động" thì chúng bị tắt (xem globals.css).
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        progress: {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
        // Dấu tích trên thẻ và ảnh nhỏ ở thanh đáy khi chọn món (Hộp quà Ba Miền)
        "pop-in": {
          from: { opacity: "0", transform: "scale(0.6)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        // Món mới chọn rơi từ phía nắp xuống ngăn của hộp quà rồi nằm yên
        "drop-in": {
          from: { opacity: "0", transform: "translateY(-60%) scale(1.15) rotate(-6deg)" },
          "70%": { opacity: "1", transform: "translateY(4%) scale(0.98) rotate(0deg)" },
          to: { opacity: "1", transform: "translateY(0) scale(1) rotate(0deg)" },
        },
        // Bảng gợi ý tìm kiếm ở header: mờ -> rõ, dịch xuống 4px
        "dropdown-in": {
          from: { opacity: "0", transform: "translateY(-4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        // Hạt lấp lánh cạnh vòng hạng Kim cương ở header
        twinkle: {
          "0%, 100%": { opacity: "0.15", transform: "scale(0.6) rotate(0deg)" },
          "50%": { opacity: "1", transform: "scale(1) rotate(20deg)" },
        },
        // Quả châu trên vòng hoa Giáng sinh ở header khẽ lắc
        swing: {
          "0%, 100%": { transform: "rotate(-10deg)" },
          "50%": { transform: "rotate(10deg)" },
        },
        // Bóng đèn của dải đèn Giáng sinh sáng mờ dần
        glow: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        "cart-pop": {
          "0%, 100%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.35)" },
        },
        // Ngăn bộ lọc ở trang Sản phẩm (điện thoại) trượt từ dưới lên; nền mờ dần hiện ra
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        // Ngăn đánh giá ở trang chủ (từ sm) trượt từ bên phải vào
        "sheet-left": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        // Cột biểu đồ doanh thu (trang Tổng quan admin) mọc từ trục lên; transform-origin đặt ở chính cột (xem RevenueBarChart)
        "bar-grow": {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        progress: "progress 3s linear both", // một trang của banner trang chủ (HeroBanner)
        "pop-in": "pop-in 0.3s ease-out both",
        "drop-in": "drop-in 0.5s ease-out both",
        "dropdown-in": "dropdown-in 0.15s ease-out both",
        "cart-pop": "cart-pop 0.4s ease-out",
        glow: "glow 2.4s ease-in-out infinite",
        swing: "swing 2.8s ease-in-out infinite",
        twinkle: "twinkle 2.4s ease-in-out infinite",
        "sheet-up": "sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.2s ease-out both",
        "sheet-left": "sheet-left 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "bar-grow": "bar-grow 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
