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
  PENDING_PAYMENT: { label: "Chờ thanh toán", color: "bg-neutral-100 text-neutral-800 border-neutral-300" },
  PENDING_CONFIRM: { label: "Chờ xác nhận", color: "bg-neutral-100 text-neutral-800 border-neutral-300" },
  CONFIRMED: { label: "Đã xác nhận", color: "bg-neutral-900 text-white border-neutral-900" },
  PACKING: { label: "Đang đóng gói", color: "bg-neutral-100 text-black border-neutral-400" },
  SHIPPING: { label: "Đang vận chuyển", color: "bg-neutral-100 text-black border-neutral-400" },
  DELIVERED: { label: "Đã giao hàng", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  COMPLETED: { label: "Hoàn thành", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  CANCELLED: { label: "Đã hủy", color: "bg-neutral-100 text-neutral-500 border-neutral-200" },
  RETURN_REQUESTED: { label: "Yêu cầu đổi trả", color: "bg-neutral-100 text-neutral-800 border-neutral-400" },
  RETURN_APPROVED: { label: "Đã duyệt đổi trả", color: "bg-neutral-900 text-white border-neutral-900" },
  RETURN_REJECTED: { label: "Từ chối đổi trả", color: "bg-red-50 text-red-700 border-red-200" },
  REFUNDED: { label: "Đã hoàn tiền", color: "bg-neutral-100 text-neutral-700 border-neutral-300" }
};

export const PRODUCT_TYPE_LABEL: Record<string, string> = {
  SINGLE: "Thẻ lẻ",
  SEALED: "Sản phẩm Sealed",
  GRADED: "Thẻ chấm điểm",
  ACCESSORY: "Phụ kiện"
};
