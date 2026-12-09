"use client";

import { useEffect, useRef } from "react";
import Icon from "@/components/ui/Icon";
import { useStore } from "@/context/StoreContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSeason } from "@/hooks/useSeason";

// Tuyết rơi phủ toàn trang cửa hàng trong mùa Giáng sinh, kèm nút nhỏ ở góc dưới trái để tắt / bật (được nhớ lại).
// Người bật "giảm chuyển động" thì không có tuyết và không có nút.
export default function Snow() {
  const season = useSeason();
  const reducedMotion = useReducedMotion();
  const { isReady, snowEnabled, setSnowEnabled } = useStore();
  const available = season === "christmas" && !reducedMotion && isReady;

  // Chừa chỗ cho nút ở cuối trang (xem globals.css)
  useEffect(() => {
    if (!available) return;
    const root = document.documentElement;
    root.classList.add("has-snow-toggle");
    return () => root.classList.remove("has-snow-toggle");
  }, [available]);

  if (!available) return null;
  return (
    <>
      {snowEnabled && <SnowCanvas />}
      <button
        type="button"
        onClick={() => setSnowEnabled(!snowEnabled)}
        aria-pressed={snowEnabled}
        aria-label="Tuyết rơi"
        title={snowEnabled ? "Tắt tuyết rơi" : "Bật tuyết rơi"}
        className={`fixed bottom-[calc(0.75rem+var(--bottom-bar,0px))] left-3 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border bg-white shadow-card transition-colors duration-200 hover:bg-surface sm:bottom-[calc(1.5rem+var(--bottom-bar,0px))] sm:left-6 ${
          snowEnabled ? "border-xmas-pine text-xmas-pine" : "border-line text-ink-muted"
        }`}
      >
        <Icon name="snowflake" size={22} />
        {/* Đang tắt: gạch chéo qua biểu tượng */}
        {!snowEnabled && <span aria-hidden="true" className="absolute h-0.5 w-7 -rotate-45 rounded-full bg-ink-muted" />}
      </button>
    </>
  );
}

type Flake = { x: number; y: number; size: number; speed: number; sway: number; swaySpeed: number; phase: number; alpha: number };

// Vẽ sẵn MỘT bông tuyết (trắng ngả xanh rất nhạt: trắng tinh thì không thấy được trên nền trắng), rồi chỉ việc dán lại
function flakeSprite() {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const context = sprite.getContext("2d");
  if (!context) return sprite;
  const ice = getComputedStyle(document.documentElement).getPropertyValue("--c-xmas-ice").trim().split(" ").join(",");
  // Đốm mềm: giữa màu tuyết, ra ngoài mờ hẳn (giữa trắng tinh sẽ trông như bong bóng trên nền trắng)
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, "#d9eafa");
  glow.addColorStop(0.35, "#d3e6f8");
  glow.addColorStop(0.65, `rgba(${ice},0.6)`);
  glow.addColorStop(1, `rgba(${ice},0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, 32, 32);
  return sprite;
}

function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const sprite = flakeSprite();
    let width = 0;
    let height = 0;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = width * ratio;
      canvas!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    resize();

    // Điện thoại ít bông hơn máy tính
    const count = width < 640 ? 28 : 70;
    const flakes: Flake[] = Array.from({ length: count }, () => {
      const size = 6 + Math.random() * 10;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        speed: 14 + size * 3 + Math.random() * 12, // bông to rơi nhanh hơn (px/giây)
        sway: 6 + Math.random() * 20,
        swaySpeed: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.65 + Math.random() * 0.35,
      };
    });

    let frame = 0;
    let last = performance.now();
    function draw(now: number) {
      const seconds = Math.min((now - last) / 1000, 0.05); // máy bị khựng thì bông không nhảy cóc
      last = now;
      context!.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.phase += flake.swaySpeed * seconds;
        if (flake.y > height + flake.size) {
          flake.y = -flake.size;
          flake.x = Math.random() * width;
        }
        context!.globalAlpha = flake.alpha;
        context!.drawImage(sprite, flake.x + Math.sin(flake.phase) * flake.sway - flake.size / 2, flake.y - flake.size / 2, flake.size, flake.size);
      }
      frame = requestAnimationFrame(draw);
    }

    // Tab ẩn thì dừng hẳn, hiện lại thì chạy tiếp
    function onVisibilityChange() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" data-snow className="pointer-events-none fixed inset-0 z-[55] h-full w-full" />;
}
