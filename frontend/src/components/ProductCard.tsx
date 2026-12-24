"use client";

import Link from "next/link";
import { ShoppingCart, Scale, Star, Award } from "lucide-react";
import { ProductSummary } from "@/lib/types";
import { formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart, toggleCompare, compareIds } = useApp();
  const defaultVariant = product.variants.find((v) => v.availableStock > 0) || product.variants[0];
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.totalAvailableStock <= 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col card-holo-hover">
      <Link href={`/products/${product.slug}`} className="relative bg-gradient-to-b from-slate-50 to-slate-100/70 p-4 flex items-center justify-center h-60">
        <img
          src={product.baseImageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
          alt={product.name}
          className="max-h-52 object-contain drop-shadow-md"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {product.preorder && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600 text-white uppercase tracking-wide">
              Pre-order
            </span>
          )}
          {product.productType === "GRADED" && defaultVariant?.gradingCompany && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500 text-slate-950 flex items-center gap-1">
              <Award className="w-3 h-3" /> {defaultVariant.gradingCompany} {defaultVariant.gradeScore}
            </span>
          )}
          {outOfStock && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-white">
              Hết hàng
            </span>
          )}
        </div>

        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/90 text-slate-700 border border-slate-200">
          {PRODUCT_TYPE_LABEL[product.productType] || product.productType}
        </span>
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[11px] font-semibold text-blue-600 flex items-center justify-between gap-2">
          <span className="truncate">{product.set?.name || "Phụ kiện chính hãng"}</span>
          {product.cardMetadata?.cardNumber && (
            <span className="text-slate-400 shrink-0">#{product.cardMetadata.cardNumber}</span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="font-bold text-slate-900 text-sm mt-1 line-clamp-2 hover:text-blue-600 min-h-[2.5rem]"
        >
          {product.name}
        </Link>

        {product.cardMetadata?.rarity && (
          <div className="mt-1.5">
            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              {product.cardMetadata.rarity}
            </span>
          </div>
        )}

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(product.ratingAvg || 5).toFixed(1)} ({product.reviewCount})
            </span>
            <span>Kho: <strong className={product.totalAvailableStock <= 2 ? "text-rose-600" : "text-slate-700"}>{product.totalAvailableStock}</strong></span>
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-base font-extrabold text-blue-600">{formatVnd(product.minPrice)}</span>
            {product.maxPrice > product.minPrice && (
              <span className="text-xs text-slate-400">– {formatVnd(product.maxPrice)}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={outOfStock || !defaultVariant}
              onClick={() => defaultVariant && addToCart(defaultVariant.id, 1)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 transition"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              {outOfStock ? "Hết hàng" : "Thêm giỏ"}
            </button>
            <button
              onClick={() => toggleCompare(product.id)}
              title="So sánh sản phẩm"
              className={`p-2 rounded-xl border text-xs transition ${
                isCompared
                  ? "bg-amber-50 border-amber-400 text-amber-700"
                  : "border-slate-200 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Scale className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
