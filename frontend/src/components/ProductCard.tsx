"use client";

import Link from "next/link";
import { ShoppingBag, Scale } from "lucide-react";
import { ProductSummary } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart, toggleCompare, compareIds } = useApp();
  const defaultVariant = product.variants.find((v) => v.availableStock > 0) || product.variants[0];
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.totalAvailableStock <= 0;
  const hasDiscount =
    defaultVariant?.originalPrice != null && defaultVariant.originalPrice > defaultVariant.price;
  const discountPct = hasDiscount && defaultVariant?.originalPrice
    ? Math.round(((defaultVariant.originalPrice - defaultVariant.price) / defaultVariant.originalPrice) * 100)
    : 0;

  return (
    <div className="group bg-white flex flex-col">
      {/* Square clean thumbnail like TGB Store */}
      <div className="relative aspect-square bg-[#FAFAFA] border border-neutral-100 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="w-full h-full flex items-center justify-center p-5">
          <img
            src={product.baseImageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
            alt={product.name}
            className="max-h-full max-w-full object-contain product-card-img"
          />
        </Link>

        {/* Minimal Top Tags */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {outOfStock ? (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-neutral-900 text-white">Hết hàng</span>
          ) : product.preorder ? (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-black text-white">Sắp về</span>
          ) : hasDiscount && discountPct > 0 ? (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-black text-white">-{discountPct}%</span>
          ) : null}
        </div>

        {/* Subtle Hover Quick Actions */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            disabled={outOfStock || !defaultVariant}
            onClick={() => defaultVariant && addToCart(defaultVariant.id, 1)}
            className="flex-1 bg-black hover:bg-neutral-800 text-white text-xs font-medium py-2 px-3 flex items-center justify-center gap-1.5 disabled:bg-neutral-300"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
          </button>
          <button
            onClick={() => toggleCompare(product.id)}
            title="So sánh"
            className={`px-2.5 border ${
              isCompared ? "bg-black text-white border-black" : "bg-white text-black border-neutral-300 hover:border-black"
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
          className="text-[13px] font-medium text-[#111111] mt-1 line-clamp-2 hover:text-[#5C5C5C] leading-snug"
        >
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[14px] font-bold text-black">{formatVnd(product.minPrice)}</span>
          {hasDiscount && (
            <span className="text-xs text-neutral-400 line-through">{formatVnd(defaultVariant?.originalPrice)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
