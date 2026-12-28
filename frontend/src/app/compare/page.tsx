"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { ProductDetail } from "@/lib/types";
import { formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare, addToCart } = useApp();
  const [items, setItems] = useState<ProductDetail[]>([]);

  useEffect(() => {
    document.title = "So sánh sản phẩm | PokéVault Store";
    if (compareIds.length === 0) {
      setItems([]);
      return;
    }
    apiFetch<ProductDetail[]>(`/api/v1/catalog/compare?ids=${compareIds.join(",")}`)
      .then((res) => setItems(res.data || []))
      .catch(() => {});
  }, [compareIds]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8">
      <div className="text-xs text-neutral-500 mb-4">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">So sánh sản phẩm</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-black">So sánh sản phẩm ({items.length}/4)</h1>
        {items.length > 0 && (
          <button onClick={clearCompare} className="text-xs text-neutral-600 hover:text-black flex items-center gap-1">
            <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="border border-neutral-200 p-12 text-center space-y-4">
          <p className="text-sm text-neutral-500">Chưa có sản phẩm trong danh sách so sánh.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
            Xem sản phẩm
          </Link>
        </div>
      ) : (
        <div className="border border-neutral-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#FAFAFA]">
                <th className="p-4 w-36 sm:w-44 text-xs font-semibold uppercase text-neutral-500 sticky left-0 bg-[#FAFAFA] z-10 border-r border-neutral-200">Thuộc tính</th>
                {items.map((p) => (
                  <th key={p.id} className="p-4 min-w-[220px] align-top border-l border-neutral-200">
                    <div className="flex flex-col items-center text-center gap-2">
                      <img src={p.baseImageUrl || ""} alt={p.name} className="h-32 object-contain" />
                      <Link href={`/products/${p.slug}`} className="text-xs font-medium text-black hover:text-[#5C5C5C]">
                        {p.name}
                      </Link>
                      <button onClick={() => toggleCompare(p.id)} className="text-[11px] text-neutral-500 hover:text-black underline">
                        Bỏ chọn
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-xs">
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Giá từ</td>
                {items.map((p) => {
                  const minPrice =
                    p.minPrice && p.minPrice > 0
                      ? p.minPrice
                      : p.variants.length > 0
                      ? Math.min(...p.variants.map((v) => v.price))
                      : 0;
                  return (
                    <td key={p.id} className="p-4 font-bold text-black text-sm text-center border-l border-neutral-200">
                      {formatVnd(minPrice)}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Danh mục</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-center border-l border-neutral-200">
                    {PRODUCT_TYPE_LABEL[p.productType]}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Bộ mở rộng</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-center border-l border-neutral-200">{p.set?.name || "—"}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Số thẻ / Độ hiếm</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-center border-l border-neutral-200">
                    {p.cardMetadata ? `#${p.cardMetadata.cardNumber} · ${p.cardMetadata.rarity}` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Phân loại</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 border-l border-neutral-200">
                    <div className="space-y-1.5">
                      {p.variants.map((v) => (
                        <div key={v.id} className="flex justify-between gap-2 bg-[#FAFAFA] border border-neutral-100 px-2 py-1">
                          <span>{v.summaryLabel}</span>
                          <span className="font-semibold text-black">{formatVnd(v.price)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-neutral-600 sticky left-0 bg-white z-10 border-r border-neutral-200">Thao tác</td>
                {items.map((p) => {
                  const v = p.variants.find((x) => x.availableStock > 0) || p.variants[0];
                  return (
                    <td key={p.id} className="p-4 text-center border-l border-neutral-200">
                      <button
                        disabled={!v || v.availableStock <= 0}
                        onClick={() => v && addToCart(v.id, 1)}
                        className="px-4 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium disabled:bg-neutral-300"
                      >
                        Thêm vào giỏ
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
