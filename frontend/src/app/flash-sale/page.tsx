"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Clock, ShoppingBag } from "lucide-react";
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
      <div className="rounded-3xl bg-gradient-to-br from-[#2B1215] via-[#3D1519] to-[#1F1716] text-white p-8 border border-[#5A2328]">
        <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase">
          <Flame className="w-4 h-4" /> Số lượng có hạn
        </div>
        <h1 className="text-3xl font-black mt-1">Deal giờ vàng Pokémon</h1>
        <p className="text-sm text-stone-300 mt-2 max-w-2xl">
          Giá giảm trực tiếp khi thêm vào giỏ. Mỗi tài khoản được mua giới hạn số suất để anh em ai cũng có phần.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-stone-500">Đang tải...</div>
      ) : sales.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-12 text-center text-stone-500">Hiện chưa có deal nào đang mở.</div>
      ) : (
        sales.map((fs) => (
          <div key={fs.id} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-stone-900">{fs.name}</h2>
                <p className="text-xs text-stone-500">{fs.description}</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl bg-red-50 text-[#C12B2B] border border-red-200">
                <Clock className="w-4 h-4" />
                {fs.status === "ACTIVE" ? `Hết hạn: ${formatDateTime(fs.endTime)}` : `Mở lúc: ${formatDateTime(fs.startTime)}`}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {fs.items.map((item) => {
                const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                const soldOut = item.remainingQuota <= 0 || item.availableStock <= 0;
                return (
                  <div key={item.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-4 flex flex-col">
                    <Link href={`/products/${item.productSlug}`} className="relative h-48 flex items-center justify-center bg-[#F4F1EA] rounded-xl p-3 mb-3">
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#C12B2B] text-white text-xs font-bold">
                        -{item.discountPercent}%
                      </span>
                      <img src={item.productImage || ""} alt={item.productName} className="max-h-40 object-contain" />
                    </Link>
                    <Link href={`/products/${item.productSlug}`} className="font-bold text-sm hover:text-[#C12B2B] line-clamp-2">
                      {item.productName}
                    </Link>
                    <div className="text-xs text-stone-500 mt-0.5">{item.variantSummary}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-lg font-black text-[#C12B2B]">{formatVnd(item.salePrice)}</span>
                      <span className="text-xs text-stone-400 line-through">{formatVnd(item.originalPrice)}</span>
                    </div>
                    <div className="mt-3">
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div className="h-full bg-[#C12B2B]" style={{ width: `${Math.max(8, pct)}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-stone-500 mt-1">
                        <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                        <span>Tối đa {item.maxPerUser}/người</span>
                      </div>
                    </div>
                    <button
                      disabled={soldOut || fs.status !== "ACTIVE"}
                      onClick={() => addToCart(item.variantId, 1)}
                      className="mt-4 w-full py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#C12B2B] text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:bg-stone-200 disabled:text-stone-400 transition"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {soldOut ? "Hết suất ưu đãi" : fs.status !== "ACTIVE" ? "Sắp mở bán" : "Mua ngay"}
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
