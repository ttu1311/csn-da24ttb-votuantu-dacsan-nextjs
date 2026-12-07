import { regionKeys, regions } from "@/lib/regions";

// Khung vẽ 400 × 290. Ba ngăn vuông rộng 104, cách nhau 6.
const slotX = [38, 148, 258];

// Vị trí (theo phần trăm khung vẽ) để đặt nội dung HTML lên ngăn thứ `index`; `inset` = chừa viền quanh nội dung.
export function slotStyle(index: number, inset = 0) {
  return {
    left: `${(slotX[index] + inset) / 4}%`,
    top: `${((124 + inset) / 290) * 100}%`,
    width: `${(104 - inset * 2) / 4}%`,
  };
}

// Hộp quà vẽ nét mảnh, nắp hơi nghiêng, ba ngăn Bắc – Trung – Nam. Dùng chung cho trang chủ và trang Hộp quà;
// thứ nằm trong ngăn do nơi dùng đặt chồng lên bằng slotStyle.
export default function GiftBoxDrawing({ labelClass = "text-[11px]" }: { labelClass?: string }) {
  return (
    <svg viewBox="0 0 400 290" aria-hidden="true" className="block h-auto w-full">
      {/* Bóng đổ nhẹ */}
      <ellipse cx={200} cy={272} rx={186} ry={9} className="fill-brown/10" />
      <ellipse cx={200} cy={268} rx={150} ry={5} className="fill-brown/10" />
      {/* Nắp hộp, nghiêng nhẹ, hai đường viền và dải ruy băng kép */}
      <g transform="rotate(-5 200 62)" fill="none" className="stroke-brown">
        <rect x={44} y={28} width={312} height={64} rx={7} className="fill-gold-soft" strokeWidth={1.25} />
        <rect x={51} y={35} width={298} height={50} rx={4} className="stroke-brown/35" strokeWidth={0.75} />
        <path d="M193 28V92M207 28V92" className="stroke-gold" strokeWidth={1} />
        <circle cx={200} cy={60} r={13} className="fill-gold-soft stroke-gold" strokeWidth={1} />
        <path d="M200 52L208 60L200 68L192 60Z" className="stroke-gold" strokeWidth={1} />
      </g>
      {/* Thân hộp */}
      <rect x={18} y={108} width={364} height={156} rx={10} className="fill-brown-soft stroke-brown" strokeWidth={1.25} />
      <rect x={26} y={116} width={348} height={140} rx={6} fill="none" className="stroke-brown/35" strokeWidth={0.75} />
      {slotX.map((x) => (
        <rect key={x} x={x} y={124} width={104} height={104} rx={5} className="fill-white stroke-brown/60" strokeWidth={0.75} />
      ))}
      <g textAnchor="middle" className={`fill-brown font-bold uppercase tracking-[0.25em] ${labelClass}`}>
        {regionKeys.map((region, index) => (
          <text key={region} x={slotX[index] + 53} y={246}>
            {regions[region].label.replace("Miền ", "")}
          </text>
        ))}
      </g>
    </svg>
  );
}
