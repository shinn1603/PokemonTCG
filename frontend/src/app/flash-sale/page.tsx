"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Clock, ShoppingCart } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { FlashSale } from "@/lib/types";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function FlashSalePage() {
  const { addToCart } = useApp();
  const [sales, setSales] = useState<FlashSale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<FlashSale[]>("/api/v1/flash-sales")
      .then((res) => setSales(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-gradient-to-r from-rose-600 to-orange-500 text-white p-8">
        <div className="flex items-center gap-2 text-amber-200 text-xs font-bold uppercase">
          <Flame className="w-4 h-4" /> Ưu đãi giới hạn theo khung giờ & suất mua
        </div>
        <h1 className="text-3xl font-black mt-1">Flash Sale Thẻ Pokémon TCG</h1>
        <p className="text-sm text-white/90 mt-2 max-w-2xl">
          Mỗi tài khoản có giới hạn suất mua (Max per User) để đảm bảo công bằng chống gom hàng. Giá ưu đãi tự động áp dụng ngay tại giỏ hàng!
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Đang tải chương trình Flash Sale...</div>
      ) : sales.length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-slate-500">Hiện chưa có đợt Flash Sale nào.</div>
      ) : (
        sales.map((fs) => (
          <div key={fs.id} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{fs.name}</h2>
                <p className="text-xs text-slate-500">{fs.description}</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
                <Clock className="w-4 h-4" />
                {fs.status === "ACTIVE" ? `Kết thúc: ${formatDateTime(fs.endTime)}` : `Bắt đầu: ${formatDateTime(fs.startTime)}`}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {fs.items.map((item) => {
                const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                const soldOut = item.remainingQuota <= 0 || item.availableStock <= 0;
                return (
                  <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col">
                    <Link href={`/products/${item.productSlug}`} className="relative h-48 flex items-center justify-center bg-slate-50 rounded-xl p-3 mb-3">
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-bold">
                        -{item.discountPercent}%
                      </span>
                      <img src={item.productImage || ""} alt={item.productName} className="max-h-40 object-contain" />
                    </Link>
                    <Link href={`/products/${item.productSlug}`} className="font-bold text-sm hover:text-blue-600 line-clamp-2">
                      {item.productName}
                    </Link>
                    <div className="text-xs text-slate-500 mt-0.5">{item.variantSummary}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-lg font-black text-rose-600">{formatVnd(item.salePrice)}</span>
                      <span className="text-xs text-slate-400 line-through">{formatVnd(item.originalPrice)}</span>
                    </div>
                    <div className="mt-3">
                      <div className="h-2.5 rounded-full bg-rose-100 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-rose-500 to-orange-500" style={{ width: `${Math.max(8, pct)}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                        <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                        <span>Giới hạn {item.maxPerUser}/user</span>
                      </div>
                    </div>
                    <button
                      disabled={soldOut || fs.status !== "ACTIVE"}
                      onClick={() => addToCart(item.variantId, 1)}
                      className="mt-4 w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {soldOut ? "Đã hết suất" : fs.status !== "ACTIVE" ? "Sắp mở bán" : "Mua giá Flash Sale"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
