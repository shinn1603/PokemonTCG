"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, ShoppingBag } from "lucide-react";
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
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Sản phẩm khuyến mãi</span>
      </div>

      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl font-semibold text-black">Sản phẩm khuyến mãi</h1>
        <p className="text-xs text-neutral-500 mt-1">
          Giá ưu đãi áp dụng trực tiếp trong giỏ hàng theo số lượng giới hạn mỗi tài khoản.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-xs text-neutral-500">Đang tải...</div>
      ) : sales.length === 0 ? (
        <div className="border border-neutral-200 p-12 text-center text-sm text-neutral-500">
          Hiện chưa có chương trình khuyến mãi nào.
        </div>
      ) : (
        sales.map((fs) => (
          <div key={fs.id} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-black">{fs.name}</h2>
                {fs.description && <p className="text-xs text-neutral-500 mt-0.5">{fs.description}</p>}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-neutral-700 border border-neutral-300 px-3 py-1.5 bg-[#FAFAFA]">
                <Clock className="w-3.5 h-3.5 text-black" />
                {fs.status === "ACTIVE" ? `Kết thúc: ${formatDateTime(fs.endTime)}` : `Bắt đầu: ${formatDateTime(fs.startTime)}`}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {fs.items.map((item) => {
                const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                const soldOut = item.remainingQuota <= 0 || item.availableStock <= 0;
                return (
                  <div key={item.id} className="bg-white flex flex-col">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="relative aspect-square bg-[#FAFAFA] border border-neutral-100 flex items-center justify-center p-5 overflow-hidden group"
                    >
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black text-white text-[11px] font-medium">
                        -{item.discountPercent}%
                      </span>
                      <img src={item.productImage || ""} alt={item.productName} className="max-h-full max-w-full object-contain product-card-img" />
                    </Link>

                    <div className="pt-3 flex-1 flex flex-col">
                      <div className="text-[11px] text-neutral-500">{item.variantSummary}</div>
                      <Link href={`/products/${item.productSlug}`} className="text-[13px] font-medium text-black hover:text-[#5C5C5C] line-clamp-2 mt-1">
                        {item.productName}
                      </Link>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-sm font-bold text-black">{formatVnd(item.salePrice)}</span>
                        <span className="text-xs text-neutral-400 line-through">{formatVnd(item.originalPrice)}</span>
                      </div>

                      <div className="mt-3">
                        <div className="h-1 bg-neutral-200 overflow-hidden">
                          <div className="h-full bg-black" style={{ width: `${Math.max(8, pct)}%` }} />
                        </div>
                        <div className="flex justify-between text-[11px] text-neutral-500 mt-1">
                          <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                          <span>Tối đa {item.maxPerUser}/khách</span>
                        </div>
                      </div>

                      <button
                        disabled={soldOut || fs.status !== "ACTIVE"}
                        onClick={() => addToCart(item.variantId, 1)}
                        className="mt-3 w-full py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 disabled:bg-neutral-300"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {soldOut ? "Hết suất" : fs.status !== "ACTIVE" ? "Sắp mở bán" : "Thêm vào giỏ"}
                      </button>
                    </div>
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
