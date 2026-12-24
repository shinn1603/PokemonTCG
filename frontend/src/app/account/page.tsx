"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Package,
  MapPin,
  RefreshCw,
  Heart,
  FileText,
  Coins,
  Star,
  Plus,
  Trash2,
  CheckCircle2
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { API_BASE, apiFetch, getAccessToken } from "@/lib/api";
import { Address, OrderRecord, ProductSummary } from "@/lib/types";
import { formatDateTime, formatVnd, ORDER_STATUS_META } from "@/lib/format";
import ProductCard from "@/components/ProductCard";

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

  const cancelOrder = async (orderId: number) => {
    const reason = prompt("Nhập lý do hủy đơn:") || "Đổi ý không mua nữa";
    try {
      await apiFetch(`/api/v1/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason })
      });
      toast("Đã hủy đơn và hoàn lại mã giảm giá / Xu đã dùng.");
      await loadAll();
      await refreshUser();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const completeOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/complete`, { method: "POST" });
      toast("Đã xác nhận nhận hàng và cộng 1% điểm Xu!");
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
      if (!res.ok) throw new Error("Không tải được hóa đơn PDF");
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
      toast("Đã lưu địa chỉ mới.");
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
      toast("Đã gửi yêu cầu đổi trả cho shop.");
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
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-stone-600 mb-4">Đăng nhập để xem đơn hàng và sổ địa chỉ của bạn.</p>
        <Link href="/login" className="px-5 py-2.5 rounded-xl bg-[#C12B2B] text-white font-bold text-sm">Đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-[#1C1917] text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-stone-400">Tài khoản thành viên</div>
          <h1 className="text-2xl font-black mt-0.5">{user.fullName}</h1>
          <div className="text-xs text-stone-300 mt-0.5">{user.email} • {user.phone || "Chưa cập nhật SĐT"}</div>
        </div>
        <Link
          href="/account/points"
          className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm flex items-center gap-2 transition"
        >
          <Coins className="w-5 h-5" /> {user.pointBalance.toLocaleString()} Xu • Điểm danh →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "orders", label: `Đơn hàng (${orders.length})`, icon: Package },
          { id: "addresses", label: `Địa chỉ (${addresses.length})`, icon: MapPin },
          { id: "returns", label: `Đổi trả (${returns.length})`, icon: RefreshCw },
          { id: "wishlist", label: `Yêu thích (${wishlist.length})`, icon: Heart }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                tab === t.id
                  ? "bg-[#1C1917] text-white border-[#1C1917]"
                  : "bg-white text-stone-700 border-[#E5DFD5] hover:bg-[#FAF9F6]"
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-10 text-center text-sm text-stone-500">Bạn chưa có đơn hàng nào.</div>
          ) : (
            orders.map((o) => {
              const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-stone-100 text-stone-700" };
              return (
                <div key={o.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <span className="font-black text-stone-900">Đơn #{o.orderCode}</span>
                      <span className="text-xs text-stone-400 ml-2">{formatDateTime(o.createdAt)}</span>
                      {o.trackingCode && (
                        <span className="ml-2 text-xs font-semibold text-stone-700 bg-[#F7F5F0] px-2 py-0.5 rounded">
                          {o.shippingCarrier}: {o.trackingCode}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${st.color}`}>{st.label}</span>
                      <button
                        onClick={() => downloadPdf(o.id, o.orderCode)}
                        className="px-2.5 py-1 rounded-lg border border-[#E5DFD5] text-xs font-semibold hover:bg-[#F7F5F0] flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Tải hóa đơn
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {o.items.map((it) => (
                      <div key={it.id} className="flex items-center gap-3 text-xs">
                        <img src={it.productImage || ""} alt={it.productName} className="w-11 h-14 object-contain rounded bg-[#F4F1EA] p-0.5" />
                        <div className="flex-1 min-w-0">
                          <Link href={`/products/${it.productSlug}`} className="font-bold hover:text-[#C12B2B]">{it.productName}</Link>
                          <div className="text-stone-500">{it.variantSummary} × {it.quantity}</div>
                        </div>
                        <div className="font-bold">{formatVnd(it.lineTotal)}</div>
                        {(o.status === "DELIVERED" || o.status === "COMPLETED") && (
                          <button
                            onClick={() => setReviewItem({ orderItemId: it.id, productName: it.productName })}
                            className="px-2.5 py-1 rounded-lg bg-[#FEF9EC] text-[#9A6700] border border-[#F3DFA2] font-bold flex items-center gap-1"
                          >
                            <Star className="w-3 h-3" /> Đánh giá
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#FAF9F6] rounded-xl p-3 text-xs space-y-1.5">
                    <div className="font-bold text-stone-700">Lịch sử cập nhật đơn:</div>
                    {o.histories.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-stone-600">
                        <span className="text-stone-400 shrink-0">{formatDateTime(h.createdAt)}</span>
                        <span className="font-bold text-stone-800">[{h.toStatus}]</span>
                        <span>{h.note}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                    <div className="text-xs text-stone-500">
                      {o.paymentMethod} ({o.paymentStatus}) • Tổng:{" "}
                      <strong className="text-base text-[#C12B2B]">{formatVnd(o.grandTotal)}</strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(o.status === "PENDING_PAYMENT" || o.status === "PENDING_CONFIRM") && (
                        <button
                          onClick={() => cancelOrder(o.id)}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-[#C12B2B] text-xs font-bold hover:bg-red-50"
                        >
                          Hủy đơn
                        </button>
                      )}
                      {o.status === "DELIVERED" && (
                        <>
                          <button
                            onClick={() => setReturnOrder(o)}
                            className="px-3.5 py-2 rounded-xl border border-amber-300 text-amber-800 text-xs font-bold hover:bg-amber-50"
                          >
                            Yêu cầu đổi trả
                          </button>
                          <button
                            onClick={() => completeOrder(o.id)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Đã nhận hàng (+1% Xu)
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-4 flex justify-between items-start text-xs">
                <div>
                  <div className="font-bold text-sm text-stone-900">{a.receiverName} • {a.phone}</div>
                  <div className="text-stone-600 mt-1">{a.fullAddress}</div>
                  {a.isDefault && <span className="inline-block mt-2 px-2 py-0.5 rounded bg-stone-200 text-stone-700 font-bold text-[10px]">Mặc định</span>}
                </div>
                <button onClick={() => deleteAddress(a.id)} className="text-stone-400 hover:text-[#C12B2B]">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={saveAddress} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-3 text-xs">
            <h3 className="font-extrabold text-sm flex items-center gap-1.5 text-stone-900"><Plus className="w-4 h-4" /> Thêm địa chỉ nhận hàng</h3>
            <input required placeholder="Họ tên người nhận" value={addrForm.receiverName} onChange={(e) => setAddrForm({ ...addrForm, receiverName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <input required placeholder="Số điện thoại (09...)" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <select value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]">
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Bình Dương">Bình Dương</option>
              <option value="Cần Thơ">Cần Thơ</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Quận/Huyện" value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
              <input required placeholder="Phường/Xã" value={addrForm.ward} onChange={(e) => setAddrForm({ ...addrForm, ward: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            </div>
            <input required placeholder="Số nhà, tên đường" value={addrForm.streetAddress} onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />
              Đặt làm địa chỉ mặc định
            </label>
            <button className="w-full py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#C12B2B] text-white font-bold transition">Lưu địa chỉ</button>
          </form>
        </div>
      )}

      {tab === "returns" && (
        <div className="space-y-3">
          {returns.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-10 text-center text-sm text-stone-500">Chưa có yêu cầu đổi trả nào.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-bold text-sm text-stone-900">Đơn #{r.orderCode} — {r.reasonCode}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">{r.status}</span>
                </div>
                <p className="text-stone-600">{r.description}</p>
                <div>Hình thức hoàn: <strong>{r.refundMethod}</strong> • Số tiền: <strong className="text-[#C12B2B]">{formatVnd(r.refundAmount)}</strong></div>
                {r.adminNote && <div className="text-emerald-700 font-semibold">Shop phản hồi: {r.adminNote}</div>}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {wishlist.length === 0 ? (
            <div className="col-span-4 bg-white rounded-2xl border border-[#E7E2D8] p-10 text-center text-sm text-stone-500">Chưa có sản phẩm nào được lưu.</div>
          ) : (
            wishlist.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}

      {returnOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReturn} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base text-stone-900">Yêu cầu đổi trả — Đơn #{returnOrder.orderCode}</h3>
            <select value={retForm.reasonCode} onChange={(e) => setRetForm({ ...retForm, reasonCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]">
              <option value="DAMAGED_IN_TRANSIT">Hàng bị móp / cong khi giao</option>
              <option value="CONDITION_MISMATCH">Độ mới không đúng mô tả (NM/LP)</option>
              <option value="WRONG_ITEM">Giao sai thẻ / sai ngôn ngữ</option>
              <option value="SUSPECTED_FAKE">Nghi ngờ hàng không chính hãng</option>
            </select>
            <textarea required rows={3} placeholder="Mô tả tình trạng bạn gặp phải..." value={retForm.description} onChange={(e) => setRetForm({ ...retForm, description: e.target.value })} className="w-full p-3 rounded-xl border border-[#E5DFD5]" />
            <input required placeholder="Link video khui hộp (bắt buộc) *" value={retForm.evidenceUrl} onChange={(e) => setRetForm({ ...retForm, evidenceUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]" />
            <select value={retForm.refundMethod} onChange={(e) => setRetForm({ ...retForm, refundMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]">
              <option value="POKE_POINT">Hoàn ngay vào ví Xu (1 Xu = 1₫)</option>
              <option value="BANK_TRANSFER">Chuyển khoản ngân hàng (1–3 ngày)</option>
            </select>
            {retForm.refundMethod === "BANK_TRANSFER" && (
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="Ngân hàng" value={retForm.bankName} onChange={(e) => setRetForm({ ...retForm, bankName: e.target.value })} className="px-2.5 py-2 rounded-xl border border-[#E5DFD5]" />
                <input required placeholder="Số TK" value={retForm.bankAccountNo} onChange={(e) => setRetForm({ ...retForm, bankAccountNo: e.target.value })} className="px-2.5 py-2 rounded-xl border border-[#E5DFD5]" />
                <input required placeholder="Chủ TK" value={retForm.bankAccountHolder} onChange={(e) => setRetForm({ ...retForm, bankAccountHolder: e.target.value })} className="px-2.5 py-2 rounded-xl border border-[#E5DFD5]" />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReturnOrder(null)} className="px-4 py-2 rounded-xl border">Hủy</button>
              <button className="px-4 py-2 rounded-xl bg-[#C12B2B] text-white font-bold">Gửi yêu cầu</button>
            </div>
          </form>
        </div>
      )}

      {reviewItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base text-stone-900">Đánh giá: {reviewItem.productName}</h3>
            <p className="text-[#9A6700] bg-[#FEF9EC] p-2.5 rounded-lg">Viết đánh giá nhận +300 Xu, thêm ảnh nhận thêm +300 Xu.</p>
            <select value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]">
              <option value={5}>5 sao — Rất hài lòng</option>
              <option value={4}>4 sao — Hài lòng</option>
              <option value={3}>3 sao — Bình thường</option>
              <option value={2}>2 sao — Chưa ưng lắm</option>
              <option value={1}>1 sao — Không hài lòng</option>
            </select>
            <textarea required minLength={10} rows={3} placeholder="Chia sẻ cảm nhận về thẻ và cách shop gói hàng (tối thiểu 10 ký tự)..." value={revForm.content} onChange={(e) => setRevForm({ ...revForm, content: e.target.value })} className="w-full p-3 rounded-xl border border-[#E5DFD5]" />
            <input placeholder="Link ảnh chụp thẻ (không bắt buộc, +300 Xu)" value={revForm.imageUrl} onChange={(e) => setRevForm({ ...revForm, imageUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewItem(null)} className="px-4 py-2 rounded-xl border">Đóng</button>
              <button className="px-4 py-2 rounded-xl bg-[#1C1917] text-white font-bold">Gửi đánh giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
