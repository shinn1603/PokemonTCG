"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Scale, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { ProductDetail } from "@/lib/types";
import { formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare, addToCart } = useApp();
  const [items, setItems] = useState<ProductDetail[]>([]);

  useEffect(() => {
    if (compareIds.length === 0) {
      setItems([]);
      return;
    }
    apiFetch<ProductDetail[]>(`/api/v1/catalog/compare?ids=${compareIds.join(",")}`)
      .then((res) => setItems(res.data || []))
      .catch(() => {});
  }, [compareIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Scale className="w-6 h-6 text-blue-600" /> So sánh thẻ Pokémon TCG ({items.length}/4)
        </h1>
        {items.length > 0 && (
          <button onClick={clearCompare} className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1">
            <Trash2 className="w-4 h-4" /> Xóa tất cả
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="text-slate-500 text-sm">Bạn chưa chọn sản phẩm nào để so sánh.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            Chọn thẻ từ Kho sản phẩm
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="p-4 w-44 text-xs uppercase text-slate-500">Tiêu chí</th>
                {items.map((p) => (
                  <th key={p.id} className="p-4 min-w-[220px] align-top">
                    <div className="flex flex-col items-center text-center gap-2">
                      <img src={p.baseImageUrl || ""} alt={p.name} className="h-36 object-contain" />
                      <Link href={`/products/${p.slug}`} className="font-bold text-slate-900 hover:text-blue-600">
                        {p.name}
                      </Link>
                      <button onClick={() => toggleCompare(p.id)} className="text-[11px] text-rose-600 hover:underline">
                        Bỏ chọn
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="p-4 font-bold text-slate-600">Giá từ</td>
                {items.map((p) => <td key={p.id} className="p-4 font-extrabold text-blue-600 text-base text-center">{formatVnd(p.minPrice)}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Loại sản phẩm</td>
                {items.map((p) => <td key={p.id} className="p-4 text-center">{PRODUCT_TYPE_LABEL[p.productType]}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Bộ mở rộng (Set)</td>
                {items.map((p) => <td key={p.id} className="p-4 text-center">{p.set?.name || "—"}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Số thẻ / Độ hiếm</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    {p.cardMetadata ? `#${p.cardMetadata.cardNumber} • ${p.cardMetadata.rarity}` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Hệ & HP</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    {p.cardMetadata?.pokemonType || "—"} {p.cardMetadata?.hp ? `(${p.cardMetadata.hp} HP)` : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Biến thể sẵn có</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4">
                    <div className="space-y-1">
                      {p.variants.map((v) => (
                        <div key={v.id} className="flex justify-between gap-2 bg-slate-50 px-2 py-1 rounded">
                          <span>{v.summaryLabel}</span>
                          <span className="font-bold">{formatVnd(v.price)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600">Thao tác</td>
                {items.map((p) => {
                  const v = p.variants.find((x) => x.availableStock > 0) || p.variants[0];
                  return (
                    <td key={p.id} className="p-4 text-center">
                      <button
                        disabled={!v || v.availableStock <= 0}
                        onClick={() => v && addToCart(v.id, 1)}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold disabled:bg-slate-200"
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
