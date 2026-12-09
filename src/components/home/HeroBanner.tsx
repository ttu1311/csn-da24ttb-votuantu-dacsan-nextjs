"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import HeroDecor from "@/components/season/HeroDecor";
import Icon from "@/components/ui/Icon";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Slide = {
  key: string;
  image: string;
  alt: string;
  title: string; // dòng chữ lớn
  accent: string; // dòng chữ nghiêng bên dưới
  accentClass: string; // màu của dòng chữ nghiêng
  paper: string; // màu nền cột chữ, theo miền
  intro: string; // một câu giới thiệu
  tab: string; // tên slide ở mục lục dưới banner
  cta: string;
  href: string;
};

// Bốn ảnh mâm đặc sản trên nền sáng (public/images/banner). Món ăn nằm bên phải ảnh nên khi ảnh bị cắt thì giữ phần bên phải.
const slides: Slide[] = [
  {
    key: "ba-mien",
    image: "/images/banner/banner-sang-ba-mien.webp",
    alt: "Mâm đặc sản trên bàn gỗ sáng: mực xào, bánh chiên, cốm xanh, bánh bột lọc và bánh pía",
    title: "Quà quê",
    accent: "từ Bắc vào Nam",
    accentClass: "text-primary",
    paper: "bg-primary-soft",
    intro: "Chè, ô mai, bánh, mắm và đồ khô của ba miền, món nào cũng ghi rõ tỉnh làm ra.",
    tab: "Ba miền",
    cta: "Mua sắm ngay",
    href: "/san-pham",
  },
  {
    key: "mien-bac",
    image: "/images/banner/banner-sang-mien-bac.webp",
    alt: "Thịt khô xé sợi, bánh chiên giòn và cốm xanh trên khay tre",
    title: "Hương vị",
    accent: "miền Bắc",
    accentClass: "text-che",
    paper: "bg-che-soft",
    intro: "Chè Thái Nguyên, ô mai Hà Nội, chả mực Hạ Long và nhiều món khác.",
    tab: "Miền Bắc",
    cta: "Xem đặc sản Miền Bắc",
    href: "/san-pham?region=bac",
  },
  {
    key: "mien-trung",
    image: "/images/banner/banner-sang-mien-trung.webp",
    alt: "Mực nướng mật ong rắc mè và bánh bột lọc trên lá chuối",
    title: "Đậm đà",
    accent: "miền Trung",
    accentClass: "text-brown",
    paper: "bg-brown-soft",
    intro: "Bánh khô mè Cẩm Lệ, mè xửng Huế, tỏi Lý Sơn, nước mắm Phan Thiết.",
    tab: "Miền Trung",
    cta: "Xem đặc sản Miền Trung",
    href: "/san-pham?region=trung",
  },
  {
    key: "mien-nam",
    image: "/images/banner/banner-sang-mien-nam.webp",
    alt: "Bánh pía nhân trứng muối, lạp xưởng nướng và tôm khô",
    title: "Vị ngọt",
    accent: "miền Tây",
    accentClass: "text-gold-ink",
    paper: "bg-gold-soft",
    intro: "Bánh pía Sóc Trăng, kẹo dừa Bến Tre, tôm khô Rạch Gốc.",
    tab: "Miền Nam",
    cta: "Xem đặc sản Miền Nam",
    href: "/san-pham?region=nam",
  },
];

