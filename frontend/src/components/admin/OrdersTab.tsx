"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileText, Search, X } from "lucide-react";
import { API_BASE, apiFetch, getAccessToken } from "@/lib/api";
import { OrderRecord } from "@/lib/types";
import {
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL
} from "@/lib/format";
import { useApp } from "@/context/AppContext";

interface OrdersTabProps {
  orders: OrderRecord[];
  onReload: () => void;
  readOnly?: boolean;
}

const STATUS_FILTERS = [
  { id: "ALL", label: "Tất cả" },
  { id: "PENDING_PAYMENT", label: "Chờ TT" },
  { id: "PENDING_CONFIRM", label: "Chờ XN" },
  { id: "CONFIRMED", label: "Đã XN" },
  { id: "PACKING", label: "Đóng gói" },
  { id: "SHIPPING", label: "Đang giao" },
  { id: "DELIVERED", label: "Đã giao" },
  { id: "COMPLETED", label: "Hoàn thành" },
  { id: "CANCELLED", label: "Đã hủy" }
];

const DEFAULT_PACK_FORM = {
  sleeveProtected: true,
  toploaderProtected: true,
  cardboardSandwiched: true,
  bubbleWrapped: true,
  tamperSealApplied: true,
  packingProofUrl: "https://example.com/packing-photo.jpg",
  note: "Đóng gói đủ sleeve, toploader, bìa cứng và chống sốc"
};

