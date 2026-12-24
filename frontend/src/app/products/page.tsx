"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageResponse, ProductSummary, TcgSet } from "@/lib/types";
import ProductCard from "@/components/ProductCard";

interface FilterMeta {
  sets: TcgSet[];
  rarities: string[];
  languages: string[];
  conditions: string[];
  gradingCompanies: string[];
}

function ProductsContent() {
  const sp = useSearchParams();
  const [meta, setMeta] = useState<FilterMeta | null>(null);
  const [data, setData] = useState<PageResponse<ProductSummary> | null>(null);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(sp.get("q") || "");
  const [productType, setProductType] = useState(sp.get("productType") || "");
  const [setId, setSetId] = useState(sp.get("setId") || "");
  const [rarity, setRarity] = useState("");
  const [language, setLanguage] = useState("");
  const [condition, setCondition] = useState("");
  const [gradingCompany, setGradingCompany] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [preorder, setPreorder] = useState(sp.get("preorder") === "true");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(0);

  useEffect(() => {
    setQ(sp.get("q") || "");
    setProductType(sp.get("productType") || "");
    setSetId(sp.get("setId") || "");
    setPreorder(sp.get("preorder") === "true");
    setPage(0);
  }, [sp]);

  useEffect(() => {
    apiFetch<FilterMeta>("/api/v1/catalog/filters").then((r) => setMeta(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (productType) params.set("productType", productType);
    if (setId) params.set("setId", setId);
    if (rarity) params.set("rarity", rarity);
    if (language) params.set("language", language);
    if (condition) params.set("condition", condition);
    if (gradingCompany) params.set("gradingCompany", gradingCompany);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (preorder) params.set("preorder", "true");
    if (inStockOnly) params.set("inStockOnly", "true");
    params.set("sortBy", sortBy);
    params.set("page", String(page));
    params.set("size", "12");

    setLoading(true);
    apiFetch<PageResponse<ProductSummary>>(`/api/v1/catalog/products?${params.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, productType, setId, rarity, language, condition, gradingCompany, minPrice, maxPrice, preorder, inStockOnly, sortBy, page]);

  const resetAll = () => {
    setQ("");
    setProductType("");
    setSetId("");
    setRarity("");
    setLanguage("");
    setCondition("");
    setGradingCompany("");
    setMinPrice("");
    setMaxPrice("");
    setPreorder(false);
    setInStockOnly(false);
    setSortBy("newest");
    setPage(0);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Kho Thẻ Bài Pokémon TCG</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tìm thấy <strong>{data?.totalElements ?? 0}</strong> sản phẩm chính hãng
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
          >
            <option value="newest">Nổi bật & Mới nhất</option>
            <option value="best_selling">Bán chạy nhất</option>
            <option value="price_asc">Giá: Thấp → Cao</option>
            <option value="price_desc">Giá: Cao → Thấp</option>
            <option value="rating">Đánh giá cao nhất</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Faceted Filter Sidebar */}
        <aside className="bg-white rounded-2xl border border-slate-200 p-5 h-fit space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-bold text-sm flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-600" /> Bộ lọc chuyên sâu TCG
            </div>
            <button onClick={resetAll} className="text-xs text-rose-600 hover:underline flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Đặt lại
            </button>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Từ khóa / Mã thẻ</label>
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(0); }}
              placeholder="Charizard, 199/165, 151..."
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Loại sản phẩm</label>
            <select
              value={productType}
              onChange={(e) => { setProductType(e.target.value); setPage(0); }}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="">Tất cả loại hàng</option>
              <option value="SINGLE">Thẻ lẻ (Singles)</option>
              <option value="SEALED">Hộp nguyên Seal</option>
              <option value="GRADED">Thẻ Graded (PSA/BGS/CGC)</option>
              <option value="ACCESSORY">Phụ kiện bảo quản</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Bộ mở rộng (Set)</label>
            <select
              value={setId}
              onChange={(e) => { setSetId(e.target.value); setPage(0); }}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="">Tất cả Sets</option>
              {meta?.sets.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Độ hiếm (Rarity)</label>
            <select
              value={rarity}
              onChange={(e) => { setRarity(e.target.value); setPage(0); }}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="">Tất cả độ hiếm</option>
              {meta?.rarities.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold text-slate-700">Ngôn ngữ</label>
              <select
                value={language}
                onChange={(e) => { setLanguage(e.target.value); setPage(0); }}
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              >
                <option value="">Tất cả</option>
                {meta?.languages.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Tình trạng</label>
              <select
                value={condition}
                onChange={(e) => { setCondition(e.target.value); setPage(0); }}
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              >
                <option value="">Tất cả</option>
                {meta?.conditions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Hãng chấm điểm (Grading)</label>
            <select
              value={gradingCompany}
              onChange={(e) => { setGradingCompany(e.target.value); setPage(0); }}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="">Tất cả</option>
              {meta?.gradingCompanies.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Khoảng giá (VNĐ)</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(0); }}
                placeholder="Từ"
                className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(0); }}
                placeholder="Đến"
                className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => { setInStockOnly(e.target.checked); setPage(0); }} />
              <span>Chỉ hiện sản phẩm còn hàng</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={preorder} onChange={(e) => { setPreorder(e.target.checked); setPage(0); }} />
              <span>Chỉ hiện sản phẩm Pre-order</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {data.totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  {Array.from({ length: data.totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setPage(idx)}
                      className={`w-9 h-9 rounded-xl text-xs font-bold ${
                        page === idx ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-700"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="text-slate-500 text-sm">Không tìm thấy thẻ bài nào khớp bộ lọc hiện tại.</p>
              <button onClick={resetAll} className="mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-8 text-sm text-slate-500">Đang tải danh sách sản phẩm...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
