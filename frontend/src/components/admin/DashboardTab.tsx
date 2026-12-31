"use client";

import React from "react";
import { formatShortDate, formatVnd, ORDER_STATUS_META } from "@/lib/format";

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  cancellationRatePercent: number;
  totalCustomers: number;
  totalProducts: number;
  ordersByStatus: Record<string, number>;
  revenueLast7Days: { date: string; revenue: number; orderCount: number }[];
  topSellingProducts: { id: number; name: string; productType: string; soldCount: number }[];
  lowStockAlerts: { variantId: number; sku: string; productName: string; variantSummary: string; availableStock: number; reservedStock: number }[];
}

export default function DashboardTab({
  stats,
  onJumpToLowStock
}: {
  stats: DashboardStats | null;
  onJumpToLowStock?: (sku?: string) => void;
}) {
  if (!stats) {
    return <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">Đang tải số liệu...</div>;
  }

  const maxRev = Math.max(1, ...stats.revenueLast7Days.map((d) => Number(d.revenue || 0)));
  const statusEntries = Object.entries(stats.ordersByStatus || {});

  return (
    <div className="space-y-6 animate-tab-panel">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-neutral-200 p-5 bg-white">
          <div className="text-xs text-neutral-500">Doanh thu ghi nhận</div>
          <div className="text-2xl font-bold text-black mt-1">{formatVnd(stats.totalRevenue)}</div>
          <div className="text-[11px] text-neutral-500 mt-0.5">Tính trên đơn đã xác nhận / thanh toán</div>
        </div>
        <div className="border border-neutral-200 p-5 bg-white">
          <div className="text-xs text-neutral-500">Tổng số đơn</div>
          <div className="text-2xl font-bold text-black mt-1">{stats.totalOrders}</div>
          <div className="text-[11px] text-neutral-500 mt-0.5">{stats.totalCustomers} khách hàng · {stats.totalProducts} sản phẩm đang bán</div>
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

      {/* Revenue 7 Days + Orders by Status */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border border-neutral-200 p-5 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Doanh thu 7 ngày gần nhất</h3>
            <span className="text-[11px] text-neutral-500">Đơn vị: VNĐ</span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4 border-b border-neutral-200 pb-2">
            {stats.revenueLast7Days.map((d) => {
              const rev = Number(d.revenue || 0);
              const pct = rev > 0 ? Math.max(8, Math.round((rev / maxRev) * 100)) : 2;
              const shortDate = formatShortDate(d.date);
              return (
                <div key={d.date} className="h-full flex flex-col justify-end items-center gap-1.5 group">
                  <div className="text-[10px] text-neutral-500 truncate max-w-full" title={`${shortDate}: ${formatVnd(rev)} (${d.orderCount} đơn)`}>
                    {rev > 0 ? formatVnd(rev) : "0₫"}
                  </div>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      title={`${shortDate}: ${formatVnd(rev)} · ${d.orderCount} đơn`}
                      className={`w-full max-w-[44px] transition-[height,background-color] duration-200 ${
                        rev > 0 ? "bg-black group-hover:bg-neutral-700" : "bg-neutral-200"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-neutral-600 font-medium">{shortDate}</div>
                  <div className="text-[10px] text-neutral-400">{d.orderCount} đơn</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-neutral-200 p-5 bg-white space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Đơn theo trạng thái</h3>
          {statusEntries.length === 0 ? (
            <div className="text-xs text-neutral-500 py-8 text-center">Chưa có đơn hàng nào.</div>
          ) : (
            <div className="divide-y divide-neutral-200 text-xs">
              {statusEntries.map(([stKey, count]) => {
                const meta = ORDER_STATUS_META[stKey] || { label: stKey, color: "bg-neutral-100 text-neutral-700 border-neutral-200" };
                return (
                  <div key={stKey} className="py-2.5 flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 text-[11px] font-medium border ${meta.color}`}>{meta.label}</span>
                    <span className="font-semibold text-black">{count} đơn</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock + Top Selling */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="border border-neutral-200 p-5 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Cảnh báo tồn kho thấp (≤ 3)</h3>
            {onJumpToLowStock && stats.lowStockAlerts.length > 0 && (
              <button
                type="button"
                onClick={() => onJumpToLowStock()}
                className="text-xs text-neutral-600 hover:text-black underline cursor-pointer"
              >
                Xem tất cả sắp hết hàng
              </button>
            )}
          </div>
          {stats.lowStockAlerts.length === 0 ? (
            <div className="text-xs text-neutral-500">Không có SKU sắp hết hàng.</div>
          ) : (
            <div className="divide-y divide-neutral-200 text-xs">
              {stats.lowStockAlerts.map((item) => (
                <button
                  key={item.variantId}
                  type="button"
                  onClick={() => onJumpToLowStock?.(item.sku)}
                  className="w-full text-left py-2.5 px-1 -mx-1 hover:bg-[#FAFAFA] flex justify-between items-center gap-3 cursor-pointer"
                >
                  <div>
                    <div className="font-medium text-black">{item.productName}</div>
                    <div className="text-neutral-500">{item.sku} · {item.variantSummary}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-semibold text-black">Còn {item.availableStock}</span>
                    {item.reservedStock > 0 && <div className="text-[10px] text-neutral-500">Đang giữ: {item.reservedStock}</div>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border border-neutral-200 p-5 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Sản phẩm bán chạy</h3>
            <span className="text-[11px] text-neutral-500">Lũy kế toàn kỳ</span>
          </div>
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
  );
}