export default function OrdersTab({ orders, onReload, readOnly = false }: OrdersTabProps) {
  const { toast } = useApp();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [packOrder, setPackOrder] = useState<OrderRecord | null>(null);
  const [packForm, setPackForm] = useState(DEFAULT_PACK_FORM);

  const [shipOrder, setShipOrder] = useState<OrderRecord | null>(null);
  const [shipForm, setShipForm] = useState({ shippingCarrier: "Giao Hàng Nhanh (GHN)", trackingCode: "" });

  const [cancelOrder, setCancelOrder] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState("Hết hàng thực tế tại kho");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPackOrder(null);
        setShipOrder(null);
        setCancelOrder(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!kw) return true;
      return (
        o.orderCode.toLowerCase().includes(kw) ||
        o.receiverName.toLowerCase().includes(kw) ||
        o.receiverPhone.toLowerCase().includes(kw) ||
        o.customerEmail.toLowerCase().includes(kw)
      );
    });
  }, [orders, statusFilter, search]);

  const orderAction = async (path: string, body?: object) => {
    try {
      const res = await apiFetch(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      toast(res.message);
      setPackOrder(null);
      setShipOrder(null);
      setCancelOrder(null);
      onReload();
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

  return (
    <div className="space-y-4 animate-tab-panel">
      {readOnly && (
        <div className="p-3 border border-neutral-200 bg-[#FAFAFA] text-xs text-neutral-600">
          Chế độ tra cứu đơn hàng dành cho CSKH (chỉ xem thông tin để hỗ trợ khách hàng).
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="border border-neutral-200 bg-[#FAFAFA] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const count = f.id === "ALL" ? orders.length : orders.filter((o) => o.status === f.id).length;
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-medium border cursor-pointer transition-colors duration-150 ${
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã đơn, tên người nhận, SĐT, email..."
            className="w-full pl-3 pr-9 py-2 border border-neutral-300 bg-white focus:border-black text-xs"
          />
          <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
          Không tìm thấy đơn hàng phù hợp.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => {
            const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-neutral-100 text-neutral-700 border-neutral-200" };
            const canCancel = !readOnly && ["PENDING_PAYMENT", "PENDING_CONFIRM", "CONFIRMED", "PACKING"].includes(o.status);
            return (
              <div key={o.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-3">
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <div>
                    <span className="font-semibold text-sm text-black">#{o.orderCode}</span>
                    <span className="ml-2 text-neutral-400">{formatDateTime(o.createdAt)}</span>
                    <div className="text-neutral-600 mt-1">
                      <strong className="text-black">{o.receiverName}</strong> ({o.receiverPhone}) · {o.shippingAddressFull}
                    </div>
                    {o.customerNote && <div className="text-neutral-500 mt-0.5">Ghi chú: {o.customerNote}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-0.5 text-[11px] font-medium border ${st.color}`}>{st.label}</span>
                    <button
                      type="button"
                      onClick={() => downloadPdf(o.id, o.orderCode)}
                      className="px-2.5 py-1 border border-neutral-300 hover:border-black text-black flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>

                <div className="bg-[#FAFAFA] border border-neutral-100 p-3 space-y-1">
                  {o.items.map((i) => (
                    <div key={i.id} className="flex justify-between gap-2">
                      <span>{i.productName} ({i.sku}) × {i.quantity}</span>
                      <span className="font-medium text-black">{formatVnd(i.lineTotal)}</span>
                    </div>
                  ))}
                  {o.packingChecklist && (
                    <div className="pt-2 mt-2 border-t border-neutral-200 text-[11px] text-neutral-600">
                      Checklist đóng gói:{" "}
                      {[
                        o.packingChecklist.sleeveProtected && "Sleeve",
                        o.packingChecklist.toploaderProtected && "Toploader",
                        o.packingChecklist.cardboardSandwiched && "Bìa cứng",
                        o.packingChecklist.bubbleWrapped && "Xốp hơi",
                        o.packingChecklist.tamperSealApplied && "Tem niêm phong"
                      ].filter(Boolean).join(" · ")}
                      {o.packingProofUrl && (
                        <a href={o.packingProofUrl} target="_blank" rel="noreferrer" className="ml-2 underline text-black">
                          Xem ảnh
                        </a>
                      )}
                    </div>
                  )}
                  {o.trackingCode && (
                    <div className="text-[11px] text-neutral-600">
                      Vận chuyển: <strong className="text-black">{o.shippingCarrier}</strong> · Mã: <strong className="text-black">{o.trackingCode}</strong>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-neutral-200">
                  <div>
                    Tổng: <strong className="text-black text-sm">{formatVnd(o.grandTotal)}</strong> ·{" "}
                    {PAYMENT_METHOD_LABEL[o.paymentMethod] || o.paymentMethod} ({PAYMENT_STATUS_LABEL[o.paymentStatus] || o.paymentStatus})
                    {o.cancelReason && <span className="ml-2 text-red-700">Lý do hủy: {o.cancelReason}</span>}
                  </div>
                  {!readOnly && (
                    <div className="flex flex-wrap gap-2">
                      {o.status === "PENDING_CONFIRM" && (
                        <button type="button" onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/confirm`)} className="px-3 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer">
                          Xác nhận đơn
                        </button>
                      )}
                      {o.status === "CONFIRMED" && (
                        <button
                          type="button"
                          onClick={() => { setPackForm(DEFAULT_PACK_FORM); setPackOrder(o); }}
                          className="px-3 py-1.5 border border-black bg-white hover:bg-neutral-100 text-black font-medium cursor-pointer"
                        >
                          Kiểm đóng gói
                        </button>
                      )}
                      {o.status === "PACKING" && (
                        <button
                          type="button"
                          onClick={() => {
                            setShipForm({
                              shippingCarrier: o.shippingCarrier || "Giao Hàng Nhanh (GHN)",
                              trackingCode: `GHN${o.orderCode.replace(/[^0-9]/g, "").slice(-8)}`
                            });
                            setShipOrder(o);
                          }}
                          className="px-3 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer"
                        >
                          Bàn giao vận chuyển
                        </button>
                      )}
                      {o.status === "SHIPPING" && (
                        <button type="button" onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/deliver`)} className="px-3 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer">
                          Đánh dấu đã giao
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => { setCancelOrder(o); setCancelReason(o.paymentStatus === "PAID" ? "Hết hàng thực tế (hoàn tiền ví điểm)" : "Hết hàng thực tế tại kho"); }}
                          className="px-3 py-1.5 border border-red-300 text-red-700 hover:border-red-600 font-medium cursor-pointer"
                        >
                          Hủy đơn
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Packing Modal */}
      {packOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Kiểm tra đóng gói — #{packOrder.orderCode}</h3>
              <button type="button" onClick={() => setPackOrder(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            {[
              ["sleeveProtected", "1. Bọc sleeve mềm (bắt buộc)"],
              ["toploaderProtected", "2. Đặt trong toploader cứng (bắt buộc)"],
              ["cardboardSandwiched", "3. Kẹp bìa cứng 2 mặt"],
              ["bubbleWrapped", "4. Quấn màng xốp chống sốc (bắt buộc)"],
              ["tamperSealApplied", "5. Dán tem niêm phong"]
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(packForm[key as keyof typeof packForm])}
                  onChange={(e) => setPackForm({ ...packForm, [key]: e.target.checked })}
                  className="accent-black"
                />
                <span>{label}</span>
              </label>
            ))}
            <input value={packForm.packingProofUrl} onChange={(e) => setPackForm({ ...packForm, packingProofUrl: e.target.value })} placeholder="Liên kết ảnh/video đóng gói" className="w-full px-3 py-2 border border-neutral-300" />
            <input value={packForm.note} onChange={(e) => setPackForm({ ...packForm, note: e.target.value })} placeholder="Ghi chú đóng gói" className="w-full px-3 py-2 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPackOrder(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button type="button" onClick={() => orderAction(`/api/v1/admin/orders/${packOrder.id}/pack`, packForm)} className="px-4 py-2 bg-black text-white font-medium cursor-pointer">
                Xác nhận đóng gói
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ship Modal */}
      {shipOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Bàn giao vận chuyển — #{shipOrder.orderCode}</h3>
              <button type="button" onClick={() => setShipOrder(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <select value={shipForm.shippingCarrier} onChange={(e) => setShipForm({ ...shipForm, shippingCarrier: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="Giao Hàng Nhanh (GHN)">Giao Hàng Nhanh (GHN)</option>
              <option value="Giao Hàng Tiết Kiệm (GHTK)">Giao Hàng Tiết Kiệm (GHTK)</option>
              <option value="J&T Express">J&amp;T Express</option>
              <option value="Viettel Post">Viettel Post</option>
              <option value="Giao hỏa tốc nội thành">Giao hỏa tốc nội thành</option>
            </select>
            <input value={shipForm.trackingCode} onChange={(e) => setShipForm({ ...shipForm, trackingCode: e.target.value })} placeholder="Mã vận đơn" className="w-full px-3 py-2 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShipOrder(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button type="button" onClick={() => orderAction(`/api/v1/admin/orders/${shipOrder.id}/ship`, shipForm)} className="px-4 py-2 bg-black text-white font-medium cursor-pointer">
                Xác nhận gửi hàng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Hủy đơn hàng — #{cancelOrder.orderCode}</h3>
              <button type="button" onClick={() => setCancelOrder(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            {cancelOrder.paymentStatus === "PAID" && (
              <div className="p-3 bg-[#FAFAFA] border border-neutral-300 text-neutral-700">
                Đơn đã thanh toán <strong>{formatVnd(cancelOrder.grandTotal)}</strong>. Khi hủy, hệ thống sẽ tự động hoàn tiền vào ví điểm của khách, nhả tồn kho và trừ lại lượt bán.
              </div>
            )}
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn..."
              className="w-full p-3 border border-neutral-300 bg-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCancelOrder(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Đóng</button>
              <button
                type="button"
                onClick={() => orderAction(`/api/v1/admin/orders/${cancelOrder.id}/cancel`, { reason: cancelReason.trim() || "Hủy bởi quản trị viên" })}
                className="px-4 py-2 bg-black text-white font-medium cursor-pointer"
              >
                Xác nhận hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
