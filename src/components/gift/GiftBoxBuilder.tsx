"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import GiftBoxStage from "@/components/gift/GiftBoxStage";
import GiftCriteria from "@/components/gift/GiftCriteria";
import GiftPickCard from "@/components/gift/GiftPickCard";
import GiftPicker, { giftTabId } from "@/components/gift/GiftPicker";
import GiftSummary, { GiftBottomBar } from "@/components/gift/GiftSummary";
import Icon from "@/components/ui/Icon";
import LoadingState from "@/components/ui/LoadingState";
import { btnBase, btnSecondary, btnSmall } from "@/components/ui/buttons";
import { useStore } from "@/context/StoreContext";
import {
  ANY,
  activeCriteria,
  eligibleProducts,
  emptySlotMessage,
  noMatchAnywhereMessage,
  offCriteriaNote,
  randomPick,
  suggestBox,
  type BoxCriteria,
} from "@/lib/giftBox";
import { regionKeys, regions } from "@/lib/regions";
import { ratingsByProduct, soldCounts } from "@/lib/reviews";
import type { Product, Region } from "@/types";

// Lựa chọn của khách cho từng miền: null = chưa đụng tới (theo món tự ghép nếu đang bật), EMPTY = khách đã bỏ món khỏi ô
type Choice = Record<Region, string | null>;
const noChoice: Choice = { bac: null, trung: null, nam: null };
// Miền nào đang mở "Xem tất cả món" (khi có tiêu chí, mặc định chỉ hiện món hợp lựa chọn)
const noShowAll: Record<Region, boolean> = { bac: false, trung: false, nam: false };
const EMPTY = "";

