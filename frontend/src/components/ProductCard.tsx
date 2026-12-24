"use client";

import Link from "next/link";
import { ShoppingBag, Scale, Star, Award } from "lucide-react";
import { ProductSummary } from "@/lib/types";
import { formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart, toggleCompare, compareIds } = useApp();
  const defaultVariant = product.variants.find((v) => v.availableStock > 0) || product.variants[0];
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.totalAvailableStock <= 0;

  return (
    <div className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden flex flex-col card-holo-hover">
      <Link href={`/products/${product.slug}`} className="relative bg-[#F4F1EA] p-4 flex items-center justify-center h-60">
        <img
          src={product.baseImageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
          alt={product.name}
          className="max-h-52 object-contain drop-shadow-md"
        />

        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {product.preorder && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#1C1917] text-amber-300 uppercase">
              Đặt trước
            </span>
          )}
          {product.productType === "GRADED" && defaultVariant?.gradingCompany && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] flex items-center gap-1">
              <Award className="w-3 h-3" /> {defaultVariant.gradingCompany} {defaultVariant.gradeScore}
            </span>
          )}
          {outOfStock && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-800 text-white">
              Hết hàng
            </span>
          )}
        </div>

        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/95 text-stone-600 border border-[#E7E2D8]">
          {PRODUCT_TYPE_LABEL[product.productType] || product.productType}
        </span>
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[11px] font-medium text-stone-500 flex items-center justify-between gap-2">
          <span className="truncate">{product.set?.name || "Phụ kiện"}</span>
          {product.cardMetadata?.cardNumber && (
            <span className="text-stone-400 shrink-0 font-mono">#{product.cardMetadata.cardNumber}</span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="font-bold text-stone-900 text-sm mt-1 line-clamp-2 hover:text-[#C12B2B] transition min-h-[2.5rem]"
        >
          {product.name}
        </Link>

        {product.cardMetadata?.rarity && (
          <div className="mt-1.5">
            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FEF9EC] text-[#9A6700] border border-[#F3DFA2]">
              {product.cardMetadata.rarity}
            </span>
          </div>
        )}

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1.5">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(product.ratingAvg || 5).toFixed(1)} ({product.reviewCount})
            </span>
            <span>
              Còn{" "}
              <strong className={product.totalAvailableStock <= 2 ? "text-[#C12B2B]" : "text-stone-700"}>
                {product.totalAvailableStock}
              </strong>
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-base font-extrabold text-[#C12B2B]">{formatVnd(product.minPrice)}</span>
            {product.maxPrice > product.minPrice && (
              <span className="text-xs text-stone-400">– {formatVnd(product.maxPrice)}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={outOfStock || !defaultVariant}
              onClick={() => defaultVariant && addToCart(defaultVariant.id, 1)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#1C1917] text-white text-xs font-semibold hover:bg-[#C12B2B] disabled:bg-stone-200 disabled:text-stone-400 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
            </button>
            <button
              onClick={() => toggleCompare(product.id)}
              title="So sánh thẻ"
              className={`p-2 rounded-xl border text-xs transition ${
                isCompared
                  ? "bg-amber-50 border-amber-400 text-amber-800"
                  : "border-[#E5DFD5] text-stone-500 hover:bg-[#F7F5F0]"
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
