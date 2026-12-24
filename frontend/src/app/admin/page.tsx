"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { OrderRecord, ProductDetail, Voucher } from "@/lib/types";
import { formatDateTime, formatVnd, ORDER_STATUS_META } from "@/lib/format";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";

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
    note: "Đóng gói đủ sleeve, toploader, bìa cứng và chống sốc"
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
      toast(`Đã nhập sản phẩm ${c.name}.`);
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
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-semibold text-black">Quản trị hệ thống</h1>
        <p className="text-sm text-neutral-500">Vui lòng đăng nhập bằng tài khoản quản trị, kho hoặc CSKH.</p>
        <Link href="/login" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
          Đăng nhập
        </Link>
      </div>
    );
  }

  const adminTabs: TabOption<"dashboard" | "orders" | "catalog" | "vouchers" | "returns" | "support">[] = [
    ...(user.role === "ADMIN" ? [{ id: "dashboard" as const, label: "Tổng quan" }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE") ? [{ id: "orders" as const, label: `Đơn hàng (${orders.length})` }] : []),
    ...(user.role === "ADMIN" ? [{ id: "catalog" as const, label: "Kho hàng & API" }] : []),
    ...(user.role === "ADMIN" ? [{ id: "vouchers" as const, label: "Mã giảm giá" }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_CSKH") ? [{ id: "returns" as const, label: `Đổi trả (${returns.length})` }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_CSKH") ? [{ id: "support" as const, label: `Tin nhắn (${rooms.length})` }] : [])
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-7">
      <div className="space-y-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">{user.role}</div>
          <h1 className="text-2xl font-semibold text-black mt-0.5">Quản trị cửa hàng</h1>
        </div>
        <SlidingTabs
          tabs={adminTabs}
          activeId={tab}
          onChange={setTab}
          variant="underline"
        />
      </div>

      {/* Dashboard */}
      {tab === "dashboard" && stats && (
        <div key="dashboard" className="space-y-6 animate-tab-panel">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-neutral-200 p-5 bg-white">
              <div className="text-xs text-neutral-500">Tổng doanh thu</div>
              <div className="text-2xl font-bold text-black mt-1">{formatVnd(stats.totalRevenue)}</div>
            </div>
            <div className="border border-neutral-200 p-5 bg-white">
              <div className="text-xs text-neutral-500">Tổng số đơn</div>
              <div className="text-2xl font-bold text-black mt-1">{stats.totalOrders}</div>
            </div>
            <div className="border border-neutral-200 p-5 bg-white">
              <div className="text-xs text-neutral-500">Giá trị đơn trung bình</div>
              <div className="text-2xl font-bold text-black mt-1">{formatVnd(stats.averageOrderValue)}</div>
            </div>
            <div className="border border-neutral-200 p-5 bg-white">
              <div className="text-xs text-neutral-500">Tỷ lệ hủy / hoàn</div>
              <div className="text-2xl font-bold text-black mt-1">{stats.cancellationRatePercent}%</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="border border-neutral-200 p-5 bg-white">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-black mb-4">Cảnh báo tồn kho thấp (≤ 3)</h3>
              <div className="divide-y divide-neutral-200 text-xs">
                {stats.lowStockAlerts.map((item) => (
                  <div key={item.variantId} className="py-2.5 flex justify-between items-center gap-3">
                    <div>
                      <div className="font-medium text-black">{item.productName}</div>
                      <div className="text-neutral-500">{item.sku} · {item.variantSummary}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-semibold text-black">Còn {item.availableStock}</span>
                      {item.reservedStock > 0 && <div className="text-[10px] text-neutral-500">Đang giữ: {item.reservedStock}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-neutral-200 p-5 bg-white">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-black mb-4">Sản phẩm bán chạy</h3>
              <div className="divide-y divide-neutral-200 text-xs">
                {stats.topSellingProducts.map((p) => (
                  <div key={p.id} className="py-2.5 flex justify-between gap-3">
                    <span className="font-medium text-black">{p.name}</span>
                    <span className="text-neutral-600 shrink-0">Đã bán {p.soldCount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orders */}
      {tab === "orders" && (
        <div key="orders" className="space-y-3 animate-tab-panel">
          {orders.map((o) => {
            const st = ORDER_STATUS_META[o.status] || { label: o.status, color: "bg-neutral-100 text-neutral-700 border-neutral-200" };
            return (
              <div key={o.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="font-semibold text-sm text-black">#{o.orderCode}</span>
                    <span className="ml-2 text-neutral-500">{o.receiverName} ({o.receiverPhone}) · {o.shippingProvince}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 text-[11px] font-medium border ${st.color}`}>{st.label}</span>
                </div>
                <div className="text-neutral-600">
                  {o.items.map((i) => `${i.productName} (${i.sku} ×${i.quantity})`).join(" | ")}
                </div>
                <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-neutral-200">
                  <div>Tổng: <strong className="text-black text-sm">{formatVnd(o.grandTotal)}</strong> · {o.paymentMethod} ({o.paymentStatus})</div>
                  <div className="flex flex-wrap gap-2">
                    {o.status === "PENDING_CONFIRM" && (
                      <button onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/confirm`)} className="px-3 py-1.5 bg-black text-white font-medium">
                        Xác nhận đơn
                      </button>
                    )}
                    {o.status === "CONFIRMED" && (
                      <button onClick={() => setPackOrder(o)} className="px-3 py-1.5 border border-black bg-white hover:bg-neutral-100 text-black font-medium">
                        Kiểm đóng gói
                      </button>
                    )}
                    {o.status === "PACKING" && (
                      <button onClick={() => setShipOrder(o)} className="px-3 py-1.5 bg-black text-white font-medium">
                        Bàn giao vận chuyển
                      </button>
                    )}
                    {o.status === "SHIPPING" && (
                      <button onClick={() => orderAction(`/api/v1/admin/orders/${o.id}/deliver`)} className="px-3 py-1.5 bg-black text-white font-medium">
                        Đánh dấu đã giao
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Catalog & TCG API */}
      {tab === "catalog" && (
        <div key="catalog" className="space-y-6 animate-tab-panel">
          <div className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black">
              Nhập thẻ từ Pokémon TCG API
            </h3>
            <div className="flex gap-2">
              <input
                value={apiQuery}
                onChange={(e) => setApiQuery(e.target.value)}
                placeholder="Nhập tên Pokémon (VD: Gengar, Rayquaza, Umbreon)..."
                className="flex-1 px-3 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
              />
              <button onClick={searchTcgApi} disabled={searchingApi} className="px-5 py-2 bg-black text-white text-xs font-medium uppercase">
                {searchingApi ? "Đang tìm..." : "Tìm kiếm"}
              </button>
            </div>
            {apiResults.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                {apiResults.slice(0, 8).map((c) => (
                  <div key={c.externalId} className="bg-white border border-neutral-200 p-3 text-xs flex flex-col">
                    <img src={c.imageUrl} alt={c.name} className="h-36 object-contain mb-2" />
                    <div className="font-medium text-black line-clamp-1">{c.name}</div>
                    <div className="text-neutral-500 text-[11px]">{c.setName} #{c.cardNumber}</div>
                    <div className="text-black font-bold mt-1">{formatVnd(c.suggestedVndPrice)}</div>
                    <button onClick={() => importCard(c)} className="mt-2 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium">
                      Thêm vào kho
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-neutral-200 p-5 overflow-x-auto bg-white">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black mb-4">Danh sách sản phẩm ({products.length})</h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Sản phẩm</th>
                  <th className="py-2 pr-4 font-medium">Danh mục</th>
                  <th className="py-2 font-medium">SKU / Giá / Tồn kho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium text-black">{p.name}</td>
                    <td className="py-3 pr-4 text-neutral-600">{p.productType}</td>
                    <td className="py-3">
                      {p.variants.map((v) => (
                        <div key={v.id} className="inline-block mr-2 mb-1 px-2 py-1 bg-[#FAFAFA] border border-neutral-200 text-[11px]">
                          <strong className="text-black">{v.sku}</strong>: {formatVnd(v.price)} (Còn {v.availableStock})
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

      {/* Vouchers */}
      {tab === "vouchers" && (
        <div key="vouchers" className="grid md:grid-cols-3 gap-6 items-start animate-tab-panel">
          <form onSubmit={createVoucher} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">Tạo mã giảm giá</h3>
            <input required placeholder="Mã (VD: TCG200K)" value={vForm.code} onChange={(e) => setVForm({ ...vForm, code: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input required placeholder="Tên chương trình" value={vForm.title} onChange={(e) => setVForm({ ...vForm, title: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <select value={vForm.voucherType} onChange={(e) => setVForm({ ...vForm, voucherType: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="FIXED_AMOUNT">Giảm trực tiếp (VNĐ)</option>
              <option value="PERCENTAGE">Giảm theo %</option>
              <option value="FREE_SHIPPING">Giảm phí vận chuyển</option>
            </select>
            <input type="number" required placeholder="Mức giảm" value={vForm.discountValue} onChange={(e) => setVForm({ ...vForm, discountValue: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input type="number" required placeholder="Đơn tối thiểu" value={vForm.minOrderAmount} onChange={(e) => setVForm({ ...vForm, minOrderAmount: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input type="number" required placeholder="Giới hạn lượt dùng" value={vForm.usageLimit} onChange={(e) => setVForm({ ...vForm, usageLimit: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <button className="w-full py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase">Tạo mã</button>
          </form>

          <div className="md:col-span-2 divide-y divide-neutral-200 border border-neutral-200 bg-white">
            {vouchers.map((v) => (
              <div key={v.id} className="p-4 flex justify-between items-center text-xs">
                <div>
                  <div className="font-semibold text-sm text-black">{v.code} — {v.title}</div>
                  <div className="text-neutral-500 mt-0.5">Đã dùng: {v.usedCount}/{v.usageLimit} · Đơn tối thiểu: {formatVnd(v.minOrderAmount)}</div>
                </div>
                <span className={`px-2.5 py-0.5 border text-[11px] font-medium ${v.active ? "border-black text-black bg-white" : "border-neutral-200 text-neutral-400 bg-neutral-50"}`}>
                  {v.active ? "Đang hoạt động" : "Tạm ngưng"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Returns */}
      {tab === "returns" && (
        <div key="returns" className="space-y-3 animate-tab-panel">
          {returns.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center text-sm text-neutral-500">Chưa có yêu cầu đổi trả.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold text-sm text-black">Đơn #{r.orderCode} ({r.customerEmail}) · {r.reasonCode}</span>
                  <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black">{r.status}</span>
                </div>
                <p className="text-neutral-600">{r.description}</p>
                <div>Hoàn: <strong className="text-black">{formatVnd(r.refundAmount)}</strong> ({r.refundMethod})</div>
                {(r.status === "PENDING" || r.status === "APPROVED") && (
                  <div className="flex gap-2 pt-2">
                    {r.status === "PENDING" && (
                      <button onClick={() => processReturn(r.id, "APPROVE")} className="px-3 py-1.5 border border-black text-black font-medium">Duyệt</button>
                    )}
                    <button onClick={() => processReturn(r.id, "REFUND")} className="px-3 py-1.5 bg-black text-white font-medium">Hoàn tiền &amp; Nhập kho</button>
                    {r.status === "PENDING" && (
                      <button onClick={() => processReturn(r.id, "REJECT")} className="px-3 py-1.5 border border-red-300 text-red-700 font-medium">Từ chối</button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Support Chat */}
      {tab === "support" && (
        <div key="support" className="grid md:grid-cols-3 bg-white border border-neutral-200 h-[480px] animate-tab-panel">
          <div className="border-r border-neutral-200 overflow-y-auto">
            {rooms.length === 0 ? (
              <div className="p-6 text-xs text-neutral-400">Chưa có hội thoại nào.</div>
            ) : (
              rooms.map((rm) => (
                <button
                  key={rm.id}
                  onClick={() => setActiveRoomId(rm.id)}
                  className={`w-full text-left p-4 border-b border-neutral-200 text-xs hover:bg-[#FAFAFA] ${activeRoomId === rm.id ? "bg-[#FAFAFA] font-semibold" : ""}`}
                >
                  <div className="text-black">{rm.customerName}</div>
                  <div className="text-neutral-500">{rm.customerEmail}</div>
                  <div className="text-[10px] text-neutral-400 mt-1">{formatDateTime(rm.lastMessageAt)}</div>
                </button>
              ))
            )}
          </div>
          <div className="md:col-span-2 flex flex-col">
            <div className="flex-1 p-4 overflow-y-auto space-y-2 bg-[#FAFAFA]">
              {roomMsgs.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.senderRole !== "CUSTOMER" ? "items-end" : "items-start"}`}>
                  <span className="text-[10px] text-neutral-400 mb-0.5">{m.senderName}</span>
                  <div className={`px-3 py-2 text-xs max-w-[80%] ${m.senderRole !== "CUSTOMER" ? "bg-black text-white" : "bg-white border border-neutral-200 text-black"}`}>
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
            {activeRoomId && (
              <form onSubmit={sendStaffMessage} className="p-3 border-t border-neutral-200 flex gap-2 bg-white">
                <input value={staffReply} onChange={(e) => setStaffReply(e.target.value)} placeholder="Nhập nội dung phản hồi..." className="flex-1 px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none text-xs" />
                <button className="px-4 py-2 bg-black text-white"><Send className="w-4 h-4" /></button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Packing Modal */}
      {packOrder && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-semibold text-base text-black">Kiểm tra đóng gói — #{packOrder.orderCode}</h3>
            {[
              ["sleeveProtected", "1. Bọc sleeve mềm (bắt buộc)"],
              ["toploaderProtected", "2. Đặt trong toploader cứng (bắt buộc)"],
              ["cardboardSandwiched", "3. Kẹp bìa cứng 2 mặt"],
              ["bubbleWrapped", "4. Quấn màng xốp chống sốc (bắt buộc)"],
              ["tamperSealApplied", "5. Dán tem niêm phong"]
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-neutral-800">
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
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setPackOrder(null)} className="px-4 py-2 border border-neutral-300">Hủy</button>
              <button onClick={() => orderAction(`/api/v1/admin/orders/${packOrder.id}/pack`, packForm)} className="px-4 py-2 bg-black text-white font-medium">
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
            <h3 className="font-semibold text-base text-black">Bàn giao vận chuyển — #{shipOrder.orderCode}</h3>
            <select value={shipForm.shippingCarrier} onChange={(e) => setShipForm({ ...shipForm, shippingCarrier: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="Giao Hàng Nhanh (GHN)">Giao Hàng Nhanh (GHN)</option>
              <option value="Giao Hàng Tiết Kiệm (GHTK)">Giao Hàng Tiết Kiệm (GHTK)</option>
              <option value="J&T Express">J&amp;T Express</option>
              <option value="Viettel Post">Viettel Post</option>
              <option value="Giao hỏa tốc nội thành">Giao hỏa tốc nội thành</option>
            </select>
            <input value={shipForm.trackingCode} onChange={(e) => setShipForm({ ...shipForm, trackingCode: e.target.value })} placeholder="Mã vận đơn" className="w-full px-3 py-2 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShipOrder(null)} className="px-4 py-2 border border-neutral-300">Hủy</button>
              <button onClick={() => orderAction(`/api/v1/admin/orders/${shipOrder.id}/ship`, shipForm)} className="px-4 py-2 bg-black text-white font-medium">
                Xác nhận gửi hàng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
