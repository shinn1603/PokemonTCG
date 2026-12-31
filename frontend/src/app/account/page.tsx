"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Star,
  Trash2,
  CheckCircle2,
  QrCode,
  Clock,
  Copy,
  Pencil,
  Search,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Eye,
  EyeOff,
  X,
  Mail,
  ShieldCheck
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { API_BASE, apiFetch, getAccessToken } from "@/lib/api";
import { Address, EmailLogItem, OrderRecord, OtpSendResult, ProductSummary, Voucher } from "@/lib/types";
import {
  EMAIL_STATUS_LABEL,
  EMAIL_TYPE_LABEL,
  formatDateTime,
  formatNumber,
  formatVariantSummary,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  REFUND_METHOD_LABEL,
  RETURN_REASON_LABEL,
  RETURN_STATUS_LABEL
} from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import SlidingTabs from "@/components/SlidingTabs";

interface ReturnItem {
  id: number;
  orderCode: string;
  reasonCode: string;
  description: string;
  refundMethod: string;
  refundAmount: number;
  status: string;
  adminNote?: string;
  createdAt: string;
}

interface MyReviewItem {
  id: number;
  orderItemId: number;
  rating: number;
}

type AccountTabId = "orders" | "emails" | "vouchers" | "addresses" | "returns" | "wishlist" | "profile";

const ORDER_FILTERS = [
  { id: "ALL", label: "Tất cả" },
  { id: "PENDING_PAYMENT", label: "Chờ thanh toán" },
  { id: "PROCESSING", label: "Đang xử lý" },
  { id: "SHIPPING", label: "Đang giao" },
  { id: "DONE", label: "Hoàn thành" },
  { id: "CANCELLED", label: "Đã hủy / Hoàn" }
];

const CANCEL_PRESETS = [
  "Đổi ý không muốn mua nữa",
  "Muốn thay đổi địa chỉ / sản phẩm",
  "Quên áp dụng mã giảm giá",
  "Tìm thấy giá tốt hơn",
  "Lý do khác"
];