// "Hộp quà ba miền": hộp bắt đầu TRỐNG, khách chọn từng món (mỗi miền một món). Hệ thống chỉ ghép sẵn khi khách CHỦ ĐỘNG
// yêu cầu: đến từ trang chủ với dịp / ngân sách, chọn dịp / ngân sách ở đây, hoặc bấm "Gợi ý ngẫu nhiên".
// Khách đổi hay bỏ từng ô tùy ý rồi thêm cả hộp (đủ 3 món) vào giỏ, và được chuyển sang giỏ hàng.
// Ở bước thanh toán, khách tích "Gói quà và kèm thiệp" để được gói chung một hộp và in lời nhắn (miễn phí).
// initial: dịp và ngân sách chọn sẵn từ trang chủ (?dip=…&ngan-sach=…), hoặc "bất kỳ" khi vào thẳng trang này.
export default function GiftBoxBuilder({ initial }: { initial: BoxCriteria }) {
  const router = useRouter();
  const { isReady, products, orders, reviews, productViews, addManyToCart } = useStore();
  const [criteria, setCriteria] = useState<BoxCriteria>(initial);
  const byRegion = Object.fromEntries(
    // Món hết hàng không chọn được cho hộp quà
    regionKeys.map((key) => [key, products.filter((p) => p.region === key && p.stock > 0)])
  ) as Record<Region, Product[]>;
  // null = dùng món hệ thống ghép sẵn; khách bấm chọn thì lưu lựa chọn của khách
  const [chosen, setChosen] = useState<Choice>(noChoice);
  // Có dùng món tự ghép (suggestBox) để điền các ô chưa chọn không. Chỉ khi khách yêu cầu: xem chú thích đầu file.
  const [autoFill, setAutoFill] = useState(activeCriteria(initial) > 0);
  const [showAll, setShowAll] = useState(noShowAll);
  // Món vừa bỏ khỏi ô: vẫn nằm trong danh sách dù ngoài tiêu chí, để bấm lại là chọn lại được
  const [removed, setRemoved] = useState<Choice>(noChoice);
  const [tab, setTab] = useState<Region>("bac");

  if (!isReady) return <LoadingState text="Đang tải đặc sản…" />;

  // Món ghép sẵn theo dịp + ngân sách; đổi dịp hay ngân sách thì ghép lại từ đầu (bỏ các lựa chọn tay)
  const sold = soldCounts(orders);
  const ratings = ratingsByProduct(reviews);
  const auto = suggestBox(products, criteria, sold, productViews);
  const activeCount = activeCriteria(criteria);
  // Món khớp đủ dịp + ngân sách của từng miền (chưa chọn tiêu chí thì là mọi món còn hàng)
  const eligible = Object.fromEntries(
    regionKeys.map((key) => [key, eligibleProducts(products, key, criteria)])
  ) as Record<Region, Product[]>;
  const picks = regionKeys.map((key) => {
    const id = chosen[key] === EMPTY ? null : (chosen[key] ?? (autoFill ? (auto[key]?.id ?? null) : null));
    return { region: key, product: byRegion[key].find((p) => p.id === id) };
  });
  const count = picks.filter((pick) => pick.product).length;
  const complete = count === picks.length;
  // Miền không có món nào khớp đủ tiêu chí: ô được để trống, hộp vẫn thêm vào giỏ được với các ô đã có món
  const noMatch = (region: Region) => activeCount > 0 && eligible[region].length === 0;
  const canAdd = count > 0 && picks.every((pick) => pick.product || noMatch(pick.region));
  // Cả ba miền đều không có món khớp (ví dụ mở thẳng URL có tổ hợp trống): khung hộp gộp lại thành một câu
  const allEmpty = activeCount > 0 && regionKeys.every(noMatch);
  const total = picks.reduce((sum, pick) => sum + (pick.product?.price ?? 0), 0);

  // Chọn một dịp / ngân sách cụ thể thì ghép lại từ đầu (bỏ các lựa chọn tay). Chọn lại "bất kỳ" thì KHÔNG xóa món khách đã
  // tự chọn: còn tiêu chí kia thì chỉ ghép lại các ô chưa có món; cả hai đều "bất kỳ" thì thôi tự ghép, giữ các món tự chọn.
  function changeCriteria(patch: Partial<BoxCriteria>) {
    const next = { ...criteria, ...patch };
    const specific = Object.values(patch).some((value) => value !== ANY);
    setCriteria(next);
    setAutoFill(activeCriteria(next) > 0);
    setChosen(specific ? noChoice : (Object.fromEntries(regionKeys.map((key) => [key, chosen[key] === EMPTY ? null : chosen[key]])) as Choice));
    setShowAll(noShowAll);
    setRemoved(noChoice);
  }

  function choose(region: Region, productId: string) {
    setChosen({ ...chosen, [region]: productId });
    setRemoved({ ...removed, [region]: null });
  }

  // Bỏ món khỏi ô (kể cả món tự ghép): ô trở về trống và KHÔNG tự ghép món khác vào
  function removePick(region: Region) {
    setChosen({ ...chosen, [region]: EMPTY });
    setRemoved({ ...removed, [region]: picks.find((pick) => pick.region === region)?.product?.id ?? null });
  }

  // Bấm một ngăn của hộp (hoặc một món trong tóm tắt): mở tab của miền đó, đưa con trỏ tới tab và cuộn mượt tới danh sách
  // (scroll-padding của html chừa chỗ cho Header dính, xem globals.css)
  function openRegion(region: Region) {
    setTab(region);
    document.getElementById(giftTabId(region))?.focus({ preventScroll: true });
    document.getElementById("gift-pickers")?.scrollIntoView({ block: "start" });
  }

  // "Gợi ý ngẫu nhiên": có dịp / ngân sách thì chỉ bốc trong các món khớp đủ (cố tránh món đang nằm trong ô);
  // chưa chọn tiêu chí nào thì mỗi miền một món còn hàng bất kỳ như cũ
  function surprise() {
    setAutoFill(true);
    const next = {} as Choice;
    for (const { region, product } of picks) {
      const pick = activeCount > 0 ? randomPick(eligible[region], product?.id ?? null) : randomPick(byRegion[region], null);
      next[region] = pick?.id ?? null;
    }
    setChosen(next);
    setRemoved(noChoice);
  }

  // Thêm cả hộp rồi chuyển thẳng sang giỏ hàng (các món được tick sẵn)
  function addBox() {
    const ids = picks.flatMap((pick) => (pick.product ? [pick.product.id] : []));
    if (addManyToCart(ids, "Đã thêm Hộp quà ba miền vào giỏ hàng")) router.push("/gio-hang");
  }

  // Dòng đầu mỗi tab miền (chỉ khi có tiêu chí): món trong ô hợp lựa chọn, món khách tự chọn ngoài khung,
  // hoặc vì sao ô trống. `warn` = câu cần khách để ý (màu vàng đất thay cho màu chè).
  function reasonFor(region: Region, product: Product | undefined) {
    if (activeCount === 0) return null;
    if (product) {
      const note = offCriteriaNote(product, criteria);
      if (note) return { text: note, warn: true };
      const text = ["Đúng dịp", "Đúng ngân sách"]
        .filter((_, index) => (index === 0 ? criteria.occasion !== ANY : criteria.budget !== ANY))
        .join(" · ");
      return { text, warn: false };
    }
    return noMatch(region) ? { text: emptySlotMessage(regions[region].label, criteria), warn: true } : null;
  }

  const addLabel = complete
    ? "Thêm hộp quà vào giỏ"
    : canAdd
      ? `Thêm hộp quà (${count} món) vào giỏ`
      : allEmpty
        ? "Chưa có món phù hợp"
        : `Chọn thêm ${picks.length - count} món`;
  const emptyByCriteria = picks.filter((pick) => !pick.product && noMatch(pick.region));
  const offNote = (product: Product | undefined) => (product && activeCount > 0 ? offCriteriaNote(product, criteria) : null);
  const summary = { picks, total, canAdd, addLabel, onAdd: addBox, onOpen: openRegion };

  return (
    <>
      {/* Đầu trang: hình hộp ba ngăn bên trái, dịp tặng và ngân sách bên phải */}
      <section
        aria-label="Hộp quà và lựa chọn"
        className="grid grid-cols-[minmax(0,1fr)] gap-1 rounded-3xl border border-gold-light/50 bg-gold-soft p-2 sm:p-3 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-3 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
      >
        <div className="flex min-w-0 flex-col justify-center p-1 md:p-5 xl:p-3">
          <GiftBoxStage picks={picks} noMatch={noMatch} onOpen={openRegion} onRemove={removePick} />
          {/* Ô trống vì miền đó không có món khớp đủ lựa chọn; trống cả ba miền thì một câu chung và nút bỏ tiêu chí */}
          <div role="status">
            {allEmpty ? (
              <div className="mx-auto mt-3 max-w-[30rem] rounded-xl bg-white p-3 text-center text-sm text-gold-ink">
                <p className="text-balance">{noMatchAnywhereMessage(criteria, true)}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {criteria.budget !== ANY && (
                    <button type="button" onClick={() => changeCriteria({ budget: ANY })} className={`${btnBase} ${btnSecondary} ${btnSmall}`}>
                      Bỏ ngân sách
                    </button>
                  )}
                  {criteria.occasion !== ANY && (
                    <button type="button" onClick={() => changeCriteria({ occasion: ANY })} className={`${btnBase} ${btnSecondary} ${btnSmall}`}>
                      Bỏ dịp tặng
                    </button>
                  )}
                </div>
              </div>
            ) : (
              emptyByCriteria.length > 0 && (
                <ul className="mx-auto mt-3 max-w-[30rem] space-y-1 rounded-xl bg-white p-3 text-center text-sm text-gold-ink">
                  {emptyByCriteria.map((pick) => (
                    <li key={pick.region} className="text-balance">
                      {emptySlotMessage(regions[pick.region].label, criteria)}
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
        </div>
        <GiftCriteria products={products} criteria={criteria} onChange={changeCriteria} onSurprise={surprise} />
      </section>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:mt-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div id="gift-pickers" className="min-w-0">
          <GiftPicker
            active={tab}
            onSelect={setTab}
            status={(region) => (picks.find((pick) => pick.region === region)?.product ? "picked" : noMatch(region) ? "missing" : "empty")}
          >
            {(region) => {
              const picked = picks.find((pick) => pick.region === region)?.product;
              const reason = reasonFor(region, picked);
              const eligibleIds = new Set(eligible[region].map((product) => product.id));
              // Có tiêu chí thì mặc định chỉ hiện món hợp lựa chọn (cộng món đang nằm trong ô hoặc vừa bỏ ra, để khách không "mất" món của mình)
              const filtered = activeCount > 0 && !showAll[region];
              const list = filtered
                ? byRegion[region].filter((product) => eligibleIds.has(product.id) || product.id === picked?.id || product.id === removed[region])
                : byRegion[region];
              const canExpand = activeCount > 0 && eligible[region].length < byRegion[region].length;
              if (byRegion[region].length === 0) return <p className="text-ink-muted">Miền này hiện chưa có sản phẩm.</p>;
              return (
                <>
                  {/* Món trong ô có hợp dịp / ngân sách không, hoặc vì sao ô trống */}
                  {reason && (
                    <p
                      className={`mb-2 text-sm font-medium md:mb-3 ${reason.warn ? "text-gold-ink" : "text-che"} ${
                        list.length === 0 ? "rounded-2xl border border-dashed border-gold bg-gold-soft px-4 py-8 text-center" : ""
                      }`}
                    >
                      {reason.text}
                    </p>
                  )}
                  <fieldset className="m-0 min-w-0 border-0 p-0">
                    <legend className="sr-only">Món {regions[region].label} trong hộp quà</legend>
                    <div id={`gift-list-${region}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                      {list.map((product, index) => (
                        <GiftPickCard
                          key={product.id}
                          product={product}
                          picked={product.id === picked?.id}
                          matches={activeCount > 0 && eligibleIds.has(product.id)}
                          offNote={offNote(product)}
                          sold={sold.get(product.id) ?? 0}
                          rating={ratings.get(product.id)}
                          eager={region === "bac" && index < 4}
                          onToggle={() => (product.id === picked?.id ? removePick(region) : choose(region, product.id))}
                        />
                      ))}
                    </div>
                  </fieldset>
                  {canExpand && (
                    <button
                      type="button"
                      aria-expanded={showAll[region]}
                      aria-controls={`gift-list-${region}`}
                      onClick={() => {
                        setShowAll({ ...showAll, [region]: !showAll[region] });
                        setRemoved({ ...removed, [region]: null });
                      }}
                      className={`${list.length > 0 ? "mt-4" : ""} ${btnBase} ${btnSecondary} ${btnSmall} w-full !whitespace-normal text-center`}
                    >
                      {showAll[region] ? "Chỉ xem món hợp lựa chọn" : `Xem tất cả món miền này (${byRegion[region].length})`}
                      <Icon
                        name="chevron-down"
                        size={16}
                        className={`transition-transform duration-200 motion-reduce:transition-none ${showAll[region] ? "rotate-180" : ""}`}
                      />
                    </button>
                  )}
                </>
              );
            }}
          </GiftPicker>
        </div>
        <GiftSummary {...summary} onRemove={removePick} offNote={(pick) => offNote(pick.product)} />
      </div>
      <GiftBottomBar {...summary} />
    </>
  );
}
