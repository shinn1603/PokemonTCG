"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Scale, Check, Loader2 } from "lucide-react";
import { ProductSummary } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart, toggleCompare, compareIds } = useApp();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const flashVariant = product.variants.find((v) => v.availableStock > 0 && v.flashSalePrice != null);
  const defaultVariant = flashVariant || product.variants.find((v) => v.availableStock > 0) || product.variants[0];
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.totalAvailableStock <= 0;

  const isFlashSale = defaultVariant?.flashSalePrice != null && defaultVariant.flashSalePrice < defaultVariant.price;
  const effectiveMinPrice = isFlashSale
    ? Math.min(product.minPrice, defaultVariant!.flashSalePrice!)
    : product.minPrice;
  const hasLowerRegularVariant = isFlashSale && product.minPrice < defaultVariant!.flashSalePrice!;
  const displayPrice = effectiveMinPrice;
  const hasPriceRange = (hasLowerRegularVariant || (!isFlashSale && product.maxPrice > product.minPrice)) && product.variants.length > 1;

  const comparePrice = isFlashSale
    ? defaultVariant?.price
    : defaultVariant?.originalPrice != null && defaultVariant.originalPrice > defaultVariant.price
    ? defaultVariant.originalPrice
    : null;

  const effectiveDefaultPrice = isFlashSale ? defaultVariant!.flashSalePrice! : defaultVariant?.price || 0;
  const discountPct =
    comparePrice && comparePrice > effectiveDefaultPrice
      ? Math.round(((comparePrice - effectiveDefaultPrice) / comparePrice) * 100)
      : 0;

  const handleQuickAdd = async () => {
    if (!defaultVariant || outOfStock || adding) return;
    setAdding(true);
    try {
      const ok = await addToCart(defaultVariant.id, 1);
      if (ok) {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1200);
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group bg-white/80 hover:bg-white p-2 -m-2 transition-colors duration-200 flex flex-col">
      {/* Square clean thumbnail */}
      <div className="relative aspect-square bg-[#FAFAFA] border border-neutral-200/80 group-hover:border-neutral-400 transition-colors duration-200 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="w-full h-full flex items-center justify-center p-4 sm:p-5 cursor-pointer">
          {product.baseImageUrl ? (
            <img
              src={product.baseImageUrl}
              alt={product.name}
              loading="lazy"
              className="max-h-full max-w-full object-contain product-card-img"
            />
          ) : (
            <span className="text-xs text-neutral-400">Chưa có ảnh</span>
          )}
        </Link>

        {/* Minimal Top Tags */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none">
          {outOfStock ? (
            <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-neutral-900 text-white">Hết hàng</span>
          ) : isFlashSale ? (
            <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-black text-white">Flash Sale -{discountPct}%</span>
          ) : product.preorder ? (
            <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-black text-white">Sắp về</span>
          ) : discountPct > 0 ? (
            <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-black text-white">-{discountPct}%</span>
          ) : null}
        </div>

        {/* Desktop Slide-up Hover Quick Actions (hidden on mobile so card artwork stays unobstructed) */}
        <div className="hidden md:flex absolute bottom-2.5 left-2.5 right-2.5 gap-1.5 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0 transition-[opacity,transform] duration-200">
          <button
            type="button"
            disabled={outOfStock || !defaultVariant || adding}
            onClick={handleQuickAdd}
            className="flex-1 bg-black hover:bg-neutral-800 active:scale-[0.98] text-white text-xs font-medium py-2 px-3 flex items-center justify-center gap-1.5 disabled:bg-neutral-300 cursor-pointer transition-[background-color,transform] duration-150"
          >
            {adding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : justAdded ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <ShoppingBag className="w-3.5 h-3.5" />
            )}
            <span>{outOfStock ? "Hết hàng" : justAdded ? "Đã thêm" : "Thêm vào giỏ"}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            title="So sánh"
            aria-label="So sánh sản phẩm"
            className={`px-2.5 border cursor-pointer active:scale-95 transition-[background-color,border-color,color,transform] duration-150 ${
              isCompared
                ? "bg-black text-white border-black"
                : "bg-white/95 text-black border-neutral-300 hover:border-black"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Minimal Product Info */}
      <div className="pt-3 flex-1 flex flex-col">
        <div className="text-[11px] text-neutral-500 truncate">
          {product.set?.name || "Phụ kiện"}
          {defaultVariant?.gradingCompany ? ` · ${defaultVariant.gradingCompany} ${defaultVariant.gradeScore}` : ""}
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="text-[13px] font-medium text-[#111111] mt-1 line-clamp-2 hover:text-[#5C5C5C] transition-colors duration-150 leading-snug cursor-pointer"
        >
          {product.name}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[14px] font-bold text-black">
            {hasPriceRange ? `Từ ${formatVnd(displayPrice)}` : formatVnd(displayPrice)}
          </span>
          {!hasPriceRange && comparePrice && comparePrice > displayPrice && (
            <span className="text-xs text-neutral-400 line-through">{formatVnd(comparePrice)}</span>
          )}
        </div>

        {/* Clean Mobile Action Row below product info (zero artwork overlap) */}
        <div className="flex md:hidden gap-1.5 mt-2.5 pt-1">
          <button
            type="button"
            disabled={outOfStock || !defaultVariant || adding}
            onClick={handleQuickAdd}
            className="flex-1 bg-black hover:bg-neutral-800 text-white text-[11px] font-medium py-1.5 px-2 flex items-center justify-center gap-1 disabled:bg-neutral-300 cursor-pointer"
          >
            {adding ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : justAdded ? (
              <Check className="w-3 h-3" />
            ) : (
              <ShoppingBag className="w-3 h-3" />
            )}
            <span>{outOfStock ? "Hết hàng" : justAdded ? "Đã thêm" : "Thêm giỏ"}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            title="So sánh"
            aria-label="So sánh sản phẩm"
            className={`px-2 border cursor-pointer ${
              isCompared
                ? "bg-black text-white border-black"
                : "bg-white text-black border-neutral-300"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
