"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import GiftBoxDrawing, { slotStyle } from "@/components/gift/GiftBoxDrawing";
import { useStore } from "@/context/StoreContext";
import { showcaseBox } from "@/lib/giftBox";
import { regionKeys, regions } from "@/lib/regions";

// Hộp quà vẽ nét mảnh, nắp hơi nghiêng, ba ngăn chứa ảnh thật của ba món còn hàng (mỗi miền một món), chọn ngẫu nhiên
// mỗi lần tải trang. Món chỉ được chọn sau khi dữ liệu tải xong (isReady), nên server và trình duyệt vẽ giống nhau.
export default function GiftBoxShowcase() {
  const { isReady, products } = useStore();
  const [seeds] = useState(() => regionKeys.map(() => Math.random()));
  const picks = isReady ? showcaseBox(products, seeds) : [];

  return (
    <div className="relative w-full max-w-[27rem]">
      <GiftBoxDrawing />
      {picks.map(({ region, product }, index) =>
        product ? (
          <Link
            key={region}
            href={`/san-pham/${product.id}`}
            title={product.name}
            aria-label={`${regions[region].label}: ${product.name}`}
            style={slotStyle(index, 4)}
            className="absolute aspect-square overflow-hidden rounded-[3px] motion-safe:animate-fade-in"
          >
            <Image src={product.image} fill alt="" sizes="104px" className="object-cover transition-transform duration-500 ease-out motion-safe:hover:scale-110" />
          </Link>
        ) : null
      )}
    </div>
  );
}
