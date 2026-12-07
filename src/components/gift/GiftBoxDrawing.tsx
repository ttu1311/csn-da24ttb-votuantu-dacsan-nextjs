import { regionKeys, regions } from "@/lib/regions";

// Khung vẽ rộng 400, cao VIEW_HEIGHT bắt đầu từ y = VIEW_TOP. Ba ngăn vuông rộng 104, cách nhau 6.
const VIEW_TOP = 40;
const VIEW_HEIGHT = 241;
const slotX = [38, 148, 258];

// Vị trí (theo phần trăm khung vẽ) để đặt nội dung HTML lên ngăn thứ `index`; `inset` = chừa viền quanh nội dung.
export function slotStyle(index: number, inset = 0) {
  return {
    left: `${(slotX[index] + inset) / 4}%`,
    top: `${((124 + inset - VIEW_TOP) / VIEW_HEIGHT) * 100}%`,
    width: `${(104 - inset * 2) / 4}%`,
  };
}

// Hộp quà vẽ nét mảnh, nắp hé mở, ba ngăn Bắc – Trung – Nam. Dùng chung cho trang chủ và trang Hộp quà;
// thứ nằm trong ngăn do nơi dùng đặt chồng lên bằng slotStyle.
export default function GiftBoxDrawing({ labelClass = "text-[11px]" }: { labelClass?: string }) {
  return (
    <svg viewBox={`0 ${VIEW_TOP} 400 ${VIEW_HEIGHT}`} aria-hidden="true" className="block h-auto w-full">
      {/* Bóng đổ nhẹ */}
      <ellipse cx={200} cy={272} rx={186} ry={9} className="fill-brown/10" />
      <ellipse cx={200} cy={268} rx={150} ry={5} className="fill-brown/10" />
      {/* Nắp hộp hé mở: tựa góc trái lên miệng hộp, góc phải nhấc lên; hai đường viền và dải ruy băng kép */}
      <g transform="rotate(-5 22 107)" fill="none" className="stroke-brown">
        <rect x={14} y={77} width={372} height={30} rx={6} className="fill-gold-soft" strokeWidth={1.25} />
        <rect x={20} y={82} width={360} height={20} rx={3} className="stroke-brown/35" strokeWidth={0.75} />
        <path d="M193 77V107M207 77V107" className="stroke-gold" strokeWidth={1} />
        <circle cx={200} cy={92} r={10} className="fill-gold-soft stroke-gold" strokeWidth={1} />
        <path d="M200 86L206 92L200 98L194 92Z" className="stroke-gold" strokeWidth={1} />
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
