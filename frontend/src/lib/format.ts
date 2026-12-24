export function formatVnd(amount: number | undefined | null): string {
  if (amount == null) return "0₫";
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "₫";
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export const ORDER_STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", color: "bg-amber-100 text-amber-800 border-amber-200" },
  PENDING_CONFIRM: { label: "Chờ xác nhận", color: "bg-sky-100 text-sky-800 border-sky-200" },
  CONFIRMED: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-800 border-blue-200" },
  PACKING: { label: "Đang đóng gói 4 lớp", color: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  SHIPPING: { label: "Đang giao hàng", color: "bg-purple-100 text-purple-800 border-purple-200" },
  DELIVERED: { label: "Đã giao hàng", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  COMPLETED: { label: "Hoàn tất", color: "bg-green-100 text-green-800 border-green-200" },
  CANCELLED: { label: "Đã hủy", color: "bg-slate-100 text-slate-600 border-slate-200" },
  RETURN_REQUESTED: { label: "Yêu cầu đổi trả", color: "bg-orange-100 text-orange-800 border-orange-200" },
  RETURN_APPROVED: { label: "Đã duyệt đổi trả", color: "bg-amber-100 text-amber-800 border-amber-200" },
  RETURN_REJECTED: { label: "Từ chối đổi trả", color: "bg-rose-100 text-rose-800 border-rose-200" },
  REFUNDED: { label: "Đã hoàn tiền", color: "bg-teal-100 text-teal-800 border-teal-200" }
};

export const PRODUCT_TYPE_LABEL: Record<string, string> = {
  SINGLE: "Thẻ lẻ (Singles)",
  SEALED: "Nguyên Seal",
  GRADED: "Thẻ Graded (Slab)",
  ACCESSORY: "Phụ kiện TCG"
};
