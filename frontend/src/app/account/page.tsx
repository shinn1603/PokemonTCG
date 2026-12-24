"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { FileText, Star, Trash2, CheckCircle2, QrCode, Clock } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { API_BASE, apiFetch, getAccessToken } from "@/lib/api";
import { Address, OrderRecord, ProductSummary } from "@/lib/types";
import { formatDateTime, formatVnd, ORDER_STATUS_META } from "@/lib/format";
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

export default function AccountPage() {
  const { user, refreshUser, toast } = useApp();
  const [tab, setTab] = useState<"orders" | "addresses" | "returns" | "wishlist">("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [returns, setReturns] = useState<ReturnItem[]>([]);
  const [wishlist, setWishlist] = useState<ProductSummary[]>([]);

  const [addrForm, setAddrForm] = useState({
    receiverName: "",
    phone: "",
    province: "TP. Hồ Chí Minh",
    district: "",
    ward: "",
    streetAddress: "",
    isDefault: true
  });

  const [returnOrder, setReturnOrder] = useState<OrderRecord | null>(null);
  const [retForm, setRetForm] = useState({
    reasonCode: "DAMAGED_IN_TRANSIT",
    description: "",
    evidenceUrl: "https://example.com/unbox-video.mp4",
    refundMethod: "POKE_POINT",
    bankName: "",
    bankAccountNo: "",
    bankAccountHolder: ""
  });

  const [reviewItem, setReviewItem] = useState<{ orderItemId: number; productName: string } | null>(null);
  const [revForm, setRevForm] = useState({ rating: 5, content: "", imageUrl: "" });

  const [payOrder, setPayOrder] = useState<OrderRecord | null>(null);
  const [simulatingPay, setSimulatingPay] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [oRes, aRes, rRes, wRes] = await Promise.all([
        apiFetch<OrderRecord[]>("/api/v1/orders/my"),
        apiFetch<Address[]>("/api/v1/auth/addresses"),
        apiFetch<ReturnItem[]>("/api/v1/returns/my"),
        apiFetch<ProductSummary[]>("/api/v1/catalog/wishlist")
      ]);
      setOrders(oRes.data || []);
      setAddresses(aRes.data || []);
      setReturns(rRes.data || []);
      setWishlist(wRes.data || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  const simulatePayment = async (orderCode: string, success: boolean) => {
    setSimulatingPay(true);
    try {
      const res = await apiFetch<OrderRecord>(`/api/v1/payments/${orderCode}/simulate`, {
        method: "POST",
        body: JSON.stringify({ success })
      });
      toast(res.message, success ? "success" : "error");
      if (success) {
        setPayOrder(null);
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

  const cancelOrder = async (orderId: number) => {
    const reason = prompt("Nhập lý do hủy đơn:") || "Thay đổi nhu cầu";
    try {
      await apiFetch(`/api/v1/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason })
      });
      toast("Đã hủy đơn hàng và hoàn lại ưu đãi đã áp dụng.");
      await loadAll();
      await refreshUser();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const completeOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/complete`, { method: "POST" });
      toast("Đã xác nhận nhận hàng và cộng 1% điểm tích lũy.");
      await loadAll();
      await refreshUser();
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

  const saveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/v1/auth/addresses", { method: "POST", body: JSON.stringify(addrForm) });
      toast("Đã thêm địa chỉ.");
      setAddrForm({ receiverName: "", phone: "", province: "TP. Hồ Chí Minh", district: "", ward: "", streetAddress: "", isDefault: false });
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteAddress = async (id: number) => {
    await apiFetch(`/api/v1/auth/addresses/${id}`, { method: "DELETE" });
    toast("Đã xóa địa chỉ.", "info");
    loadAll();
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
          imageUrls: revForm.imageUrl.trim() ? [revForm.imageUrl.trim()] : []
        })
      });
      toast(res.message);
      setReviewItem(null);
      setRevForm({ rating: 5, content: "", imageUrl: "" });
      await refreshUser();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-neutral-600">Vui lòng đăng nhập để quản lý tài khoản.</p>
        <Link href="/login" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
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
        <div>
          <h1 className="text-xl font-semibold text-black">{user.fullName}</h1>
          <div className="text-xs text-neutral-500 mt-1">{user.email} · {user.phone || "Chưa có SĐT"}</div>
        </div>
        <Link
          href="/account/points"
          className="px-5 py-2.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium"
        >
          {user.pointBalance.toLocaleString()} điểm · Điểm danh hàng ngày
        </Link>
      </div>

      {/* Tabs */}
      <SlidingTabs
        tabs={[
          { id: "orders", label: `Đơn hàng (${orders.length})` },
          { id: "addresses", label: `Sổ địa chỉ (${addresses.length})` },
          { id: "returns", label: `Đổi trả (${returns.length})` },
          { id: "wishlist", label: `Yêu thích (${wishlist.length})` }
        ]}
        activeId={tab}
        onChange={setTab}
        variant="underline"
      />

      {/* Orders */}
      {tab === "orders" && (
        <div key="orders" className="space-y-4 animate-tab-panel">
          {orders.length === 0 ? (
            <div className="border border-neutral-200 p-10 text-center text-sm text-neutral-500">Chưa có đơn hàng nào.</div>
          ) : (
            orders.map((o) => {
              const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-neutral-100 text-neutral-700 border-neutral-200" };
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
                      <button
                        onClick={() => downloadPdf(o.id, o.orderCode)}
                        className="px-2.5 py-1 border border-neutral-300 text-xs hover:border-black flex items-center gap-1 text-black"
                      >
                        <FileText className="w-3.5 h-3.5" /> Hóa đơn PDF
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {o.items.map((it) => (
                      <div key={it.id} className="flex items-center gap-3 text-xs">
                        <img src={it.productImage || ""} alt={it.productName} className="w-12 h-12 object-contain bg-[#FAFAFA] border border-neutral-100 p-1" />
                        <div className="flex-1 min-w-0">
                          <Link href={`/products/${it.productSlug}`} className="font-medium text-black hover:text-[#5C5C5C]">{it.productName}</Link>
                          <div className="text-neutral-500">{it.variantSummary} × {it.quantity}</div>
                        </div>
                        <div className="font-semibold text-black">{formatVnd(it.lineTotal)}</div>
                        {(o.status === "DELIVERED" || o.status === "COMPLETED" || o.status === "RETURN_REJECTED") && (
                          <button
                            onClick={() => setReviewItem({ orderItemId: it.id, productName: it.productName })}
                            className="px-2.5 py-1 border border-black text-black hover:bg-black hover:text-white text-xs flex items-center gap-1"
                          >
                            <Star className="w-3 h-3" /> Đánh giá
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#FAFAFA] border border-neutral-100 p-3 text-xs space-y-1">
                    <div className="font-medium text-black">Lịch sử trạng thái</div>
                    {o.histories.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-neutral-600">
                        <span className="text-neutral-400 shrink-0">{formatDateTime(h.createdAt)}</span>
                        <span className="font-medium text-black">[{h.toStatus}]</span>
                        <span>{h.note}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-200">
                    <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
                      <span>
                        {o.paymentMethod} ({o.paymentStatus}) · Tổng thanh toán:{" "}
                        <strong className="text-sm text-black">{formatVnd(o.grandTotal)}</strong>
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
                          onClick={() => setPayOrder(o)}
                          className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> Thanh toán VietQR
                        </button>
                      )}
                      {(o.status === "PENDING_PAYMENT" || o.status === "PENDING_CONFIRM") && (
                        <button
                          onClick={() => cancelOrder(o.id)}
                          className="px-3.5 py-1.5 border border-neutral-300 text-neutral-700 hover:border-black hover:text-black text-xs font-medium cursor-pointer"
                        >
                          Hủy đơn
                        </button>
                      )}
                      {o.status === "DELIVERED" && (
                        <>
                          <button
                            onClick={() => setReturnOrder(o)}
                            className="px-3.5 py-1.5 border border-neutral-300 text-black hover:border-black text-xs font-medium cursor-pointer"
                          >
                            Yêu cầu đổi trả
                          </button>
                          <button
                            onClick={() => completeOrder(o.id)}
                            className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhận hàng (+1% điểm)
                          </button>
                        </>
                      )}
                      {o.status === "RETURN_REJECTED" && (
                        <button
                          onClick={() => completeOrder(o.id)}
                          className="px-3.5 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn tất đơn hàng (+1% điểm)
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

      {/* Addresses */}
      {tab === "addresses" && (
        <div key="addresses" className="grid md:grid-cols-2 gap-6 items-start animate-tab-panel">
          <div className="space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="bg-white border border-neutral-200 p-4 flex justify-between items-start text-xs">
                <div>
                  <div className="font-semibold text-sm text-black">{a.receiverName} · {a.phone}</div>
                  <div className="text-neutral-600 mt-1">{a.fullAddress}</div>
                  {a.isDefault && <span className="inline-block mt-2 px-2 py-0.5 bg-neutral-100 border border-neutral-200 text-black text-[10px]">Mặc định</span>}
                </div>
                <button onClick={() => deleteAddress(a.id)} className="text-neutral-400 hover:text-black">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={saveAddress} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">Thêm địa chỉ mới</h3>
            <input required placeholder="Họ tên người nhận" value={addrForm.receiverName} onChange={(e) => setAddrForm({ ...addrForm, receiverName: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none" />
            <input required placeholder="Số điện thoại" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none" />
            <select value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none">
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Bình Dương">Bình Dương</option>
              <option value="Cần Thơ">Cần Thơ</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Quận/Huyện" value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none" />
              <input required placeholder="Phường/Xã" value={addrForm.ward} onChange={(e) => setAddrForm({ ...addrForm, ward: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none" />
            </div>
            <input required placeholder="Số nhà, tên đường" value={addrForm.streetAddress} onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none" />
            <label className="flex items-center gap-2 text-neutral-700">
              <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="accent-black" />
              Đặt làm địa chỉ mặc định
            </label>
            <button className="w-full py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase">Lưu địa chỉ</button>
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
                <div className="flex justify-between">
                  <span className="font-semibold text-sm text-black">Đơn #{r.orderCode} · {r.reasonCode}</span>
                  <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black font-medium">{r.status}</span>
                </div>
                <p className="text-neutral-600">{r.description}</p>
                <div>Phương thức hoàn: <strong className="text-black">{r.refundMethod}</strong> · Số tiền: <strong className="text-black">{formatVnd(r.refundAmount)}</strong></div>
                {r.adminNote && <div className="text-neutral-700">Phản hồi: {r.adminNote}</div>}
              </div>
            ))
          )}
        </div>
      )}

      {/* Wishlist */}
      {tab === "wishlist" && (
        <div key="wishlist" className="grid grid-cols-2 lg:grid-cols-4 gap-5 animate-tab-panel">
          {wishlist.length === 0 ? (
            <div className="col-span-4 border border-neutral-200 p-10 text-center text-sm text-neutral-500">Chưa có sản phẩm yêu thích.</div>
          ) : (
            wishlist.map((p) => <ProductCard key={p.id} product={p} />)
          )}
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
                      ? "Đã quá hạn giữ chỗ 15 phút"
                      : `Thời gian giữ hàng còn lại: ${formatRemaining(payOrder.paymentExpiresAt)} (đến ${formatDateTime(payOrder.paymentExpiresAt)})`}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setPayOrder(null)} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer">
                Đóng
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

                <div className="pt-3 border-t border-neutral-200 space-y-2">
                  <div className="text-[11px] text-neutral-500">Mô phỏng phản hồi thanh toán:</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={simulatingPay}
                      onClick={() => simulatePayment(payOrder.orderCode, true)}
                      className="flex-1 py-2 bg-black hover:bg-neutral-800 text-white font-medium disabled:opacity-50 cursor-pointer"
                    >
                      Đã thanh toán
                    </button>
                    <button
                      type="button"
                      disabled={simulatingPay}
                      onClick={() => simulatePayment(payOrder.orderCode, false)}
                      className="flex-1 py-2 border border-neutral-300 bg-white hover:border-black text-black font-medium disabled:opacity-50 cursor-pointer"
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

      {/* Return Modal */}
      {returnOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitReturn} className="animate-modal-in bg-white border border-neutral-200 max-w-lg w-full p-6 space-y-3 text-xs">
            <h3 className="font-semibold text-base text-black">Yêu cầu đổi trả — #{returnOrder.orderCode}</h3>
            <select value={retForm.reasonCode} onChange={(e) => setRetForm({ ...retForm, reasonCode: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="DAMAGED_IN_TRANSIT">Hư hại trong quá trình vận chuyển</option>
              <option value="CONDITION_MISMATCH">Tình trạng thẻ không đúng mô tả</option>
              <option value="WRONG_ITEM">Giao sai sản phẩm / ngôn ngữ</option>
              <option value="SUSPECTED_FAKE">Nghi ngờ sản phẩm không chính hãng</option>
            </select>
            <textarea required rows={3} placeholder="Mô tả chi tiết vấn đề..." value={retForm.description} onChange={(e) => setRetForm({ ...retForm, description: e.target.value })} className="w-full p-3 border border-neutral-300 bg-white" />
            <input required placeholder="Liên kết video mở hộp *" value={retForm.evidenceUrl} onChange={(e) => setRetForm({ ...retForm, evidenceUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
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
              <button type="button" onClick={() => setReturnOrder(null)} className="px-4 py-2 border border-neutral-300">Đóng</button>
              <button className="px-4 py-2 bg-black text-white font-medium">Gửi yêu cầu</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewItem && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-semibold text-base text-black">Đánh giá: {reviewItem.productName}</h3>
            <p className="text-neutral-600 bg-[#FAFAFA] border border-neutral-200 p-2.5">
              Đánh giá văn bản nhận +300 điểm, đính kèm hình ảnh nhận thêm +300 điểm.
            </p>
            <select value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value={5}>5 sao</option>
              <option value={4}>4 sao</option>
              <option value={3}>3 sao</option>
              <option value={2}>2 sao</option>
              <option value={1}>1 sao</option>
            </select>
            <textarea required minLength={10} rows={3} placeholder="Nhận xét về sản phẩm và đóng gói (tối thiểu 10 ký tự)..." value={revForm.content} onChange={(e) => setRevForm({ ...revForm, content: e.target.value })} className="w-full p-3 border border-neutral-300 bg-white" />
            <input placeholder="Liên kết hình ảnh (tùy chọn, +300 điểm)" value={revForm.imageUrl} onChange={(e) => setRevForm({ ...revForm, imageUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewItem(null)} className="px-4 py-2 border border-neutral-300">Đóng</button>
              <button className="px-4 py-2 bg-black text-white font-medium">Gửi đánh giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
