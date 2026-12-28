"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Clock, Loader2, ShoppingBag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { FlashSale } from "@/lib/types";
import { FLASH_SALE_STATUS_LABEL, formatCountdown, formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function FlashSalePage() {
  const { addToCart } = useApp();
  const [sales, setSales] = useState<FlashSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedId, setAddedId] = useState<number | null>(null);

  useEffect(() => {
    document.title = "Sản phẩm khuyến mãi | PokéVault Store";
    apiFetch<FlashSale[]>("/api/v1/flash-sales")
      .then((res) => setSales(res.data || []))
      .catch(() => setSales([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (sales.length === 0) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [sales.length]);

  const handleAdd = async (itemId: number, variantId: number) => {
    if (addingId === itemId) return;
    setAddingId(itemId);
    try {
      const ok = await addToCart(variantId, 1);
      if (ok) {
        setAddedId(itemId);
        setTimeout(() => setAddedId((cur) => (cur === itemId ? null : cur)), 1400);
      }
    } finally {
      setAddingId(null);
    }
  };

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
          Giá ưu đãi áp dụng trực tiếp trên trang chi tiết và trong giỏ hàng theo số suất giới hạn mỗi tài khoản.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-square bg-neutral-100 animate-pulse" />
              <div className="h-3 w-1/2 bg-neutral-100 animate-pulse" />
              <div className="h-4 w-5/6 bg-neutral-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : sales.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-12 text-center space-y-4">
          <p className="text-sm text-neutral-600">Hiện chưa có đợt Flash Sale nào đang diễn ra.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/products" className="px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
              Xem tất cả sản phẩm
            </Link>
            <Link href="/vouchers" className="px-5 py-2.5 border border-neutral-300 text-black text-xs font-medium uppercase hover:border-black">
              Xem mã giảm giá
            </Link>
          </div>
        </div>
      ) : (
        sales.map((fs) => {
          const endedNow = fs.status === "ENDED" || new Date(fs.endTime).getTime() <= nowMs;
          const upcomingNow = !endedNow && (fs.status === "UPCOMING" || new Date(fs.startTime).getTime() > nowMs);
          const activeNow = !endedNow && !upcomingNow && fs.status === "ACTIVE";
          const displayStatus = endedNow ? "ENDED" : upcomingNow ? "UPCOMING" : fs.status;

          return (
            <div key={fs.id} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-black">{fs.name}</h2>
                    <span className={`px-2 py-0.5 text-[10px] font-medium border ${activeNow ? "bg-black text-white border-black" : "bg-[#FAFAFA] text-neutral-600 border-neutral-300"}`}>
                      {FLASH_SALE_STATUS_LABEL[displayStatus] || displayStatus}
                    </span>
                  </div>
                  {fs.description && <p className="text-xs text-neutral-500 mt-0.5">{fs.description}</p>}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-neutral-800 border border-neutral-300 px-3 py-1.5 bg-[#FAFAFA] font-medium">
                  <Clock className="w-3.5 h-3.5 text-black" />
                  {activeNow ? (
                    <span>Kết thúc sau: <strong className="text-black tabular-nums">{formatCountdown(fs.endTime, nowMs)}</strong></span>
                  ) : upcomingNow ? (
                    <span>Mở bán sau: <strong className="text-black tabular-nums">{formatCountdown(fs.startTime, nowMs)}</strong> ({formatDateTime(fs.startTime)})</span>
                  ) : (
                    <span>Đã kết thúc lúc {formatDateTime(fs.endTime)}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {fs.items.map((item) => {
                  const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                  const soldOut = item.remainingQuota <= 0 || item.availableStock <= 0;
                  const isAdding = addingId === item.id;
                  const isAdded = addedId === item.id;
                  const disabled = soldOut || !activeNow || isAdding;

                  const btnLabel = endedNow
                    ? "Đã kết thúc"
                    : upcomingNow
                    ? "Sắp mở bán"
                    : soldOut
                    ? "Hết suất"
                    : isAdded
                    ? "Đã thêm"
                    : "Thêm vào giỏ";

                  return (
                    <div key={item.id} className="bg-white flex flex-col">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="relative aspect-square bg-[#FAFAFA] border border-neutral-200/80 hover:border-neutral-400 transition-colors flex items-center justify-center p-4 sm:p-5 overflow-hidden group"
                      >
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-black text-white text-[10px] sm:text-[11px] font-medium">
                          -{item.discountPercent}%
                        </span>
                        <img src={item.productImage || ""} alt={item.productName} className="max-h-full max-w-full object-contain product-card-img" />
                      </Link>

                      <div className="pt-3 flex-1 flex flex-col">
                        <div className="text-[11px] text-neutral-500 truncate">{item.variantSummary}</div>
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
                          type="button"
                          disabled={disabled}
                          onClick={() => handleAdd(item.id, item.variantId)}
                          className="mt-3 w-full py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 disabled:bg-neutral-300 cursor-pointer disabled:cursor-not-allowed transition-colors duration-150"
                        >
                          {isAdding ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAdded ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <ShoppingBag className="w-3.5 h-3.5" />
                          )}
                          <span>{btnLabel}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