// Banner đầu trang chủ, bố cục kiểu tạp chí ẩm thực: cột chữ trên nền màu của miền, ảnh để nguyên (không phủ lớp mờ),
// phía dưới là "mục lục" bốn trang: bấm để mở, vạch trên mục đang xem chạy như thanh tiến trình rồi sang trang kế.
// Mỗi trang ở lại 3 giây (animate-progress trong tailwind.config.ts). Tạm dừng khi rê chuột / đưa bàn phím vào banner,
// hoặc bằng nút tạm dừng. Người bật "giảm chuyển động" thì banner không tự chuyển, chỉ đổi khi bấm.
export default function HeroBanner() {
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false); // nút tạm dừng
  const autoplay = !reducedMotion && !stopped;

  const go = (index: number) => setActive((index + slides.length) % slides.length);

  return (
    <section aria-roledescription="carousel" aria-label="Đặc sản ba miền" className="mx-auto w-full max-w-container px-4 pt-4 md:px-6 md:pt-6 lg:px-8">
      {/* Tiêu đề trang (chỉ cho trình đọc màn hình và công cụ tìm kiếm); chữ lớn nằm trong các trang của banner */}
      <h1 className="sr-only">Đặc sản 3 Miền: quà quê từ Bắc vào Nam</h1>
      <div
        // overflow-clip (không phải overflow-hidden): khung không bao giờ bị cuộn ngang khi bấm nút hoặc đưa bàn phím vào
        className="group/hero overflow-clip rounded-3xl border border-line bg-white shadow-card"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
        }}
      >
        <div className="relative">
          {/* Các trang chồng lên nhau trong cùng một ô lưới: khung cao bằng trang cao nhất nên không giật khi đổi trang */}
          <div className="grid grid-cols-[minmax(0,1fr)]">
            {slides.map((slide, index) => {
              const isActive = index === active;
              return (
                <div
                  key={slide.key}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} / ${slides.length}: ${slide.tab}`}
                  inert={!isActive}
                  className={`grid grid-cols-[minmax(0,1fr)] transition-opacity duration-700 ease-out [grid-area:1/1] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className={`order-2 flex flex-col justify-center p-6 sm:p-10 lg:order-1 lg:py-14 lg:pl-12 lg:pr-8 xl:pl-16 ${slide.paper}`}>
                    {/* key: chữ của trang vừa mở chạy lại hiệu ứng hiện lên */}
                    <div key={isActive ? "on" : "off"} className={isActive ? "motion-safe:animate-fade-up" : undefined}>
                      <h2 className="font-display text-[2.75rem]/[1.1] font-bold tracking-tight text-ink sm:text-6xl/[1.08] xl:text-7xl/[1.08]">
                        {slide.title}
                        <span
                          className={`mt-1 block whitespace-nowrap font-[family-name:var(--font-brand)] text-[2rem]/[1.25] font-semibold italic tracking-normal sm:text-[2.75rem]/[1.25] xl:text-5xl/[1.25] ${slide.accentClass}`}
                        >
                          {slide.accent}
                        </span>
                      </h2>
                      <p className="mt-4 max-w-[26rem] text-ink-muted sm:text-lg">{slide.intro}</p>
                      <Link href={slide.href} className={`${btnBase} ${btnPrimary} mt-6 shadow-md sm:mt-8`}>
                        {slide.cta}
                        <Icon name="arrow" size={18} />
                      </Link>
                    </div>
                  </div>
                  <div className="relative order-1 aspect-[4/3] overflow-clip bg-surface sm:aspect-[16/9] lg:order-2 lg:aspect-auto lg:min-h-[520px]">
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      preload={index === 0}
                      sizes="(min-width: 1024px) 940px, (min-width: 640px) 100vw, 135vw"
                      className={`object-cover object-[80%_center] transition-transform duration-[6000ms] ease-linear ${isActive ? "motion-safe:scale-105" : "scale-100"}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <HeroDecor />

          {/* Trước / dừng / sau: góc trên ảnh (điện thoại, ảnh nằm trên), góc dưới phải ảnh (từ lg) */}
          {/* Bình thường mờ và nền gần trong suốt để không che ảnh; rõ lên khi rê chuột vào banner hoặc khi bàn phím đang ở trên nút */}
          <div className="absolute right-3 top-3 flex gap-1 rounded-full bg-white/30 p-1 opacity-60 transition duration-300 focus-within:bg-white/90 focus-within:opacity-100 group-hover/hero:bg-white/90 group-hover/hero:opacity-100 lg:bottom-4 lg:right-4 lg:top-auto">
            <button type="button" onClick={() => go(active - 1)} aria-label="Ảnh trước" className={controlButton}>
              <Icon name="chevron-left" size={20} />
            </button>
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setStopped(!stopped)}
                aria-label={stopped ? "Tiếp tục tự chuyển ảnh" : "Tạm dừng tự chuyển ảnh"}
                className={controlButton}
              >
                <Icon name={stopped ? "play" : "pause"} size={18} />
              </button>
            )}
            <button type="button" onClick={() => go(active + 1)} aria-label="Ảnh sau" className={controlButton}>
              <Icon name="chevron-right" size={20} />
            </button>
          </div>
        </div>

        {/* Mục lục bốn trang */}
        <div className="grid grid-cols-4 border-t border-line">
          {slides.map((slide, index) => {
            const isActive = index === active;
            return (
              <button
                key={slide.key}
                type="button"
                onClick={() => go(index)}
                aria-label={`Xem ảnh: ${slide.tab}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative min-h-14 px-1 text-xs font-semibold transition-colors duration-200 focus-visible:-outline-offset-4 sm:text-base ${
                  isActive ? "text-ink" : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 overflow-hidden">
                  {isActive &&
                    (autoplay ? (
                      // Vạch chạy hết thì sang trang kế tiếp. key: chạy lại từ đầu mỗi khi đổi trang.
                      <span
                        key={active}
                        onAnimationEnd={() => go(active + 1)}
                        className="block h-full origin-left animate-progress bg-primary"
                        style={{ animationPlayState: hovered ? "paused" : "running" }}
                      />
                    ) : (
                      <span className="block h-full bg-primary" />
                    ))}
                </span>
                {slide.tab}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const controlButton =
  "inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-primary hover:text-white";
