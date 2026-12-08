import CustomerReviews from "@/components/home/CustomerReviews";
import GiftBoxStarter from "@/components/home/GiftBoxStarter";
import HeroBanner from "@/components/home/HeroBanner";
import { BestSellerShelf, FamedShelf, NewArrivalShelf } from "@/components/home/ProductShelves";
import RegionJourney from "@/components/home/RegionJourney";
import ShopPromises from "@/components/home/ShopPromises";
import TodayDeals from "@/components/home/TodayDeals";
import { PageContainer } from "@/components/layout/PageLayout";
import Reveal from "@/components/ui/Reveal";

// Trang chủ, từ trên xuống: banner kiểu tạp chí → dải cam kết → "Hành trình ba miền" → sản phẩm đang khuyến mãi →
// bán chạy (hoặc quà biếu) → sản phẩm mới → ghép hộp quà → đặc sản trứ danh → đánh giá của khách.
// Khối nào không có dữ liệu thì tự ẩn; các khối đọc sản phẩm, đơn hàng và đánh giá từ localStorage ở trình duyệt.
export default function HomePage() {
  return (
    <>
      <HeroBanner />
      <ShopPromises />
      <PageContainer className="pb-16 pt-10 lg:pb-24 lg:pt-14">
        {/* [&>:empty]:hidden: khối đã tự ẩn không để lại khoảng trống */}
        <div className="flex flex-col gap-14 lg:gap-20 [&>:empty]:hidden">
          <RegionJourney />
          <TodayDeals />
          <BestSellerShelf />
          <NewArrivalShelf />
          <Reveal>
            <GiftBoxStarter />
          </Reveal>
          <FamedShelf />
          <CustomerReviews />
        </div>
      </PageContainer>
    </>
  );
}
