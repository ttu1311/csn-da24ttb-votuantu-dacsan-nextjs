// Dải đèn Giáng sinh mảnh: các đoạn dây võng 40px, mỗi đoạn một bóng. Chỉ để trang trí.
const bulbs = ["bg-xmas-red", "bg-xmas-pine", "bg-gold-light", "bg-xmas-ice"];

// 64 đoạn đủ cho màn rộng 2560px, phần thừa bị cắt theo bề rộng khung
export default function LightString({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none flex h-3.5 overflow-hidden ${className}`}>
      {Array.from({ length: 64 }, (_, index) => (
        <span key={index} className="relative h-full w-10 shrink-0">
          <svg viewBox="0 0 40 14" className="absolute inset-0 h-full w-full fill-none stroke-xmas-pine">
            <path d="M0 1Q20 9 40 1" strokeWidth="1.2" />
          </svg>
          <span
            className={`absolute left-[17px] top-[5px] h-2 w-1.5 rounded-full motion-safe:animate-glow ${bulbs[index % bulbs.length]}`}
            style={{ animationDelay: `${(index % 5) * 0.45}s` }}
          />
        </span>
      ))}
    </div>
  );
}
