"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Layers,
  Ticket,
  RefreshCw,
  Headphones,
  DownloadCloud,
  AlertTriangle,
  Send
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { OrderRecord, ProductDetail, Voucher } from "@/lib/types";
import { formatDateTime, formatVnd, ORDER_STATUS_META } from "@/lib/format";

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  cancellationRatePercent: number;
  totalCustomers: number;
  totalProducts: number;
  revenueLast7Days: { date: string; revenue: number; orderCount: number }[];
  topSellingProducts: { id: number; name: string; productType: string; soldCount: number }[];
  lowStockAlerts: { variantId: number; sku: string; productName: string; variantSummary: string; availableStock: number; reservedStock: number }[];
}

interface TcgApiPreview {
  externalId: string;
  name: string;
  setCode: string;
  setName: string;
  series: string;
  cardNumber: string;
  rarity: string;
  supertype: string;
  subtypes: string;
  pokemonType: string;
  hp?: number;
  artist: string;
  imageUrl: string;
  suggestedVndPrice: number;
}

interface AdminReturn {
  id: number;
  orderCode: string;
  customerEmail: string;
  reasonCode: string;
  description: string;
  evidenceUrls: string[];
  refundMethod: string;
  refundAmount: number;
  status: string;
  createdAt: string;
}

interface ChatRoomItem {
  id: number;
  customerName: string;
  customerEmail: string;
  lastMessageAt: string;
}

