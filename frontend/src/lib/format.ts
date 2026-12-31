export function formatVnd(amount: number | undefined | null): string {
  if (amount == null) return "0₫";
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "₫";
}

export function formatNumber(value: number | undefined | null): string {
  if (value == null) return "0";
  return new Intl.NumberFormat("vi-VN").format(Math.round(value));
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

export function formatShortDate(isoDate?: string | null): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return isoDate;
}

export function formatCountdown(targetIso?: string | null, nowMs: number = Date.now()): string {
  if (!targetIso) return "";
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "Đã kết thúc";
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const hms = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return days > 0 ? `${days} ngày ${hms}` : hms;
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

export const CONDITION_LABEL: Record<string, string> = {
  NM: "NM (Gần như mới)",
  LP: "LP (Xước nhẹ)",
  MP: "MP (Đã dùng vừa)",
  HP: "HP (Đã dùng nhiều)",
  SEALED: "Nguyên seal",
  GRADED: "Đã chấm điểm (Slab)",
  NEW: "Mới nguyên hộp"
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  VIETQR: "Chuyển khoản VietQR",
  MOMO: "Ví MoMo",
  COD: "Thanh toán khi nhận hàng (COD)"
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  UNPAID: "Chưa thanh toán",
  PENDING: "Đang chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  REFUNDED: "Đã hoàn tiền"
};

export const RETURN_REASON_LABEL: Record<string, string> = {
  DAMAGED_IN_TRANSIT: "Hư hại khi vận chuyển",
  CONDITION_MISMATCH: "Tình trạng không đúng mô tả",
  WRONG_ITEM: "Giao sai sản phẩm / ngôn ngữ",
  SUSPECTED_FAKE: "Nghi ngờ không chính hãng"
};

export const RETURN_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ xử lý",
  APPROVED: "Đã duyệt đổi trả",
  REJECTED: "Từ chối",
  REFUNDED: "Đã hoàn tiền"
};

export const REFUND_METHOD_LABEL: Record<string, string> = {
  POKE_POINT: "Ví điểm thưởng",
  BANK_TRANSFER: "Chuyển khoản ngân hàng"
};

export const POINT_TX_LABEL: Record<string, string> = {
  EARN_CHECKIN: "Điểm danh hàng ngày",
  EARN_ORDER: "Hoàn điểm đơn hàng",
  EARN_REVIEW: "Thưởng đánh giá sản phẩm",
  EARN_REFUND: "Hoàn tiền vào ví điểm",
  REFUND_CANCEL: "Hoàn lại điểm do hủy đơn",
  SPEND_ORDER: "Dùng điểm giảm giá đơn",
  ADMIN_ADJUST: "Điều chỉnh từ hệ thống"
};

export const VOUCHER_TYPE_LABEL: Record<string, string> = {
  FIXED_AMOUNT: "Giảm tiền trực tiếp",
  PERCENTAGE: "Giảm theo %",
  FREE_SHIPPING: "Miễn phí vận chuyển"
};

export const VOUCHER_SCOPE_LABEL: Record<string, string> = {
  ALL: "Toàn cửa hàng",
  PRODUCT_TYPE: "Theo danh mục",
  SET: "Theo bộ mở rộng"
};

export const FLASH_SALE_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Đang diễn ra",
  UPCOMING: "Sắp mở bán",
  ENDED: "Đã kết thúc",
  PAUSED: "Tạm ngưng"
};

export const INVENTORY_CHANGE_LABEL: Record<string, string> = {
  RESTOCK: "Nhập kho",
  ADJUST: "Điều chỉnh kho",
  RESERVE: "Giữ chỗ đơn",
  RELEASE: "Nhả giữ chỗ",
  COMMIT: "Xuất bán",
  SALE_DEDUCT: "Xuất bán trực tiếp",
  CANCEL_RESTOCK: "Nhập kho do hủy đơn",
  RETURN_RESTOCK: "Nhập kho hàng hoàn"
};

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Quản trị viên",
  STAFF_WAREHOUSE: "Nhân viên kho",
  STAFF_CSKH: "Nhân viên CSKH",
  CUSTOMER: "Khách hàng"
};

export const BLOG_STATUS_LABEL: Record<string, string> = {
  PUBLISHED: "Đã xuất bản",
  DRAFT: "Bản nháp",
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  HIDDEN: "Đã ẩn"
};

export const CHAT_STATUS_LABEL: Record<string, string> = {
  OPEN: "Đang mở",
  CLOSED: "Đã đóng"
};

export const ACTOR_LABEL: Record<string, string> = {
  PAYMENT_GATEWAY: "Cổng thanh toán",
  SYSTEM: "Hệ thống",
  ADMIN: "Quản trị viên",
  AUTO_EXPIRE: "Tự động hết hạn"
};

export const EMAIL_TYPE_LABEL: Record<string, string> = {
  OTP: "Mã xác thực OTP",
  WELCOME: "Chào mừng thành viên",
  PASSWORD_RESET: "Đặt lại mật khẩu",
  ORDER_CREATED: "Xác nhận đơn hàng",
  PAYMENT_CONFIRMED: "Biên nhận thanh toán",
  ORDER_STATUS: "Cập nhật đơn hàng"
};

export const EMAIL_STATUS_LABEL: Record<string, string> = {
  SENT_SMTP: "Đã gửi SMTP",
  SIMULATED: "Lưu hộp thư hệ thống",
  FAILED: "Gửi SMTP thất bại"
};

export function formatVariantSummary(raw?: string | null): string {
  if (!raw) return "Tiêu chuẩn";
  const normalized = raw.replace(/\s*•\s*/g, " · ").trim();
  const upper = normalized.toUpperCase();
  if (upper === "NA · NA · NEW" || upper === "NA · NA · NA") {
    return "Phụ kiện · Mới nguyên hộp";
  }
  if (upper.endsWith("· SEALED · SEALED")) {
    return normalized.replace(/·\s*SEALED\s*·\s*SEALED/i, "· Nguyên seal");
  }
  return normalized
    .replace(/\bALT_ART\b/g, "Alt Art")
    .replace(/\bFULL_ART\b/g, "Full Art")
    .replace(/\bREVERSE_HOLO\b/g, "Reverse Holo")
    .replace(/\bHOLO\b/g, "Holo")
    .replace(/\bNORMAL\b/g, "Thường");
}

export const VIETNAM_PROVINCES: string[] = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Hải Phòng",
  "Bình Dương",
  "Đồng Nai",
  "Bà Rịa - Vũng Tàu",
  "Khánh Hòa",
  "Thừa Thiên Huế",
  "Lâm Đồng",
  "Nghệ An",
  "Thanh Hóa",
  "Bắc Ninh",
  "Quảng Ninh",
  "Long An",
  "Tiền Giang",
  "Kiên Giang",
  "Đắk Lắk",
  "Bình Định"
];
