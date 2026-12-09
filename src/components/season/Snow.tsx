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

type Flake = {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  angle: number;
  spin: number; // radian mỗi giây (chấm tuyết không xoay)
  alpha: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

// Ba kiểu tinh thể: các cặp nhánh phụ [cách tâm, độ dài] trên mỗi cánh (cánh dài 42 trong khung 96)
const crystalBranches = [
  [[18, 13], [31, 8]],
  [[15, 7], [27, 14]],
  [[24, 17], [35, 7]],
];

// Hình được vẽ sẵn MỘT lần rồi chỉ việc dán lại (rất nhẹ). Nét trắng đè lên nét xám xanh rộng hơn một chút,
// nên bông tuyết trắng có viền rất mảnh, thấy được trên nền trắng mà không nhòe.
function makeSprite(size: number, draw: (context: CanvasRenderingContext2D) => void) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = size;
  const context = sprite.getContext("2d");
  if (context) {
    context.translate(size / 2, size / 2);
    draw(context);
  }
  return sprite;
}

function crystalSprite(frost: string, branches: number[][]) {
  return makeSprite(96, (context) => {
    context.beginPath();
    for (let arm = 0; arm < 6; arm++) {
      context.save();
      context.rotate((arm * Math.PI) / 3);
      context.moveTo(0, 0);
      context.lineTo(0, -42);
      for (const [at, length] of branches) {
        for (const side of [-1, 1]) {
          context.moveTo(0, -at);
          context.lineTo(side * length * 0.82, -at - length * 0.57); // nhánh nghiêng 55° so với cánh
        }
      }
      context.restore();
    }
    context.lineCap = "round";
    for (const [color, width] of [[frost, 8], ["#fff", 4]] as const) {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.stroke();
    }
  });
}

// Chấm tuyết li ti: tô đặc màu xám xanh nhạt (chấm trắng có viền ở cỡ này trông như vòng rỗng, giống bong bóng)
function dotSprite(ice: string) {
  return makeSprite(24, (context) => {
    context.beginPath();
    context.arc(0, 0, 11, 0, Math.PI * 2);
    context.fillStyle = ice;
    context.fill();
  });
}

function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const token = (name: string) => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(" ").join(",")})`;
    const crystals = crystalBranches.map((branches) => crystalSprite(token("--c-xmas-frost"), branches));
    const dot = dotSprite(token("--c-xmas-ice"));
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

    // Vài bông lớn thấy rõ hình tinh thể, còn lại là chấm tuyết li ti. Điện thoại ít bông hơn máy tính.
    const phone = width < 640;
    const crystalCount = phone ? 7 : 18;
    const count = phone ? 24 : 60;
    const flakes: Flake[] = Array.from({ length: count }, (_, index) => {
      const crystal = index < crystalCount;
      const size = crystal ? between(16, 30) : between(2.5, 5);
      return {
        sprite: crystal ? crystals[index % crystals.length] : dot,
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        speed: crystal ? 16 + size * 1.4 + between(0, 10) : between(22, 46), // px/giây
        sway: between(6, 26),
        swaySpeed: between(0.4, 1.3),
        phase: between(0, Math.PI * 2),
        angle: between(0, Math.PI * 2),
        spin: crystal ? between(0.15, 0.6) * (Math.random() < 0.5 ? -1 : 1) : 0,
        alpha: between(0.8, 1),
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
        flake.angle += flake.spin * seconds;
        if (flake.y > height + flake.size) {
          flake.y = -flake.size;
          flake.x = Math.random() * width;
        }
        context!.save();
        context!.globalAlpha = flake.alpha;
        context!.translate(flake.x + Math.sin(flake.phase) * flake.sway, flake.y);
        context!.rotate(flake.angle);
        context!.drawImage(flake.sprite, -flake.size / 2, -flake.size / 2, flake.size, flake.size);
        context!.restore();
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