export default function AccountPage() {
  const router = useRouter();
  const { user, storeConfig, refreshUser, addToCart, toast } = useApp();
  const provinceList = (storeConfig?.shippingZones || []).map((z) => z.provinceName);
  const earnPctLabel = Math.round((storeConfig?.pointEarnRate ?? 0.01) * 100);
  const reservationMins = storeConfig?.reservationMinutes ?? 15;
  const revBasePts = storeConfig?.reviewBasePoints ?? 300;
  const revImgPts = storeConfig?.reviewImageBonusPoints ?? 300;
  const revVideoPts = storeConfig?.reviewVideoBonusPoints ?? 300;
  const [tab, setTab] = useState<AccountTabId>("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [savedVouchers, setSavedVouchers] = useState<Voucher[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [returns, setReturns] = useState<ReturnItem[]>([]);
  const [wishlist, setWishlist] = useState<ProductSummary[]>([]);
  const [emails, setEmails] = useState<EmailLogItem[]>([]);
  const [previewEmail, setPreviewEmail] = useState<EmailLogItem | null>(null);
  const [reviewedOrderItemIds, setReviewedOrderItemIds] = useState<Set<number>>(new Set());

  // Orders filter & expanded history state
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [orderSearch, setOrderSearch] = useState("");
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<number, boolean>>({});
  const [reorderingId, setReorderingId] = useState<number | null>(null);

  // Address CRUD state
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addrForm, setAddrForm] = useState({
    receiverName: "",
    phone: "",
    province: "TP. Hồ Chí Minh",
    district: "",
    ward: "",
    streetAddress: "",
    isDefault: true
  });

  // Profile & Password state
  const [profileForm, setProfileForm] = useState({ fullName: "", phone: "", avatarUrl: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  // Cancel Order Modal state
  const [cancelTargetOrder, setCancelTargetOrder] = useState<OrderRecord | null>(null);
  const [cancelPreset, setCancelPreset] = useState(CANCEL_PRESETS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Return & Review & VietQR modals
  const [returnOrder, setReturnOrder] = useState<OrderRecord | null>(null);
  const [retForm, setRetForm] = useState({
    reasonCode: "DAMAGED_IN_TRANSIT",
    description: "",
    evidenceUrl: "",
    refundMethod: "POKE_POINT",
    bankName: "",
    bankAccountNo: "",
    bankAccountHolder: ""
  });

  const [reviewItem, setReviewItem] = useState<{ orderItemId: number; productName: string } | null>(null);
  const [revForm, setRevForm] = useState({ rating: 5, content: "", imageUrl: "", videoUrl: "" });

  const [payOrder, setPayOrder] = useState<OrderRecord | null>(null);
  const [simulatingPay, setSimulatingPay] = useState(false);
  const [payOtpCode, setPayOtpCode] = useState("");
  const [payOtpSent, setPayOtpSent] = useState(false);
  const [payOtpCooldown, setPayOtpCooldown] = useState(0);
  const [payOtpDevHint, setPayOtpDevHint] = useState<string | null>(null);
  const [sendingPayOtp, setSendingPayOtp] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    document.title = "Tài khoản | PokéVault Store";
  }, []);

  useEffect(() => {
    if (payOtpCooldown <= 0) return;
    const t = setInterval(() => setPayOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [payOtpCooldown]);

  const openPayModal = (order: OrderRecord) => {
    setPayOrder(order);
    setPayOtpCode("");
    setPayOtpSent(false);
    setPayOtpCooldown(0);
    setPayOtpDevHint(null);
  };

  const closePayModal = () => {
    setPayOrder(null);
    setPayOtpCode("");
    setPayOtpSent(false);
    setPayOtpCooldown(0);
    setPayOtpDevHint(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCancelTargetOrder(null);
        closePayModal();
        setReturnOrder(null);
        setReviewItem(null);
        setPreviewEmail(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [oRes, vRes, aRes, rRes, wRes, revRes, eRes] = await Promise.all([
        apiFetch<OrderRecord[]>("/api/v1/orders/my"),
        apiFetch<Voucher[]>("/api/v1/vouchers/my"),
        apiFetch<Address[]>("/api/v1/auth/addresses"),
        apiFetch<ReturnItem[]>("/api/v1/returns/my"),
        apiFetch<ProductSummary[]>("/api/v1/catalog/wishlist"),
        apiFetch<MyReviewItem[]>("/api/v1/reviews/my"),
        apiFetch<EmailLogItem[]>("/api/v1/notifications/emails/my").catch(() => ({ data: [] as EmailLogItem[] }))
      ]);
      setOrders(oRes.data || []);
      setSavedVouchers(vRes.data || []);
      setAddresses(aRes.data || []);
      setReturns(rRes.data || []);
      setWishlist(wRes.data || []);
      setReviewedOrderItemIds(new Set((revRes.data || []).map((x) => x.orderItemId)));
      setEmails(eRes.data || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        avatarUrl: user.avatarUrl || ""
      });
    }
  }, [user]);

  const matchesOrderBucket = (status: string, bucket: string) => {
    if (bucket === "ALL") return true;
    if (bucket === "PENDING_PAYMENT") return status === "PENDING_PAYMENT";
    if (bucket === "PROCESSING") return ["PENDING_CONFIRM", "CONFIRMED", "PACKING"].includes(status);
    if (bucket === "SHIPPING") return status === "SHIPPING";
    if (bucket === "DONE") return ["DELIVERED", "COMPLETED"].includes(status);
    if (bucket === "CANCELLED") return ["CANCELLED", "RETURN_REQUESTED", "RETURN_APPROVED", "RETURN_REJECTED", "REFUNDED"].includes(status);
    return true;
  };

  const filteredOrders = useMemo(() => {
    const kw = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (!matchesOrderBucket(o.status, orderFilter)) return false;
      if (!kw) return true;
      return (
        o.orderCode.toLowerCase().includes(kw) ||
        o.items.some((it) => it.productName.toLowerCase().includes(kw))
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const hasPendingPayment = orders.some((o) => o.status === "PENDING_PAYMENT") || Boolean(payOrder);
  useEffect(() => {
    if (!hasPendingPayment) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasPendingPayment]);

  const formatRemaining = (iso?: string) => {
    if (!iso) return "";
    const diffSec = Math.floor((new Date(iso).getTime() - nowMs) / 1000);
    if (diffSec <= 0) return "Hết hạn";
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const sendPayOtp = async (orderCode: string) => {
    setSendingPayOtp(true);
    try {
      const res = await apiFetch<OtpSendResult>(`/api/v1/payments/${orderCode}/otp/send`, { method: "POST" });
      setPayOtpSent(true);
      setPayOtpCooldown(res.data.cooldownSeconds || 30);
      setPayOtpDevHint(res.data.devOtpCode || null);
      toast(
        res.data.mailEnabled
          ? `Đã gửi mã OTP xác nhận chuyển khoản tới ${res.data.email}.`
          : `Đã tạo mã OTP xác nhận chuyển khoản cho đơn #${orderCode}.`
      );
      await loadAll();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSendingPayOtp(false);
    }
  };

  const simulatePayment = async (orderCode: string, success: boolean) => {
    if (success && !/^[0-9]{6}$/.test(payOtpCode.trim())) {
      toast("Vui lòng nhập đủ 6 chữ số OTP xác nhận chuyển khoản.", "error");
      return;
    }
    setSimulatingPay(true);
    try {
      const res = await apiFetch<OrderRecord>(`/api/v1/payments/${orderCode}/simulate`, {
        method: "POST",
        body: JSON.stringify({ success, otpCode: success ? payOtpCode.trim() : null })
      });
      toast(res.message, success ? "success" : "error");
      if (success) {
        closePayModal();
      } else {
        setPayOrder(res.data);
      }
      await loadAll();
      await refreshUser();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSimulatingPay(false);
    }
  };

  const confirmCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTargetOrder) return;
    const finalReason =
      cancelPreset === "Lý do khác"
        ? cancelCustomReason.trim() || "Thay đổi nhu cầu"
        : cancelPreset;
    setCancelling(true);
    try {
      await apiFetch(`/api/v1/orders/${cancelTargetOrder.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: finalReason })
      });
      toast("Đã hủy đơn hàng và hoàn lại ưu đãi đã áp dụng.");
      setCancelTargetOrder(null);
      setCancelCustomReason("");
      await loadAll();
      await refreshUser();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setCancelling(false);
    }
  };

  const completeOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/complete`, { method: "POST" });
      toast(`Đã xác nhận nhận hàng và cộng ${earnPctLabel}% điểm tích lũy.`);
      await loadAll();
      await refreshUser();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const reorder = async (o: OrderRecord) => {
    setReorderingId(o.id);
    try {
      let addedCount = 0;
      for (const it of o.items) {
        const ok = await addToCart(it.variantId, it.quantity);
        if (ok) addedCount++;
      }
      if (addedCount > 0) {
        router.push("/cart");
      }
    } finally {
      setReorderingId(null);
    }
  };

  const removeFromWishlist = async (productId: number) => {
    try {
      await apiFetch(`/api/v1/catalog/wishlist/${productId}`, { method: "POST" });
      setWishlist((prev) => prev.filter((p) => p.id !== productId));
      toast("Đã bỏ khỏi danh sách yêu thích.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const downloadPdf = async (orderId: number, code: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/orders/${orderId}/invoice.pdf`, {
        headers: { Authorization: `Bearer ${getAccessToken()}` }
      });
      if (!res.ok) throw new Error("Không thể tải hóa đơn PDF.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice-${code}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAddrForm({
      receiverName: "",
      phone: "",
      province: "TP. Hồ Chí Minh",
      district: "",
      ward: "",
      streetAddress: "",
      isDefault: false
    });
  };

  const saveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAddressId) {
        await apiFetch(`/api/v1/auth/addresses/${editingAddressId}`, {
          method: "PUT",
          body: JSON.stringify(addrForm)
        });
        toast("Đã cập nhật địa chỉ.");
      } else {
        await apiFetch("/api/v1/auth/addresses", {
          method: "POST",
          body: JSON.stringify(addrForm)
        });
        toast("Đã thêm địa chỉ.");
      }
      resetAddressForm();
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const setDefaultAddress = async (a: Address) => {
    try {
      await apiFetch(`/api/v1/auth/addresses/${a.id}`, {
        method: "PUT",
        body: JSON.stringify({
          receiverName: a.receiverName,
          phone: a.phone,
          province: a.province,
          district: a.district,
          ward: a.ward,
          streetAddress: a.streetAddress,
          isDefault: true
        })
      });
      toast("Đã đặt làm địa chỉ mặc định.");
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteAddress = async (id: number) => {
    if (!confirm("Xóa địa chỉ này khỏi sổ địa chỉ?")) return;
    try {
      await apiFetch(`/api/v1/auth/addresses/${id}`, { method: "DELETE" });
      toast("Đã xóa địa chỉ.", "info");
      if (editingAddressId === id) resetAddressForm();
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch("/api/v1/auth/me", {
        method: "PUT",
        body: JSON.stringify({
          fullName: profileForm.fullName.trim(),
          phone: profileForm.phone.trim(),
          avatarUrl: profileForm.avatarUrl.trim() || null
        })
      });
      await refreshUser();
      toast("Đã cập nhật hồ sơ cá nhân.");
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      toast("Mật khẩu mới phải có ít nhất 6 ký tự.", "error");
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast("Xác nhận mật khẩu mới không khớp.", "error");
      return;
    }
    setSavingPwd(true);
    try {
      await apiFetch("/api/v1/auth/me/password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword
        })
      });
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast("Đã đổi mật khẩu thành công.");
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrder) return;
    try {
      await apiFetch("/api/v1/returns", {
        method: "POST",
        body: JSON.stringify({
          orderId: returnOrder.id,
          reasonCode: retForm.reasonCode,
          description: retForm.description,
          evidenceUrls: [retForm.evidenceUrl],
          refundMethod: retForm.refundMethod,
          bankName: retForm.bankName || null,
          bankAccountNo: retForm.bankAccountNo || null,
          bankAccountHolder: retForm.bankAccountHolder || null
        })
      });
      toast("Đã gửi yêu cầu đổi trả.");
      setReturnOrder(null);
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewItem) return;
    try {
      const res = await apiFetch("/api/v1/reviews", {
        method: "POST",
        body: JSON.stringify({
          orderItemId: reviewItem.orderItemId,
          rating: revForm.rating,
          content: revForm.content,
          imageUrls: revForm.imageUrl.trim() ? [revForm.imageUrl.trim()] : [],
          videoUrl: revForm.videoUrl.trim() || null
        })
      });
      toast(res.message);
      setReviewItem(null);
      setRevForm({ rating: 5, content: "", imageUrl: "", videoUrl: "" });
      await loadAll();
      await refreshUser();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-neutral-600">Vui lòng đăng nhập để quản lý tài khoản.</p>
        <Link href="/login?redirect=/account" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Tài khoản</span>
      </div>

      {/* Header */}
      <div className="bg-[#FAFAFA] border border-neutral-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.fullName} className="w-12 h-12 rounded-full object-cover border border-neutral-300" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
              {user.fullName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-black">{user.fullName}</h1>
              {user.emailVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium border border-neutral-300 bg-white text-black">
                  <ShieldCheck className="w-3 h-3" /> Email đã xác thực
                </span>
              )}
              {user.oauthProvider === "GOOGLE" && (
                <span className="px-2 py-0.5 text-[10px] font-medium border border-neutral-300 bg-white text-neutral-700">
                  Google
                </span>
              )}
            </div>
            <div className="text-xs text-neutral-500 mt-0.5">{user.email} · {user.phone || "Chưa có SĐT"}</div>
          </div>
        </div>
        <Link
          href="/account/points"
          className="px-5 py-2.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium"
        >
          {formatNumber(user.pointBalance)} điểm · Điểm danh hàng ngày
        </Link>
      </div>

      {/* Tabs */}
      <SlidingTabs
        tabs={[
          { id: "orders", label: `Đơn hàng (${orders.length})` },
          { id: "emails", label: `Hộp thư (${emails.length})` },
          { id: "vouchers", label: `Ví mã giảm giá (${savedVouchers.length})` },
          { id: "addresses", label: `Sổ địa chỉ (${addresses.length})` },
          { id: "returns", label: `Đổi trả (${returns.length})` },
          { id: "wishlist", label: `Yêu thích (${wishlist.length})` },
          { id: "profile", label: "Hồ sơ & Bảo mật" }
        ]}
        activeId={tab}
        onChange={setTab}
        variant="underline"
      />

      {/* Orders */}
      {tab === "orders" && (
        <div key="orders" className="space-y-4 animate-tab-panel">
          {orders.length > 0 && (
            <div className="border border-neutral-200 bg-[#FAFAFA] p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {ORDER_FILTERS.map((f) => {
                  const count = orders.filter((o) => matchesOrderBucket(o.status, f.id)).length;
                  const active = orderFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderFilter(f.id)}
                      className={`px-2.5 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                        active ? "bg-black text-white border-black" : "bg-white text-neutral-700 border-neutral-200 hover:border-black"
                      }`}
                    >
                      {f.label} ({count})
                    </button>
                  );
                })}
              </div>
              <div className="relative max-w-md">
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Tìm theo mã đơn hoặc tên sản phẩm..."
                  className="w-full pl-3 pr-9 py-2 border border-neutral-300 bg-white focus:border-black text-xs"
                />
                <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
              </div>
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
              {orders.length === 0 ? "Chưa có đơn hàng nào." : "Không tìm thấy đơn hàng phù hợp."}
            </div>
          ) : (
            filteredOrders.map((o) => {
              const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-neutral-100 text-neutral-700 border-neutral-200" };
              const showInvoice = o.status !== "CANCELLED" || o.paymentStatus === "PAID";
              const canReorder = ["DELIVERED", "COMPLETED", "CANCELLED"].includes(o.status);
              const historyOpen = Boolean(expandedHistoryIds[o.id]);

              return (
                <div key={o.id} className="bg-white border border-neutral-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                    <div className="text-xs">
                      <span className="font-semibold text-sm text-black">#{o.orderCode}</span>
                      <span className="text-neutral-400 ml-2">{formatDateTime(o.createdAt)}</span>
                      {o.trackingCode && (
                        <span className="ml-2 text-neutral-700 bg-[#FAFAFA] border border-neutral-200 px-2 py-0.5">
                          {o.shippingCarrier}: {o.trackingCode}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 text-[11px] font-medium border ${st.color}`}>{st.label}</span>
                      {showInvoice && (
                        <button
                          type="button"
                          onClick={() => downloadPdf(o.id, o.orderCode)}
                          className="px-2.5 py-1 border border-neutral-300 text-xs hover:border-black flex items-center gap-1 text-black cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Hóa đơn PDF
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Shipping Info */}
                  <div className="text-xs text-neutral-600 bg-[#FAFAFA] border border-neutral-100 px-3 py-2">
                    <span className="font-medium text-black">Giao tới:</span> {o.receiverName} ({o.receiverPhone}) · {o.shippingAddressFull}
                  </div>

                  <div className="space-y-3">
                    {o.items.map((it) => {
                      const canReview = o.status === "DELIVERED" || o.status === "COMPLETED" || o.status === "RETURN_REJECTED";
                      const alreadyReviewed = reviewedOrderItemIds.has(it.id);
                      return (
                        <div key={it.id} className="flex items-center gap-3 text-xs">
                          <img src={it.productImage || ""} alt={it.productName} className="w-12 h-12 object-contain bg-[#FAFAFA] border border-neutral-100 p-1 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <Link href={`/products/${it.productSlug}`} className="font-medium text-black hover:text-[#5C5C5C] line-clamp-1">{it.productName}</Link>
                            <div className="text-neutral-500">{formatVariantSummary(it.variantSummary)} × {it.quantity}</div>
                          </div>
                          <div className="font-semibold text-black shrink-0">{formatVnd(it.lineTotal)}</div>
                          {canReview && (
                            alreadyReviewed ? (
                              <span className="px-2.5 py-1 border border-neutral-200 bg-[#FAFAFA] text-neutral-500 text-xs shrink-0">
                                Đã đánh giá
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setReviewItem({ orderItemId: it.id, productName: it.productName })}
                                className="px-2.5 py-1 border border-black text-black hover:bg-black hover:text-white text-xs flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Star className="w-3 h-3" /> Đánh giá
                              </button>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Price breakdown */}
                  <div className="border-t border-neutral-100 pt-3 grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="text-neutral-600 space-y-1">
                      <div>
                        Thanh toán: <strong className="text-black">{PAYMENT_METHOD_LABEL[o.paymentMethod] || o.paymentMethod}</strong> ·{" "}
                        <span>{PAYMENT_STATUS_LABEL[o.paymentStatus] || o.paymentStatus}</span>
                      </div>
                      {o.cancelReason && <div className="text-red-700">Lý do hủy: {o.cancelReason}</div>}
                    </div>
                    <div className="space-y-1 sm:text-right text-neutral-600">
                      <div>Tạm tính: <span className="text-black font-medium">{formatVnd(o.subtotal)}</span></div>
                      {(o.voucherDiscount || 0) > 0 && (
                        <div>Mã {o.voucherCode}: <span className="text-black">-{formatVnd(o.voucherDiscount)}</span></div>
                      )}
                      {(o.pointDiscount || 0) > 0 && (
                        <div>Điểm thưởng ({formatNumber(o.pointsUsed)}): <span className="text-black">-{formatVnd(o.pointDiscount)}</span></div>
                      )}
                      <div>
                        Phí ship: <span className="text-black">+{formatVnd(o.shippingFee)}</span>
                        {(o.shippingDiscount || 0) > 0 && <span> (giảm -{formatVnd(o.shippingDiscount)})</span>}
                      </div>
                    </div>
                  </div>

                  {/* Collapsible History */}
                  <div className="bg-[#FAFAFA] border border-neutral-100 px-3 py-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedHistoryIds((prev) => ({ ...prev, [o.id]: !prev[o.id] }))}
                      className="w-full flex items-center justify-between font-medium text-black cursor-pointer"
                    >
                      <span>Tiến trình đơn hàng ({o.histories.length} mốc)</span>
                      {historyOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {historyOpen && (
                      <div className="mt-2 pt-2 border-t border-neutral-200 space-y-1.5">
                        {o.histories.map((h, i) => (
                          <div key={i} className="flex flex-wrap items-start gap-2 text-neutral-600">
                            <span className="text-neutral-400 shrink-0">{formatDateTime(h.createdAt)}</span>
                            <span className="font-medium text-black">
                              {ORDER_STATUS_META[h.toStatus]?.label || h.toStatus}:
                            </span>
                            <span>{h.note}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-200">
                    <div className="text-xs text-neutral-600 flex flex-wrap items-center gap-2">
                      <span>
                        Tổng thanh toán: <strong className="text-sm text-black">{formatVnd(o.grandTotal)}</strong>
                      </span>
                      {o.status === "PENDING_PAYMENT" && o.paymentExpiresAt && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black text-[11px] font-medium">
                          <Clock className="w-3 h-3" />
                          {formatRemaining(o.paymentExpiresAt) === "Hết hạn"
                            ? "Đã quá hạn giữ chỗ"
                            : `Giữ chỗ còn: ${formatRemaining(o.paymentExpiresAt)}`}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {o.status === "PENDING_PAYMENT" && o.paymentInfo && (
                        <button
                          type="button"
                          onClick={() => openPayModal(o)}
                          className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> Thanh toán VietQR
                        </button>
                      )}
                      {(o.status === "PENDING_PAYMENT" || o.status === "PENDING_CONFIRM") && (
                        <button
                          type="button"
                          onClick={() => { setCancelTargetOrder(o); setCancelPreset(CANCEL_PRESETS[0]); setCancelCustomReason(""); }}
                          className="px-3.5 py-1.5 border border-neutral-300 text-neutral-700 hover:border-black hover:text-black text-xs font-medium cursor-pointer"
                        >
                          Hủy đơn
                        </button>
                      )}
                      {o.status === "DELIVERED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setReturnOrder(o)}
                            className="px-3.5 py-1.5 border border-neutral-300 text-black hover:border-black text-xs font-medium cursor-pointer"
                          >
                            Yêu cầu đổi trả
                          </button>
                          <button
                            type="button"
                            onClick={() => completeOrder(o.id)}
                            className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhận hàng (+{earnPctLabel}% điểm)
                          </button>
                        </>
                      )}
                      {o.status === "RETURN_REJECTED" && (
                        <button
                          type="button"
                          onClick={() => completeOrder(o.id)}
                          className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn tất đơn hàng (+{earnPctLabel}% điểm)
                        </button>
                      )}
                      {canReorder && (
                        <button
                          type="button"
                          disabled={reorderingId === o.id}
                          onClick={() => reorder(o)}
                          className="px-3.5 py-1.5 border border-neutral-300 hover:border-black text-black text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> {reorderingId === o.id ? "Đang thêm..." : "Mua lại"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Email Inbox */}
      {tab === "emails" && (
        <div key="emails" className="space-y-4 animate-tab-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-neutral-500">
              Lưu lại toàn bộ email xác thực OTP, xác nhận đơn hàng, biên nhận thanh toán và cập nhật giao hàng gửi tới <strong className="text-black">{user.email}</strong>.
            </p>
            <button
              type="button"
              onClick={loadAll}
              className="px-3 py-1.5 border border-neutral-300 hover:border-black text-xs text-black cursor-pointer"
            >
              Làm mới
            </button>
          </div>
          {emails.length === 0 ? (
            <div className="border border-neutral-200 p-10 text-center text-sm text-neutral-500">
              Chưa có email giao dịch nào được gửi cho tài khoản này.
            </div>
          ) : (
            <div className="space-y-3">
              {emails.map((em) => (
                <div key={em.id} className="bg-white border border-neutral-200 p-4 flex flex-wrap items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black text-[10px] font-medium">
                        {EMAIL_TYPE_LABEL[em.mailType] || em.mailType}
                      </span>
                      <span className={`px-2 py-0.5 border text-[10px] font-medium ${
                        em.deliveryStatus === "SENT_SMTP"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : em.deliveryStatus === "FAILED"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-neutral-200 bg-[#FAFAFA] text-neutral-600"
                      }`}>
                        {EMAIL_STATUS_LABEL[em.deliveryStatus] || em.deliveryStatus}
                      </span>
                      {em.referenceCode && (
                        <span className="font-mono text-[11px] text-neutral-500">#{em.referenceCode}</span>
                      )}
                      <span className="text-neutral-400">{formatDateTime(em.createdAt)}</span>
                    </div>
                    <div className="font-semibold text-sm text-black">{em.subject}</div>
                    {em.plainSummary && <p className="text-neutral-600 line-clamp-2">{em.plainSummary}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewEmail(em)}
                    className="px-3.5 py-1.5 border border-black text-black hover:bg-black hover:text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" /> Xem nội dung
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Vouchers */}
      {tab === "vouchers" && (
        <div key="vouchers" className="space-y-4 animate-tab-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-neutral-500">Các mã bạn đã lưu để dùng nhanh khi thanh toán.</p>
            <Link href="/vouchers" className="px-3.5 py-1.5 border border-black text-black text-xs font-medium hover:bg-black hover:text-white transition-colors duration-150">
              Khám phá thêm mã
            </Link>
          </div>
          {savedVouchers.length === 0 ? (
            <div className="border border-neutral-200 p-10 text-center text-sm text-neutral-500 space-y-3">
              <p>Bạn chưa lưu mã giảm giá nào.</p>
              <Link href="/vouchers" className="inline-block px-5 py-2 bg-black text-white text-xs font-medium uppercase">
                Xem kho mã giảm giá
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {savedVouchers.map((v) => {
                const isShip = v.voucherType === "FREE_SHIPPING";
                return (
                  <div key={v.id} className="bg-white border border-neutral-200 flex">
                    <div className={`w-28 shrink-0 flex flex-col items-center justify-center p-3 text-center border-r border-neutral-200 ${isShip ? "bg-[#FAFAFA] text-black" : "bg-black text-white"}`}>
                      <div className="text-[10px] uppercase tracking-wider opacity-80">{isShip ? "Vận chuyển" : "Đơn hàng"}</div>
                      <div className="text-sm font-bold mt-1">
                        {v.voucherType === "PERCENTAGE" ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                      </div>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between text-xs gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-black">{v.title}</span>
                          <button
                            type="button"
                            onClick={() => { navigator.clipboard?.writeText(v.code); toast(`Đã sao chép mã ${v.code}.`); }}
                            className="font-mono border border-neutral-200 bg-[#FAFAFA] hover:border-black px-2 py-0.5 flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            {v.code} <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-neutral-500 mt-1">
                          Đơn tối thiểu: <strong className="text-black">{formatVnd(v.minOrderAmount)}</strong> · HSD: {formatDateTime(v.endDate)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className={`text-[11px] font-medium ${v.usableNow ? "text-black" : "text-neutral-400"}`}>
                          {v.usableNow ? "Có thể sử dụng" : "Hết hạn / hết lượt"}
                        </span>
                        <Link href="/products" className="text-xs font-medium text-black underline underline-offset-4">
                          Mua sắm ngay
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Addresses */}
      {tab === "addresses" && (
        <div key="addresses" className="grid md:grid-cols-2 gap-6 items-start animate-tab-panel">
          <div className="space-y-3">
            {addresses.length === 0 ? (
              <div className="border border-neutral-200 p-8 text-center text-xs text-neutral-500">Chưa có địa chỉ nào được lưu.</div>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="bg-white border border-neutral-200 p-4 text-xs space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="font-semibold text-sm text-black">{a.receiverName} · {a.phone}</div>
                      <div className="text-neutral-600 mt-1">{a.fullAddress}</div>
                    </div>
                    {a.isDefault && (
                      <span className="px-2 py-0.5 bg-black text-white text-[10px] shrink-0">Mặc định</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddressId(a.id);
                        setAddrForm({
                          receiverName: a.receiverName,
                          phone: a.phone,
                          province: a.province,
                          district: a.district,
                          ward: a.ward,
                          streetAddress: a.streetAddress,
                          isDefault: a.isDefault
                        });
                      }}
                      className="px-2.5 py-1 border border-neutral-300 hover:border-black text-black flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Sửa
                    </button>
                    {!a.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(a)}
                        className="px-2.5 py-1 border border-neutral-300 hover:border-black text-black cursor-pointer"
                      >
                        Đặt mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteAddress(a.id)}
                      className="ml-auto px-2.5 py-1 text-neutral-500 hover:text-black flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={saveAddress} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">
              {editingAddressId ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}
            </h3>
            <input required placeholder="Họ tên người nhận" value={addrForm.receiverName} onChange={(e) => setAddrForm({ ...addrForm, receiverName: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black" />
            <input required placeholder="Số điện thoại (10 số)" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black" />
            <select value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black">
              {(provinceList.length > 0 ? provinceList : [addrForm.province]).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Quận/Huyện" value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white focus:border-black" />
              <input required placeholder="Phường/Xã" value={addrForm.ward} onChange={(e) => setAddrForm({ ...addrForm, ward: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <input required placeholder="Số nhà, tên đường" value={addrForm.streetAddress} onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black" />
            <label className="flex items-center gap-2 text-neutral-700 cursor-pointer">
              <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="accent-black" />
              Đặt làm địa chỉ mặc định
            </label>
            <div className="flex gap-2">
              <button className="flex-1 py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase cursor-pointer">
                {editingAddressId ? "Lưu thay đổi" : "Lưu địa chỉ"}
              </button>
              {editingAddressId && (
                <button type="button" onClick={resetAddressForm} className="px-4 border border-neutral-300 bg-white hover:border-black cursor-pointer">
                  Hủy
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Returns */}
      {tab === "returns" && (
        <div key="returns" className="space-y-3 animate-tab-panel">
          {returns.length === 0 ? (
            <div className="border border-neutral-200 p-10 text-center text-sm text-neutral-500">Chưa có yêu cầu đổi trả.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-sm text-black">
                    Đơn #{r.orderCode} · {RETURN_REASON_LABEL[r.reasonCode] || r.reasonCode}
                  </span>
                  <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black font-medium">
                    {RETURN_STATUS_LABEL[r.status] || r.status}
                  </span>
                </div>
                <p className="text-neutral-600">{r.description}</p>
                <div>
                  Phương thức hoàn: <strong className="text-black">{REFUND_METHOD_LABEL[r.refundMethod] || r.refundMethod}</strong> · Số tiền:{" "}
                  <strong className="text-black">{formatVnd(r.refundAmount)}</strong>
                </div>
                {r.adminNote && <div className="text-neutral-700">Phản hồi CSKH: {r.adminNote}</div>}
              </div>
            ))
          )}
        </div>
      )}

      {/* Wishlist with direct Remove button */}
      {tab === "wishlist" && (
        <div key="wishlist" className="grid grid-cols-2 lg:grid-cols-4 gap-5 animate-tab-panel">
          {wishlist.length === 0 ? (
            <div className="col-span-2 lg:col-span-4 border border-neutral-200 p-10 text-center text-sm text-neutral-500">
              Chưa có sản phẩm yêu thích.
            </div>
          ) : (
            wishlist.map((p) => (
              <div key={p.id} className="flex flex-col">
                <ProductCard product={p} />
                <button
                  type="button"
                  onClick={() => removeFromWishlist(p.id)}
                  className="mt-2 py-1.5 border border-neutral-200 hover:border-black text-[11px] text-neutral-600 hover:text-black inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Bỏ yêu thích
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile & Password */}
      {tab === "profile" && (
        <div key="profile" className="grid md:grid-cols-2 gap-6 items-start animate-tab-panel">
          <form onSubmit={saveProfile} className="bg-white border border-neutral-200 p-6 space-y-4 text-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Thông tin cá nhân</h2>
            <div>
              <label className="text-neutral-600 font-medium">Email</label>
              <input value={user.email} disabled className="mt-1 w-full px-3 py-2.5 border border-neutral-200 bg-[#FAFAFA] text-neutral-500" />
            </div>
            <div>
              <label className="text-neutral-600 font-medium">Họ và tên *</label>
              <input required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <div>
              <label className="text-neutral-600 font-medium">Số điện thoại</label>
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="0909123456" className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <div>
              <label className="text-neutral-600 font-medium">URL ảnh đại diện (tùy chọn)</label>
              <div className="mt-1 flex items-center gap-3">
                <input value={profileForm.avatarUrl} onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })} placeholder="https://..." className="flex-1 px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
                {profileForm.avatarUrl && (
                  <img src={profileForm.avatarUrl} alt="Xem trước" className="w-10 h-10 rounded-full object-cover border border-neutral-200 shrink-0" />
                )}
              </div>
            </div>
            <button disabled={savingProfile} className="w-full py-3 bg-black hover:bg-neutral-800 text-white font-medium uppercase disabled:opacity-50 cursor-pointer">
              {savingProfile ? "Đang lưu..." : "Lưu thông tin"}
            </button>
          </form>

          <form onSubmit={savePassword} className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Đổi mật khẩu</h2>
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="inline-flex items-center gap-1 text-neutral-600 hover:text-black cursor-pointer"
              >
                {showPwd ? <><EyeOff className="w-3.5 h-3.5" /> Ẩn</> : <><Eye className="w-3.5 h-3.5" /> Hiện</>}
              </button>
            </div>
            <div>
              <label className="text-neutral-600 font-medium">Mật khẩu hiện tại *</label>
              <input type={showPwd ? "text" : "password"} required value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <div>
              <label className="text-neutral-600 font-medium">Mật khẩu mới *</label>
              <input type={showPwd ? "text" : "password"} required minLength={6} value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <div>
              <label className="text-neutral-600 font-medium">Xác nhận mật khẩu mới *</label>
              <input type={showPwd ? "text" : "password"} required minLength={6} value={pwdForm.confirmPassword} onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black" />
            </div>
            <button disabled={savingPwd} className="w-full py-3 bg-black hover:bg-neutral-800 text-white font-medium uppercase disabled:opacity-50 cursor-pointer">
              {savingPwd ? "Đang cập nhật..." : "Đổi mật khẩu"}
            </button>
          </form>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelTargetOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={confirmCancelOrder} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Hủy đơn hàng — #{cancelTargetOrder.orderCode}</h3>
              <button type="button" onClick={() => setCancelTargetOrder(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-neutral-500">Chọn lý do hủy đơn (các mã giảm giá và điểm đã dùng sẽ được hoàn lại tự động):</p>
            <div className="space-y-2">
              {CANCEL_PRESETS.map((reason) => (
                <label key={reason} className="flex items-center gap-2 cursor-pointer text-neutral-800">
                  <input
                    type="radio"
                    name="cancelReason"
                    checked={cancelPreset === reason}
                    onChange={() => setCancelPreset(reason)}
                    className="accent-black"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
            {cancelPreset === "Lý do khác" && (
              <textarea
                required
                rows={2}
                value={cancelCustomReason}
                onChange={(e) => setCancelCustomReason(e.target.value)}
                placeholder="Nhập lý do hủy đơn..."
                className="w-full p-3 border border-neutral-300 bg-white"
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCancelTargetOrder(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Đóng</button>
              <button disabled={cancelling} className="px-4 py-2 bg-black text-white font-medium disabled:opacity-50 cursor-pointer">
                {cancelling ? "Đang hủy..." : "Xác nhận hủy"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VietQR Payment Modal */}
      {payOrder && payOrder.paymentInfo && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-xl w-full p-6 space-y-5 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-3">
              <div>
                <h3 className="font-semibold text-base text-black flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" /> Thanh toán VietQR — #{payOrder.orderCode}
                </h3>
                {payOrder.paymentExpiresAt && (
                  <p className="text-neutral-500 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatRemaining(payOrder.paymentExpiresAt) === "Hết hạn"
                      ? `Đã quá hạn giữ chỗ ${reservationMins} phút`
                      : `Thời gian giữ hàng còn lại: ${formatRemaining(payOrder.paymentExpiresAt)} (đến ${formatDateTime(payOrder.paymentExpiresAt)})`}
                  </p>
                )}
              </div>
              <button type="button" onClick={closePayModal} className="p-1 text-neutral-500 hover:text-black cursor-pointer" aria-label="Đóng">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-5 items-center bg-[#FAFAFA] p-4 border border-neutral-200">
              <div className="text-center">
                {payOrder.paymentInfo.qrUrl && (
                  <img
                    src={payOrder.paymentInfo.qrUrl}
                    alt={`VietQR ${payOrder.orderCode}`}
                    className="w-48 mx-auto border border-neutral-200 bg-white p-2"
                  />
                )}
              </div>
              <div className="space-y-2 text-neutral-700">
                <div>Ngân hàng: <strong className="text-black">{payOrder.paymentInfo.bankId}</strong></div>
                <div>Số tài khoản: <strong className="text-black">{payOrder.paymentInfo.accountNo}</strong></div>
                <div>Chủ tài khoản: <strong className="text-black">{payOrder.paymentInfo.accountName}</strong></div>
                <div>Số tiền: <strong className="text-black text-sm">{formatVnd(payOrder.grandTotal)}</strong></div>
                <div>Nội dung: <code className="bg-white border border-neutral-300 px-2 py-0.5 font-semibold text-black">{payOrder.paymentInfo.transferContent}</code></div>

                <div className="pt-3 border-t border-neutral-200 space-y-2.5">
                  <div className="text-[11px] font-semibold text-black flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Xác thực OTP sau khi chuyển khoản:
                  </div>
                  <div className="flex gap-2">
                    <input
                      maxLength={6}
                      inputMode="numeric"
                      value={payOtpCode}
                      onChange={(e) => setPayOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Mã OTP 6 số"
                      className="flex-1 px-2.5 py-1.5 border border-neutral-300 bg-white font-mono tracking-widest text-black"
                    />
                    <button
                      type="button"
                      disabled={sendingPayOtp || payOtpCooldown > 0}
                      onClick={() => sendPayOtp(payOrder.orderCode)}
                      className="px-3 py-1.5 border border-black bg-white hover:bg-black hover:text-white text-black font-medium disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      {sendingPayOtp ? "Đang gửi..." : payOtpCooldown > 0 ? `${payOtpCooldown}s` : payOtpSent ? "Gửi lại" : "Gửi OTP"}
                    </button>
                  </div>
                  {payOtpDevHint && (
                    <div className="p-2 bg-white border border-neutral-200 text-[11px] flex items-center justify-between">
                      <span>OTP chuyển khoản: <strong className="font-mono text-black">{payOtpDevHint}</strong></span>
                      <button type="button" onClick={() => setPayOtpCode(payOtpDevHint)} className="underline text-black font-medium cursor-pointer">
                        Điền nhanh
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={simulatingPay}
                      onClick={() => simulatePayment(payOrder.orderCode, true)}
                      className="flex-1 py-2 bg-black hover:bg-neutral-800 text-white font-medium disabled:opacity-50 cursor-pointer"
                    >
                      {simulatingPay ? "Đang xác nhận..." : "Xác nhận đã chuyển khoản"}
                    </button>
                    <button
                      type="button"
                      disabled={simulatingPay}
                      onClick={() => simulatePayment(payOrder.orderCode, false)}
                      className="px-3 py-2 border border-neutral-300 bg-white hover:border-black text-black font-medium disabled:opacity-50 cursor-pointer"
                    >
                      Thất bại
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Email HTML Preview Modal */}
      {previewEmail && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-2xl w-full p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black text-[10px] font-medium">
                    {EMAIL_TYPE_LABEL[previewEmail.mailType] || previewEmail.mailType}
                  </span>
                  <span className="text-neutral-500">{formatDateTime(previewEmail.createdAt)}</span>
                </div>
                <h3 className="font-semibold text-sm text-black">{previewEmail.subject}</h3>
                <div className="text-neutral-500">Người nhận: {previewEmail.recipientEmail}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmail(null)}
                className="p-1 text-neutral-500 hover:text-black cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              srcDoc={previewEmail.htmlContent}
              sandbox=""
              title={previewEmail.subject}
              className="w-full h-[480px] border border-neutral-200 bg-white"
            />
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returnOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitReturn} className="animate-modal-in bg-white border border-neutral-200 max-w-lg w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Yêu cầu đổi trả — #{returnOrder.orderCode}</h3>
              <button type="button" onClick={() => setReturnOrder(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <select value={retForm.reasonCode} onChange={(e) => setRetForm({ ...retForm, reasonCode: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="DAMAGED_IN_TRANSIT">Hư hại trong quá trình vận chuyển</option>
              <option value="CONDITION_MISMATCH">Tình trạng thẻ không đúng mô tả</option>
              <option value="WRONG_ITEM">Giao sai sản phẩm / ngôn ngữ</option>
              <option value="SUSPECTED_FAKE">Nghi ngờ sản phẩm không chính hãng</option>
            </select>
            <textarea required rows={3} placeholder="Mô tả chi tiết vấn đề..." value={retForm.description} onChange={(e) => setRetForm({ ...retForm, description: e.target.value })} className="w-full p-3 border border-neutral-300 bg-white" />
            <input required placeholder="Liên kết video mở hộp (VD: https://drive.google.com/...) *" value={retForm.evidenceUrl} onChange={(e) => setRetForm({ ...retForm, evidenceUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <select value={retForm.refundMethod} onChange={(e) => setRetForm({ ...retForm, refundMethod: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="POKE_POINT">Hoàn vào ví điểm (1 điểm = 1₫)</option>
              <option value="BANK_TRANSFER">Chuyển khoản ngân hàng (1–3 ngày)</option>
            </select>
            {retForm.refundMethod === "BANK_TRANSFER" && (
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="Ngân hàng" value={retForm.bankName} onChange={(e) => setRetForm({ ...retForm, bankName: e.target.value })} className="px-2.5 py-2 border border-neutral-300" />
                <input required placeholder="Số TK" value={retForm.bankAccountNo} onChange={(e) => setRetForm({ ...retForm, bankAccountNo: e.target.value })} className="px-2.5 py-2 border border-neutral-300" />
                <input required placeholder="Chủ TK" value={retForm.bankAccountHolder} onChange={(e) => setRetForm({ ...retForm, bankAccountHolder: e.target.value })} className="px-2.5 py-2 border border-neutral-300" />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReturnOrder(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Đóng</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Gửi yêu cầu</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewItem && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Đánh giá: {reviewItem.productName}</h3>
              <button type="button" onClick={() => setReviewItem(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-neutral-600 bg-[#FAFAFA] border border-neutral-200 p-2.5">
              Đánh giá văn bản nhận +{formatNumber(revBasePts)} điểm, đính kèm hình ảnh +{formatNumber(revImgPts)} điểm, đính kèm video +{formatNumber(revVideoPts)} điểm (tối đa {formatNumber(revBasePts + revImgPts + revVideoPts)} điểm).
            </p>
            <select value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value={5}>5 sao</option>
              <option value={4}>4 sao</option>
              <option value={3}>3 sao</option>
              <option value={2}>2 sao</option>
              <option value={1}>1 sao</option>
            </select>
            <textarea required minLength={10} rows={3} placeholder="Nhận xét về sản phẩm và đóng gói (tối thiểu 10 ký tự)..." value={revForm.content} onChange={(e) => setRevForm({ ...revForm, content: e.target.value })} className="w-full p-3 border border-neutral-300 bg-white" />
            <input placeholder={`Liên kết hình ảnh (tùy chọn, +${formatNumber(revImgPts)} điểm)`} value={revForm.imageUrl} onChange={(e) => setRevForm({ ...revForm, imageUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input placeholder={`Liên kết video mở hộp (tùy chọn, +${formatNumber(revVideoPts)} điểm)`} value={revForm.videoUrl} onChange={(e) => setRevForm({ ...revForm, videoUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewItem(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Đóng</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Gửi đánh giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
