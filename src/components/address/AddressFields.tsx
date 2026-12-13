"use client";

import WardCombobox from "@/components/address/WardCombobox";
import { provinces } from "@/data/provinces";
import { ADDRESS_MAX_LENGTH, type AddressErrors } from "@/lib/address";
import type { SavedAddress } from "@/types";

const fieldStyle =
  "h-12 w-full rounded-lg border bg-white px-4 text-ink transition-colors duration-200 placeholder:text-[#686D69] focus:outline-none focus:ring-[3px]";
const fieldOk = "border-line focus:border-primary focus:ring-primary-soft";
const fieldBad = "border-sale focus:border-sale focus:ring-sale/20";

type AddressFieldsProps = {
  idPrefix: string; // id của các ô: `${idPrefix}province`, `${idPrefix}ward`, `${idPrefix}street`
  value: SavedAddress;
  errors: AddressErrors;
  onChange: (field: keyof SavedAddress, value: string) => void;
  // Lớp của ô "Số nhà, tên đường". Mặc định chiếm cả hai cột; form hẹp đổi số cột của lưới thì đổi theo (xem AddressSection)
  streetClassName?: string;
};

// Ba ô địa chỉ 2 cấp: Tỉnh/Thành phố (chọn trong 34 tỉnh) → Xã/Phường/Đặc khu (chọn trong danh sách của tỉnh đó) → Số nhà, tên đường.
// Đặt trong một lưới 2 cột (sm:grid-cols-2) của form cha.
export default function AddressFields({ idPrefix, value, errors, onChange, streetClassName = "sm:col-span-2" }: AddressFieldsProps) {
  const id = (field: keyof SavedAddress) => `${idPrefix}${field}`;
  const describedBy = (field: keyof SavedAddress) => (errors[field] ? `${id(field)}-error` : undefined);
  const error = (field: keyof SavedAddress) =>
    errors[field] && (
      <p id={`${id(field)}-error`} className="mt-1.5 text-sm text-sale">
        {errors[field]}
      </p>
    );

  return (
    <>
      <div>
        <label htmlFor={id("province")} className="mb-2 block font-medium text-ink">
          Tỉnh / Thành phố
        </label>
        <select
          id={id("province")}
          value={value.province}
          autoComplete="address-level1"
          onChange={(event) => {
            onChange("province", event.target.value);
            // Đổi tỉnh thì xã/phường cũ không còn đúng
            if (event.target.value !== value.province) onChange("ward", "");
          }}
          aria-invalid={errors.province ? true : undefined}
          aria-describedby={describedBy("province")}
          className={`${fieldStyle} ${errors.province ? fieldBad : fieldOk}`}
        >
          <option value="">Chọn tỉnh / thành phố</option>
          {provinces.map((province) => (
            <option key={province} value={province}>
              {province}
            </option>
          ))}
        </select>
        {error("province")}
      </div>

      <div>
        <label htmlFor={id("ward")} className="mb-2 block font-medium text-ink">
          Xã / Phường / Đặc khu
        </label>
        <WardCombobox
          id={id("ward")}
          province={value.province}
          value={value.ward}
          className={`${fieldStyle} ${errors.ward ? fieldBad : fieldOk}`}
          invalid={Boolean(errors.ward)}
          describedBy={describedBy("ward")}
          onChange={(ward) => onChange("ward", ward)}
        />
        {error("ward")}
      </div>

      <div className={streetClassName}>
        <label htmlFor={id("street")} className="mb-2 block font-medium text-ink">
          Số nhà, tên đường
        </label>
        <input
          id={id("street")}
          value={value.street}
          maxLength={ADDRESS_MAX_LENGTH.street}
          autoComplete="street-address"
          placeholder="Ví dụ: 12 Lê Lợi, ấp 3"
          onChange={(event) => onChange("street", event.target.value)}
          aria-invalid={errors.street ? true : undefined}
          aria-describedby={describedBy("street")}
          className={`${fieldStyle} ${errors.street ? fieldBad : fieldOk}`}
        />
        {error("street")}
      </div>
    </>
  );
}
