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

  // New Address Form
  const [addrForm, setAddrForm] = useState({
    receiverName: "",
    phone: "",
    province: "TP. Hồ Chí Minh",
    district: "",
    ward: "",
    streetAddress: "",
    isDefault: true
  });

  // Return Modal state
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

  // Review Modal state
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
    const reason = prompt("Nhập lý do hủy đơn hàng:") || "Khách hàng thay đổi nhu cầu";
    try {
      await apiFetch(`/api/v1/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason })
      });
      toast("Đã hủy đơn hàng và hoàn lại Voucher/PokéPoint (nếu có)!");
      await loadAll();
      await refreshUser();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const completeOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/complete`, { method: "POST" });
      toast("Đã hoàn tất đơn hàng và cộng 1% PokéPoint vào sổ cái!");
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
      toast("Đã thêm địa chỉ giao hàng!");
      setAddrForm({ receiverName: "", phone: "", province: "TP. Hồ Chí Minh", district: "", ward: "", streetAddress: "", isDefault: false });
      loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteAddress = async (id: number) => {
    await apiFetch(`/api/v1/auth/addresses/${id}`, { method: "DELETE" });
    toast("Đã xóa địa chỉ", "info");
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
      toast("Đã gửi yêu cầu đổi trả/hoàn tiền!");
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
        <p className="text-slate-600 mb-4">Vui lòng đăng nhập để quản lý tài khoản và theo dõi đơn hàng.</p>
        <Link href="/login" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">Đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header Summary */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400">Tài khoản Collector • {user.role}</div>
          <h1 className="text-2xl font-black mt-0.5">{user.fullName}</h1>
          <div className="text-xs text-slate-300 mt-0.5">{user.email} • {user.phone || "Chưa cập nhật SĐT"}</div>
        </div>
        <Link
          href="/account/points"
          className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2"
        >
          <Coins className="w-5 h-5" /> {user.pointBalance.toLocaleString()} PokéPoint • Điểm danh →
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "orders", label: `Đơn hàng (${orders.length})`, icon: Package },
          { id: "addresses", label: `Sổ địa chỉ (${addresses.length})`, icon: MapPin },
          { id: "returns", label: `Đổi trả/Hoàn tiền (${returns.length})`, icon: RefreshCw },
          { id: "wishlist", label: `Yêu thích (${wishlist.length})`, icon: Heart }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                tab === t.id
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border p-10 text-center text-sm text-slate-500">Bạn chưa có đơn hàng nào.</div>
          ) : (
            orders.map((o) => {
              const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-slate-100 text-slate-700" };
              return (
                <div key={o.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-black text-slate-900">Đơn #{o.orderCode}</span>
                      <span className="text-xs text-slate-400 ml-2">{formatDateTime(o.createdAt)}</span>
                      {o.trackingCode && (
                        <span className="ml-2 text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                          {o.shippingCarrier}: {o.trackingCode}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${st.color}`}>{st.label}</span>
                      <button
                        onClick={() => downloadPdf(o.id, o.orderCode)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Hóa đơn PDF
                      </button>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-2">
                    {o.items.map((it) => (
                      <div key={it.id} className="flex items-center gap-3 text-xs">
                        <img src={it.productImage || ""} alt={it.productName} className="w-11 h-14 object-contain rounded bg-slate-50 p-0.5" />
                        <div className="flex-1 min-w-0">
                          <Link href={`/products/${it.productSlug}`} className="font-bold hover:text-blue-600">{it.productName}</Link>
                          <div className="text-slate-500">{it.variantSummary} × {it.quantity}</div>
                        </div>
                        <div className="font-bold">{formatVnd(it.lineTotal)}</div>
                        {(o.status === "DELIVERED" || o.status === "COMPLETED") && (
                          <button
                            onClick={() => setReviewItem({ orderItemId: it.id, productName: it.productName })}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold flex items-center gap-1"
                          >
                            <Star className="w-3 h-3" /> Đánh giá (+Xu)
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Timeline */}
                  <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1.5">
                    <div className="font-bold text-slate-700">Lịch sử hành trình đơn hàng:</div>
                    {o.histories.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-slate-600">
                        <span className="text-slate-400 shrink-0">{formatDateTime(h.createdAt)}</span>
                        <span className="font-bold text-blue-700">[{h.toStatus}]</span>
                        <span>{h.note}</span>
                      </div>
                    ))}
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="text-xs text-slate-500">
                      Thanh toán: <strong>{o.paymentMethod}</strong> ({o.paymentStatus}) • Tổng:{" "}
                      <strong className="text-base text-blue-600">{formatVnd(o.grandTotal)}</strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(o.status === "PENDING_PAYMENT" || o.status === "PENDING_CONFIRM") && (
                        <button
                          onClick={() => cancelOrder(o.id)}
                          className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50"
                        >
                          Hủy đơn (Hoàn Voucher/Xu)
                        </button>
                      )}
                      {o.status === "DELIVERED" && (
                        <>
                          <button
                            onClick={() => setReturnOrder(o)}
                            className="px-3.5 py-2 rounded-xl border border-orange-300 text-orange-700 text-xs font-bold hover:bg-orange-50"
                          >
                            Yêu cầu Đổi trả/Hoàn tiền
                          </button>
                          <button
                            onClick={() => completeOrder(o.id)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Đã nhận hàng (+1% PokéPoint)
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

      {/* TAB 2: ADDRESSES */}
      {tab === "addresses" && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-start text-xs">
                <div>
                  <div className="font-bold text-sm">{a.receiverName} • {a.phone}</div>
                  <div className="text-slate-600 mt-1">{a.fullAddress}</div>
                  {a.isDefault && <span className="inline-block mt-2 px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[10px]">Địa chỉ mặc định</span>}
                </div>
                <button onClick={() => deleteAddress(a.id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={saveAddress} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
            <h3 className="font-extrabold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Thêm địa chỉ mới</h3>
            <input required placeholder="Họ tên người nhận" value={addrForm.receiverName} onChange={(e) => setAddrForm({ ...addrForm, receiverName: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <input required placeholder="Số điện thoại VN (09...)" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <select value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Bình Dương">Bình Dương</option>
              <option value="Cần Thơ">Cần Thơ</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Quận/Huyện" value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} className="px-3 py-2 rounded-xl border" />
              <input required placeholder="Phường/Xã" value={addrForm.ward} onChange={(e) => setAddrForm({ ...addrForm, ward: e.target.value })} className="px-3 py-2 rounded-xl border" />
            </div>
            <input required placeholder="Số nhà, tên đường" value={addrForm.streetAddress} onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />
              Đặt làm địa chỉ mặc định
            </label>
            <button className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold">Lưu địa chỉ</button>
          </form>
        </div>
      )}

      {/* TAB 3: RETURNS */}
      {tab === "returns" && (
        <div className="space-y-3">
          {returns.length === 0 ? (
            <div className="bg-white rounded-2xl border p-10 text-center text-sm text-slate-500">Chưa có yêu cầu đổi trả nào.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-bold text-sm">Đơn #{r.orderCode} — {r.reasonCode}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">{r.status}</span>
                </div>
                <p className="text-slate-600">{r.description}</p>
                <div>Phương thức hoàn: <strong>{r.refundMethod}</strong> • Số tiền: <strong className="text-blue-600">{formatVnd(r.refundAmount)}</strong></div>
                {r.adminNote && <div className="text-emerald-700 font-semibold">Phản hồi CSKH: {r.adminNote}</div>}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: WISHLIST */}
      {tab === "wishlist" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {wishlist.length === 0 ? (
            <div className="col-span-4 bg-white rounded-2xl border p-10 text-center text-sm text-slate-500">Danh sách yêu thích đang trống.</div>
          ) : (
            wishlist.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}

      {/* Return Modal */}
      {returnOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReturn} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base">Yêu cầu Đổi trả / Hoàn tiền — #{returnOrder.orderCode}</h3>
            <select value={retForm.reasonCode} onChange={(e) => setRetForm({ ...retForm, reasonCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
              <option value="DAMAGED_IN_TRANSIT">Hư hỏng / cong thẻ trong vận chuyển</option>
              <option value="CONDITION_MISMATCH">Tình trạng thực tế không đúng mô tả (NM/LP)</option>
              <option value="WRONG_ITEM">Giao sai thẻ / sai ngôn ngữ</option>
              <option value="SUSPECTED_FAKE">Nghi ngờ sản phẩm không chính hãng</option>
            </select>
            <textarea required rows={3} placeholder="Mô tả chi tiết sự cố..." value={retForm.description} onChange={(e) => setRetForm({ ...retForm, description: e.target.value })} className="w-full p-3 rounded-xl border" />
            <input required placeholder="Link video mở hộp (unbox) bắt buộc *" value={retForm.evidenceUrl} onChange={(e) => setRetForm({ ...retForm, evidenceUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <select value={retForm.refundMethod} onChange={(e) => setRetForm({ ...retForm, refundMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
              <option value="POKE_POINT">Hoàn tức thì vào ví PokéPoint (1 điểm = 1₫)</option>
              <option value="BANK_TRANSFER">Chuyển khoản ngân hàng (1–3 ngày làm việc)</option>
            </select>
            {retForm.refundMethod === "BANK_TRANSFER" && (
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="Ngân hàng" value={retForm.bankName} onChange={(e) => setRetForm({ ...retForm, bankName: e.target.value })} className="px-2.5 py-2 rounded-xl border" />
                <input required placeholder="Số TK" value={retForm.bankAccountNo} onChange={(e) => setRetForm({ ...retForm, bankAccountNo: e.target.value })} className="px-2.5 py-2 rounded-xl border" />
                <input required placeholder="Chủ TK" value={retForm.bankAccountHolder} onChange={(e) => setRetForm({ ...retForm, bankAccountHolder: e.target.value })} className="px-2.5 py-2 rounded-xl border" />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReturnOrder(null)} className="px-4 py-2 rounded-xl border">Hủy</button>
              <button className="px-4 py-2 rounded-xl bg-orange-600 text-white font-bold">Gửi yêu cầu</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base">Đánh giá: {reviewItem.productName}</h3>
            <p className="text-emerald-700 bg-emerald-50 p-2 rounded-lg">Nhận +300 PokéPoint cơ bản, thêm +300 Xu nếu có ảnh!</p>
            <select value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border">
              <option value={5}>5 sao — Rất hài lòng</option>
              <option value={4}>4 sao — Hài lòng</option>
              <option value={3}>3 sao — Bình thường</option>
              <option value={2}>2 sao — Chưa tốt</option>
              <option value={1}>1 sao — Không hài lòng</option>
            </select>
            <textarea required minLength={10} rows={3} placeholder="Chia sẻ cảm nhận về chất lượng thẻ & đóng gói 4 lớp (tối thiểu 10 ký tự)..." value={revForm.content} onChange={(e) => setRevForm({ ...revForm, content: e.target.value })} className="w-full p-3 rounded-xl border" />
            <input placeholder="URL ảnh chụp thẻ thực tế (tùy chọn, +300 Xu)" value={revForm.imageUrl} onChange={(e) => setRevForm({ ...revForm, imageUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewItem(null)} className="px-4 py-2 rounded-xl border">Đóng</button>
              <button className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">Gửi đánh giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
