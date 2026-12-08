"use client";

import { useState } from "react";
import { actionDanger, td } from "@/components/admin/tableStyles";
import { tierStyles } from "@/components/ui/tierStyles";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatVND } from "@/lib/format";
import { tierFor } from "@/lib/loyalty";
import type { User } from "@/types";

// Một dòng của bảng tài khoản khách hàng: xem thông tin và xóa tài khoản.
// Không còn đổi vai trò: mọi tài khoản trong localStorage đều là khách hàng; quản trị viên đăng nhập riêng ở /dang-nhap-quan-tri.
// orders / spent: số đơn đã hoàn thành và tổng chi tiêu của tài khoản; rank: 1–3 nếu thuộc top khách mua nhiều nhất.
// Hạng thành viên (nhãn cạnh tên) tính từ cùng tổng chi tiêu đó (src/lib/loyalty.ts); chưa có hạng thì không có nhãn.
export default function AdminUserRow({ user, orders, spent, rank }: { user: User; orders: number; spent: number; rank?: number }) {
  const { deleteUser } = useStore();
  const [error, setError] = useState("");
  const tier = tierFor(spent);

  function handleDelete() {
    if (!window.confirm(`Xóa tài khoản ${user.email}? Đơn hàng của tài khoản này vẫn được giữ lại.`)) return;
    const result = deleteUser(user.id);
    setError(result.ok ? "" : result.message);
  }

  return (
    <tr className="group">
      <td className={`${td} font-medium`}>
        {user.name}
        {rank && (
          <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-gold-soft px-2 py-0.5 align-middle text-xs font-semibold text-gold-ink">
            Top {rank}
          </span>
        )}
        {tier && (
          <span className={`ml-2 inline-block whitespace-nowrap rounded-full px-2 py-0.5 align-middle text-xs font-semibold ${tierStyles[tier.id].fill}`}>
            Hạng {tier.label}
          </span>
        )}
      </td>
      <td className={`${td} break-all`}>{user.email}</td>
      <td className={`${td} whitespace-nowrap`}>{user.phone || "—"}</td>
      <td className={`${td} whitespace-nowrap`}>{formatDate(user.createdAt)}</td>
      <td className={`${td} text-right tabular-nums`}>{orders}</td>
      <td className={`${td} whitespace-nowrap text-right tabular-nums`}>{formatVND(spent)}</td>
      <td className={td}>
        <button type="button" onClick={handleDelete} aria-label={`Xóa tài khoản ${user.email}`} className={actionDanger}>
          Xóa
        </button>
        {error && (
          <p role="alert" className="mt-1 max-w-[260px] text-xs text-sale">
            {error}
          </p>
        )}
      </td>
    </tr>
  );
}