interface ChatMsg {
  id: number;
  senderName: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

export default function AdminPage() {
  const { user, toast } = useApp();
  const [tab, setTab] = useState<"dashboard" | "orders" | "catalog" | "vouchers" | "returns" | "support">("dashboard");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [returns, setReturns] = useState<AdminReturn[]>([]);
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [roomMsgs, setRoomMsgs] = useState<ChatMsg[]>([]);
  const [staffReply, setStaffReply] = useState("");

  const [apiQuery, setApiQuery] = useState("Charizard");
  const [apiResults, setApiResults] = useState<TcgApiPreview[]>([]);
  const [searchingApi, setSearchingApi] = useState(false);

  const [packOrder, setPackOrder] = useState<OrderRecord | null>(null);
  const [packForm, setPackForm] = useState({
    sleeveProtected: true,
    toploaderProtected: true,
    cardboardSandwiched: true,
    bubbleWrapped: true,
    tamperSealApplied: true,
    packingProofUrl: "https://example.com/packing-photo.jpg",
    note: "Đã bọc đủ sleeve, toploader và chống sốc"
  });

  const [shipOrder, setShipOrder] = useState<OrderRecord | null>(null);
  const [shipForm, setShipForm] = useState({ shippingCarrier: "Giao Hàng Nhanh (GHN)", trackingCode: "GHN2025888999" });

  const [vForm, setVForm] = useState({
    code: "",
    title: "",
    voucherType: "FIXED_AMOUNT",
    discountValue: 50000,
    minOrderAmount: 500000,
    usageLimit: 100
  });

  const isStaff = user && ["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(user.role);

  useEffect(() => {
    if (!user) return;
    if (user.role === "STAFF_WAREHOUSE") setTab("orders");
    if (user.role === "STAFF_CSKH") setTab("returns");
  }, [user]);

  const loadData = useCallback(async () => {
    if (!user || !isStaff) return;
    if (user.role === "ADMIN") {
      apiFetch<DashboardStats>("/api/v1/admin/analytics/dashboard").then((r) => setStats(r.data)).catch(() => {});
      apiFetch<ProductDetail[]>("/api/v1/admin/catalog/products").then((r) => setProducts(r.data || [])).catch(() => {});
      apiFetch<Voucher[]>("/api/v1/admin/vouchers").then((r) => setVouchers(r.data || [])).catch(() => {});
    }
    if (user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE") {
      apiFetch<OrderRecord[]>("/api/v1/admin/orders").then((r) => setOrders(r.data || [])).catch(() => {});
    }
    if (user.role === "ADMIN" || user.role === "STAFF_CSKH") {
      apiFetch<AdminReturn[]>("/api/v1/admin/returns").then((r) => setReturns(r.data || [])).catch(() => {});
      apiFetch<ChatRoomItem[]>("/api/v1/admin/support/rooms").then((r) => setRooms(r.data || [])).catch(() => {});
    }
  }, [user, isStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeRoomId) return;
    const fetchMsgs = () => {
      apiFetch<ChatMsg[]>(`/api/v1/support/rooms/${activeRoomId}/messages`)
        .then((r) => setRoomMsgs(r.data || []))
        .catch(() => {});
    };
    fetchMsgs();
    const t = setInterval(fetchMsgs, 4000);
    return () => clearInterval(t);
  }, [activeRoomId]);

  const orderAction = async (path: string, body?: object) => {
    try {
      const res = await apiFetch(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      toast(res.message);
      setPackOrder(null);
      setShipOrder(null);
      loadData();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const searchTcgApi = async () => {
    if (!apiQuery.trim()) return;
    setSearchingApi(true);
    try {
      const res = await apiFetch<TcgApiPreview[]>(`/api/v1/admin/catalog/tcg-api/search?q=${encodeURIComponent(apiQuery.trim())}`);
      setApiResults(res.data || []);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSearchingApi(false);
    }
  };

  const importCard = async (c: TcgApiPreview) => {
    try {
      await apiFetch("/api/v1/admin/catalog/tcg-api/import", {
        method: "POST",
        body: JSON.stringify({
          externalId: c.externalId,
          name: c.name,
          setCode: c.setCode,
          setName: c.setName,
          series: c.series,
          cardNumber: c.cardNumber,
          rarity: c.rarity,
          supertype: c.supertype,
          subtypes: c.subtypes,
          pokemonType: c.pokemonType,
          hp: c.hp,
          artist: c.artist,
          imageUrl: c.imageUrl,
          language: "EN",
          finish: "HOLO",
          cardCondition: "NM",
          price: c.suggestedVndPrice,
          stock: 5
        })
      });
      toast(`Đã thêm thẻ ${c.name} vào kho.`);
      loadData();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const createVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 86400000);
    try {
      await apiFetch("/api/v1/admin/vouchers", {
        method: "POST",
        body: JSON.stringify({
          ...vForm,
          scopeType: "ALL",
          perUserLimit: 2,
          startDate: now.toISOString().slice(0, 19),
          endDate: end.toISOString().slice(0, 19)
        })
      });
      toast("Đã tạo mã giảm giá.");
      setVForm({ code: "", title: "", voucherType: "FIXED_AMOUNT", discountValue: 50000, minOrderAmount: 500000, usageLimit: 100 });
      loadData();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const processReturn = async (id: number, action: "APPROVE" | "REJECT" | "REFUND") => {
    try {
      await apiFetch(`/api/v1/admin/returns/${id}/process`, {
        method: "POST",
        body: JSON.stringify({
          action,
          adminNote: action === "REFUND" ? "Đã kiểm tra video mở hộp và hoàn tiền" : `Đã cập nhật trạng thái ${action}`,
          refundTxRef: action === "REFUND" ? "REF-" + Date.now() : null,
          restockItems: action === "REFUND"
        })
      });
      toast("Đã cập nhật yêu cầu đổi trả.");
      loadData();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const sendStaffMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoomId || !staffReply.trim()) return;
    const res = await apiFetch<ChatMsg>(`/api/v1/support/rooms/${activeRoomId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: staffReply.trim() })
    });
    setRoomMsgs((prev) => [...prev, res.data]);
    setStaffReply("");
  };

  if (!user || !isStaff) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-xl font-black text-stone-900">Trang quản lý cửa hàng</h1>
        <p className="text-sm text-stone-500">Vui lòng đăng nhập bằng tài khoản quản lý, kho hoặc CSKH.</p>
        <Link href="/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#C12B2B] text-white text-sm font-bold">Đi tới đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#C12B2B]">{user.role}</span>
          <h1 className="text-2xl font-black text-stone-900">Quản lý cửa hàng PokéVault</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard, show: user.role === "ADMIN" },
            { id: "orders", label: `Đơn hàng (${orders.length})`, icon: Package, show: user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE" },
            { id: "catalog", label: "Kho thẻ & Nhập API", icon: Layers, show: user.role === "ADMIN" },
            { id: "vouchers", label: "Mã giảm giá", icon: Ticket, show: user.role === "ADMIN" },
            { id: "returns", label: `Đổi trả (${returns.length})`, icon: RefreshCw, show: user.role === "ADMIN" || user.role === "STAFF_CSKH" },
            { id: "support", label: `Tin nhắn khách (${rooms.length})`, icon: Headphones, show: user.role === "ADMIN" || user.role === "STAFF_CSKH" }
          ].filter((t) => t.show).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                  tab === t.id ? "bg-[#1C1917] text-white border-[#1C1917]" : "bg-white text-stone-700 border-[#E5DFD5]"
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "dashboard" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <div className="text-xs text-stone-500">Tổng doanh thu</div>
              <div className="text-2xl font-black text-[#C12B2B] mt-1">{formatVnd(stats.totalRevenue)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <div className="text-xs text-stone-500">Tổng số đơn</div>
              <div className="text-2xl font-black text-stone-900 mt-1">{stats.totalOrders}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <div className="text-xs text-stone-500">Trung bình / đơn</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{formatVnd(stats.averageOrderValue)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <div className="text-xs text-stone-500">Tỷ lệ hủy / hoàn</div>
              <div className="text-2xl font-black text-stone-800 mt-1">{stats.cancellationRatePercent}%</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <h3 className="font-extrabold text-sm mb-3 flex items-center gap-1.5 text-[#9A6700]">
                <AlertTriangle className="w-4 h-4" /> Sản phẩm sắp hết hàng (≤ 3 cái)
              </h3>
              <div className="space-y-2 text-xs">
                {stats.lowStockAlerts.map((item) => (
                  <div key={item.variantId} className="flex justify-between items-center p-2.5 rounded-xl bg-[#FEF9EC] border border-[#F3DFA2]">
                    <div>
                      <div className="font-bold text-stone-900">{item.productName}</div>
                      <div className="text-stone-500">{item.sku} • {item.variantSummary}</div>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-[#C12B2B]">Còn {item.availableStock}</span>
                      {item.reservedStock > 0 && <div className="text-[10px] text-amber-800">Đang giữ: {item.reservedStock}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5">
              <h3 className="font-extrabold text-sm mb-3 text-stone-900">Bán chạy nhất</h3>
              <div className="space-y-2 text-xs">
                {stats.topSellingProducts.map((p) => (
                  <div key={p.id} className="flex justify-between p-2.5 rounded-xl bg-[#FAF9F6]">
                    <span className="font-bold text-stone-800">{p.name}</span>
                    <span className="text-[#C12B2B] font-extrabold">Đã bán {p.soldCount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.map((o) => {
            const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-stone-100" };
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 text-xs space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="font-black text-sm text-stone-900">#{o.orderCode}</span>
                    <span className="ml-2 text-stone-500">{o.receiverName} ({o.receiverPhone}) • {o.shippingProvince}</span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full font-bold border ${st.color}`}>{st.label}</span>
                </div>
                <div className="text-stone-600">
                  {o.items.map((i) => `${i.productName} (${i.sku} ×${i.quantity})`).join(" | ")}
                </div>
                <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-stone-100">
                  <div>Tổng: <strong className="text-[#C12B2B] text-sm">{formatVnd(o.grandTotal)}</strong> • {o.paymentMethod} ({o.paymentStatus})</div>
                  <div className="flex flex-wrap gap-2">
                    {o.status === "PENDING_CONFIRM" && (
                      <button onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/confirm`)} className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white font-bold">
                        Xác nhận đơn
                      </button>
                    )}
                    {o.status === "CONFIRMED" && (
                      <button onClick={() => setPackOrder(o)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">
                        Kiểm đóng gói
                      </button>
                    )}
                    {o.status === "PACKING" && (
                      <button onClick={() => setShipOrder(o)} className="px-3 py-1.5 rounded-lg bg-[#C12B2B] text-white font-bold">
                        Gửi giao hàng
                      </button>
                    )}
                    {o.status === "SHIPPING" && (
                      <button onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/deliver`)} className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">
                        Đã giao xong
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "catalog" && (
        <div className="space-y-6">
          <div className="bg-[#1C1917] text-white rounded-2xl p-6 space-y-3">
            <h3 className="font-extrabold text-base flex items-center gap-2 text-amber-300">
              <DownloadCloud className="w-5 h-5" /> Nhập nhanh thẻ từ Pokémon TCG API
            </h3>
            <div className="flex gap-2">
              <input
                value={apiQuery}
                onChange={(e) => setApiQuery(e.target.value)}
                placeholder="Gõ tên Pokémon (VD: Gengar, Rayquaza, Umbreon)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl text-stone-900 text-sm"
              />
              <button onClick={searchTcgApi} disabled={searchingApi} className="px-5 py-2.5 rounded-xl bg-amber-400 text-stone-950 font-bold text-sm">
                {searchingApi ? "Đang tìm..." : "Tìm thẻ"}
              </button>
            </div>
            {apiResults.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {apiResults.slice(0, 8).map((c) => (
                  <div key={c.externalId} className="bg-white text-stone-900 rounded-xl p-3 text-xs flex flex-col">
                    <img src={c.imageUrl} alt={c.name} className="h-36 object-contain mb-2" />
                    <div className="font-bold line-clamp-1">{c.name}</div>
                    <div className="text-stone-500 text-[11px]">{c.setName} #{c.cardNumber}</div>
                    <div className="text-[#C12B2B] font-bold mt-1">{formatVnd(c.suggestedVndPrice)}</div>
                    <button onClick={() => importCard(c)} className="mt-2 py-1.5 rounded-lg bg-[#1C1917] hover:bg-[#C12B2B] text-white font-bold">
                      + Thêm vào kho
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5 overflow-x-auto">
            <h3 className="font-extrabold text-sm mb-3 text-stone-900">Kho hàng hiện có ({products.length})</h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b text-stone-500">
                  <th className="py-2">Sản phẩm</th>
                  <th className="py-2">Loại</th>
                  <th className="py-2">Mã SKU / Giá / Tồn</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-bold text-stone-900">{p.name}</td>
                    <td className="py-2.5 pr-4">{p.productType}</td>
                    <td className="py-2.5">
                      {p.variants.map((v) => (
                        <div key={v.id} className="inline-block mr-2 mb-1 px-2 py-1 rounded bg-[#FAF9F6] border border-[#E5DFD5] text-[11px]">
                          <strong>{v.sku}</strong>: {formatVnd(v.price)} (Còn {v.availableStock})
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "vouchers" && (
        <div className="grid md:grid-cols-3 gap-6">
          <form onSubmit={createVoucher} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-stone-900">Tạo mã giảm giá</h3>
            <input required placeholder="Mã (VD: TCG200K)" value={vForm.code} onChange={(e) => setVForm({ ...vForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <input required placeholder="Tên chương trình" value={vForm.title} onChange={(e) => setVForm({ ...vForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <select value={vForm.voucherType} onChange={(e) => setVForm({ ...vForm, voucherType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]">
              <option value="FIXED_AMOUNT">Giảm trực tiếp (VNĐ)</option>
              <option value="PERCENTAGE">Giảm theo %</option>
              <option value="FREE_SHIPPING">Giảm phí vận chuyển</option>
            </select>
            <input type="number" required placeholder="Mức giảm" value={vForm.discountValue} onChange={(e) => setVForm({ ...vForm, discountValue: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <input type="number" required placeholder="Đơn tối thiểu" value={vForm.minOrderAmount} onChange={(e) => setVForm({ ...vForm, minOrderAmount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <input type="number" required placeholder="Số lượt dùng" value={vForm.usageLimit} onChange={(e) => setVForm({ ...vForm, usageLimit: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]" />
            <button className="w-full py-2.5 rounded-xl bg-[#C12B2B] text-white font-bold">Tạo mã</button>
          </form>

          <div className="md:col-span-2 space-y-2.5">
            {vouchers.map((v) => (
              <div key={v.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-4 flex justify-between items-center text-xs">
                <div>
                  <div className="font-black text-sm text-stone-900">{v.code} — {v.title}</div>
                  <div className="text-stone-500">Đã dùng: {v.usedCount}/{v.usageLimit} • Đơn từ: {formatVnd(v.minOrderAmount)}</div>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-bold ${v.active ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"}`}>
                  {v.active ? "Đang chạy" : "Tạm tắt"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "returns" && (
        <div className="space-y-3">
          {returns.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-8 text-center text-sm text-stone-500">Chưa có yêu cầu đổi trả nào.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-5 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-sm text-stone-900">Đơn #{r.orderCode} ({r.customerEmail}) • {r.reasonCode}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold">{r.status}</span>
                </div>
                <p>{r.description}</p>
                <div>Hoàn: <strong>{formatVnd(r.refundAmount)}</strong> qua <strong>{r.refundMethod}</strong></div>
                {(r.status === "PENDING" || r.status === "APPROVED") && (
                  <div className="flex gap-2 pt-2">
                    {r.status === "PENDING" && (
                      <button onClick={() => processReturn(r.id, "APPROVE")} className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white font-bold">Duyệt</button>
                    )}
                    <button onClick={() => processReturn(r.id, "REFUND")} className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">Hoàn tiền &amp; Nhập lại kho</button>
                    {r.status === "PENDING" && (
                      <button onClick={() => processReturn(r.id, "REJECT")} className="px-3 py-1.5 rounded-lg bg-[#C12B2B] text-white font-bold">Từ chối</button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "support" && (
        <div className="grid md:grid-cols-3 gap-4 bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden h-[480px]">
          <div className="border-r border-[#E7E2D8] overflow-y-auto">
            {rooms.length === 0 ? (
              <div className="p-6 text-xs text-stone-400">Chưa có tin nhắn nào từ khách.</div>
            ) : (
              rooms.map((rm) => (
                <button
                  key={rm.id}
                  onClick={() => setActiveRoomId(rm.id)}
                  className={`w-full text-left p-4 border-b border-stone-100 text-xs hover:bg-[#FAF9F6] ${activeRoomId === rm.id ? "bg-[#FAF9F6] font-bold" : ""}`}
                >
                  <div className="text-stone-900">{rm.customerName}</div>
                  <div className="text-stone-500">{rm.customerEmail}</div>
                  <div className="text-[10px] text-stone-400 mt-1">{formatDateTime(rm.lastMessageAt)}</div>
                </button>
              ))
            )}
          </div>
          <div className="md:col-span-2 flex flex-col">
            <div className="flex-1 p-4 overflow-y-auto space-y-2 bg-[#F7F5F0]">
              {roomMsgs.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.senderRole !== "CUSTOMER" ? "items-end" : "items-start"}`}>
                  <span className="text-[10px] text-stone-400">{m.senderName}</span>
                  <div className={`px-3 py-2 rounded-xl text-xs max-w-[80%] ${m.senderRole !== "CUSTOMER" ? "bg-[#1C1917] text-white" : "bg-white border border-[#E7E2D8]"}`}>
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
            {activeRoomId && (
              <form onSubmit={sendStaffMessage} className="p-3 border-t border-[#E7E2D8] flex gap-2">
                <input value={staffReply} onChange={(e) => setStaffReply(e.target.value)} placeholder="Nhắn trả lời khách..." className="flex-1 px-3 py-2 rounded-xl border border-[#E5DFD5] text-xs" />
                <button className="px-4 py-2 rounded-xl bg-[#C12B2B] text-white"><Send className="w-4 h-4" /></button>
              </form>
            )}
          </div>
        </div>
      )}

      {packOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base text-stone-900">Kiểm tra đóng gói — #{packOrder.orderCode}</h3>
            {[
              ["sleeveProtected", "1. Đã bọc sleeve mềm (bắt buộc)"],
              ["toploaderProtected", "2. Đã cho vào toploader cứng (bắt buộc)"],
              ["cardboardSandwiched", "3. Đã kẹp bìa cứng 2 mặt"],
              ["bubbleWrapped", "4. Đã quấn xốp hơi chống sốc (bắt buộc)"],
              ["tamperSealApplied", "5. Đã dán tem niêm phong"]
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(packForm[key as keyof typeof packForm])}
                  onChange={(e) => setPackForm({ ...packForm, [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
            <input value={packForm.packingProofUrl} onChange={(e) => setPackForm({ ...packForm, packingProofUrl: e.target.value })} placeholder="Link ảnh/video đóng gói" className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]" />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setPackOrder(null)} className="px-4 py-2 rounded-xl border">Hủy</button>
              <button onClick={() => orderAction(`/api/v1/admin/orders/${packOrder.id}/pack`, packForm)} className="px-4 py-2 rounded-xl bg-[#1C1917] text-white font-bold">
                Xác nhận đã gói
              </button>
            </div>
          </div>
        </div>
      )}

      {shipOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-black text-base text-stone-900">Gửi đơn vận chuyển — #{shipOrder.orderCode}</h3>
            <select value={shipForm.shippingCarrier} onChange={(e) => setShipForm({ ...shipForm, shippingCarrier: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]">
              <option value="Giao Hàng Nhanh (GHN)">Giao Hàng Nhanh (GHN)</option>
              <option value="Giao Hàng Tiết Kiệm (GHTK)">Giao Hàng Tiết Kiệm (GHTK)</option>
              <option value="J&T Express">J&amp;T Express</option>
              <option value="Viettel Post">Viettel Post</option>
              <option value="Giao hỏa tốc nội thành">Giao hỏa tốc nội thành</option>
            </select>
            <input value={shipForm.trackingCode} onChange={(e) => setShipForm({ ...shipForm, trackingCode: e.target.value })} placeholder="Mã vận đơn" className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5]" />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShipOrder(null)} className="px-4 py-2 rounded-xl border">Hủy</button>
              <button onClick={() => orderAction(`/api/v1/admin/orders/${shipOrder.id}/ship`, shipForm)} className="px-4 py-2 rounded-xl bg-[#C12B2B] text-white font-bold">
                Xác nhận gửi hàng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
