"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageResponse, ProductSummary, TcgSet } from "@/lib/types";
import { CONDITION_LABEL, formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";
import Pagination from "@/components/Pagination";

const QUICK_CAT_TABS: TabOption<string>[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "SINGLE", label: "Thẻ lẻ" },
  { id: "SEALED", label: "Sealed" },
  { id: "GRADED", label: "PSA / CGC" },
  { id: "ACCESSORY", label: "Phụ kiện" },
  { id: "PREORDER", label: "Sắp về" }
];

const PRICE_PRESETS = [
  { label: "Dưới 500k", min: "", max: "500000" },
  { label: "500k – 2tr", min: "500000", max: "2000000" },
  { label: "2 – 5tr", min: "2000000", max: "5000000" },
  { label: "Trên 5tr", min: "5000000", max: "" }
];

interface FilterMeta {
  sets: TcgSet[];
  rarities: string[];
  languages: string[];
  conditions: string[];
  gradingCompanies: string[];
}

function ProductsContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const topRef = useRef<HTMLDivElement>(null);
  const [meta, setMeta] = useState<FilterMeta | null>(null);
  const [data, setData] = useState<PageResponse<ProductSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const initialPage = Math.max(0, (Number(sp.get("page")) || 1) - 1);

  const [q, setQ] = useState(sp.get("q") || "");
  const [productType, setProductType] = useState(sp.get("productType") || "");
  const [setId, setSetId] = useState(sp.get("setId") || "");
  const [rarity, setRarity] = useState(sp.get("rarity") || "");
  const [language, setLanguage] = useState(sp.get("language") || "");
  const [condition, setCondition] = useState(sp.get("condition") || "");
  const [gradingCompany, setGradingCompany] = useState(sp.get("gradingCompany") || "");
  const [minPrice, setMinPrice] = useState(sp.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") || "");
  const [preorder, setPreorder] = useState(sp.get("preorder") === "true");
  const [inStockOnly, setInStockOnly] = useState(sp.get("inStockOnly") === "true");
  const [sortBy, setSortBy] = useState(sp.get("sortBy") || "newest");
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    setQ(sp.get("q") || "");
    setProductType(sp.get("productType") || "");
    setSetId(sp.get("setId") || "");
    setRarity(sp.get("rarity") || "");
    setLanguage(sp.get("language") || "");
    setCondition(sp.get("condition") || "");
    setGradingCompany(sp.get("gradingCompany") || "");
    setMinPrice(sp.get("minPrice") || "");
    setMaxPrice(sp.get("maxPrice") || "");
    setPreorder(sp.get("preorder") === "true");
    setInStockOnly(sp.get("inStockOnly") === "true");
    setSortBy(sp.get("sortBy") || "newest");
    const urlPage = Math.max(0, (Number(sp.get("page")) || 1) - 1);
    setPage(urlPage);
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
    params.set("size", String(pageSize));

    setLoading(true);
    apiFetch<PageResponse<ProductSummary>>(`/api/v1/catalog/products?${params.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, productType, setId, rarity, language, condition, gradingCompany, minPrice, maxPrice, preorder, inStockOnly, sortBy, page, pageSize]);

  const syncUrl = (overrides?: {
    q?: string;
    productType?: string;
    setId?: string;
    rarity?: string;
    language?: string;
    condition?: string;
    gradingCompany?: string;
    minPrice?: string;
    maxPrice?: string;
    preorder?: boolean;
    inStockOnly?: boolean;
    sortBy?: string;
    page?: number;
    clearAll?: boolean;
  }) => {
    if (overrides?.clearAll) {
      router.replace("/products", { scroll: false });
      return;
    }
    const params = new URLSearchParams();
    const nextQ = (overrides?.q ?? q).trim();
    const nextType = overrides?.productType ?? productType;
    const nextSetId = overrides?.setId ?? setId;
    const nextRarity = overrides?.rarity ?? rarity;
    const nextLanguage = overrides?.language ?? language;
    const nextCondition = overrides?.condition ?? condition;
    const nextGrading = overrides?.gradingCompany ?? gradingCompany;
    const nextMinPrice = overrides?.minPrice ?? minPrice;
    const nextMaxPrice = overrides?.maxPrice ?? maxPrice;
    const nextPreorder = overrides?.preorder ?? preorder;
    const nextInStock = overrides?.inStockOnly ?? inStockOnly;
    const nextSortBy = overrides?.sortBy ?? sortBy;
    const nextPage = overrides?.page ?? 0;

    if (nextQ) params.set("q", nextQ);
    if (nextType) params.set("productType", nextType);
    if (nextSetId) params.set("setId", nextSetId);
    if (nextRarity) params.set("rarity", nextRarity);
    if (nextLanguage) params.set("language", nextLanguage);
    if (nextCondition) params.set("condition", nextCondition);
    if (nextGrading) params.set("gradingCompany", nextGrading);
    if (nextMinPrice) params.set("minPrice", nextMinPrice);
    if (nextMaxPrice) params.set("maxPrice", nextMaxPrice);
    if (nextPreorder) params.set("preorder", "true");
    if (nextInStock) params.set("inStockOnly", "true");
    if (nextSortBy && nextSortBy !== "newest") params.set("sortBy", nextSortBy);
    if (nextPage > 0) params.set("page", String(nextPage + 1));

    const qs = params.toString();
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
  };

  const clearPageFromUrlIfPresent = () => {
    if (sp.get("page")) {
      syncUrl({ page: 0 });
    }
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    syncUrl({ page: nextPage });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
    syncUrl({ clearAll: true });
  };

  const heading = preorder
    ? "Sắp về"
    : productType === "SINGLE"
    ? "Thẻ lẻ (Singles)"
    : productType === "SEALED"
    ? "Sản phẩm Sealed"
    : productType === "GRADED"
    ? "Thẻ Graded (PSA / CGC)"
    : productType === "ACCESSORY"
    ? "Phụ kiện"
    : "Tất cả sản phẩm";

  useEffect(() => {
    document.title = `${heading} | PokéVault Store`;
  }, [heading]);

  const activeQuickTab = preorder ? "PREORDER" : productType || "ALL";

  const handleQuickTab = (id: string) => {
    setPage(0);
    if (id === "ALL") {
      setProductType("");
      setPreorder(false);
      syncUrl({ productType: "", preorder: false, page: 0 });
    } else if (id === "PREORDER") {
      setProductType("");
      setPreorder(true);
      syncUrl({ productType: "", preorder: true, page: 0 });
    } else {
      setPreorder(false);
      setProductType(id);
      syncUrl({ productType: id, preorder: false, page: 0 });
    }
  };

  const activeFilterChips: { key: string; label: string; onClear: () => void }[] = [];
  if (q.trim()) {
    activeFilterChips.push({
      key: "q",
      label: `Từ khóa: "${q.trim()}"`,
      onClear: () => { setQ(""); setPage(0); syncUrl({ q: "", page: 0 }); }
    });
  }
  if (productType) {
    activeFilterChips.push({
      key: "type",
      label: `Danh mục: ${PRODUCT_TYPE_LABEL[productType] || productType}`,
      onClear: () => { setProductType(""); setPage(0); syncUrl({ productType: "", page: 0 }); }
    });
  }
  if (setId) {
    const sName = meta?.sets.find((s) => String(s.id) === setId)?.name || setId;
    activeFilterChips.push({
      key: "set",
      label: `Set: ${sName}`,
      onClear: () => { setSetId(""); setPage(0); syncUrl({ setId: "", page: 0 }); }
    });
  }
  if (rarity) {
    activeFilterChips.push({
      key: "rarity",
      label: `Độ hiếm: ${rarity}`,
      onClear: () => { setRarity(""); setPage(0); syncUrl({ rarity: "", page: 0 }); }
    });
  }
  if (language) {
    activeFilterChips.push({
      key: "lang",
      label: `Ngôn ngữ: ${language}`,
      onClear: () => { setLanguage(""); setPage(0); syncUrl({ language: "", page: 0 }); }
    });
  }
  if (condition) {
    activeFilterChips.push({
      key: "cond",
      label: `Tình trạng: ${CONDITION_LABEL[condition] || condition}`,
      onClear: () => { setCondition(""); setPage(0); syncUrl({ condition: "", page: 0 }); }
    });
  }
  if (gradingCompany) {
    activeFilterChips.push({
      key: "grade",
      label: `Hãng grade: ${gradingCompany}`,
      onClear: () => { setGradingCompany(""); setPage(0); syncUrl({ gradingCompany: "", page: 0 }); }
    });
  }
  if (minPrice || maxPrice) {
    const label = minPrice && maxPrice
      ? `Giá: ${formatVnd(Number(minPrice))} – ${formatVnd(Number(maxPrice))}`
      : minPrice
      ? `Giá từ ${formatVnd(Number(minPrice))}`
      : `Giá đến ${formatVnd(Number(maxPrice))}`;
    activeFilterChips.push({
      key: "price",
      label,
      onClear: () => { setMinPrice(""); setMaxPrice(""); setPage(0); syncUrl({ minPrice: "", maxPrice: "", page: 0 }); }
    });
  }
  if (inStockOnly) {
    activeFilterChips.push({
      key: "stock",
      label: "Chỉ hàng có sẵn",
      onClear: () => { setInStockOnly(false); setPage(0); syncUrl({ inStockOnly: false, page: 0 }); }
    });
  }
  if (preorder) {
    activeFilterChips.push({
      key: "preorder",
      label: "Sắp về (Pre-order)",
      onClear: () => { setPreorder(false); setPage(0); syncUrl({ preorder: false, page: 0 }); }
    });
  }

  return (
    <div ref={topRef} className="max-w-[1280px] mx-auto px-4 py-6 scroll-mt-28">
      {/* Breadcrumb */}
      <div className="text-xs text-neutral-500 mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-black transition-colors duration-150">Trang chủ</Link>
        <span>/</span>
        <span className="text-black">{heading}</span>
      </div>

      {/* Header + Quick Category Sliding Tabs + Sort Row */}
      <div className="space-y-4 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-xl font-bold uppercase tracking-wide text-black">{heading}</h1>
            <span className="text-xs text-neutral-500">({data?.totalElements ?? 0} sản phẩm)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMobileFilterOpen((o) => !o)}
              className={`lg:hidden px-3 py-1.5 border inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                mobileFilterOpen || activeFilterChips.length > 0
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-neutral-300"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Bộ lọc{activeFilterChips.length > 0 ? ` (${activeFilterChips.length})` : ""}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <span className="text-neutral-500 hidden sm:inline">Hiển thị:</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); clearPageFromUrlIfPresent(); }}
                className="px-2.5 py-1.5 border border-neutral-300 bg-white text-black focus:border-black cursor-pointer"
              >
                <option value={8}>8 / trang</option>
                <option value={12}>12 / trang</option>
                <option value={16}>16 / trang</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
              <span className="text-neutral-500 hidden sm:inline">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => {
                  const v = e.target.value;
                  setSortBy(v);
                  setPage(0);
                  syncUrl({ sortBy: v, page: 0 });
                }}
                className="px-3 py-1.5 border border-neutral-300 bg-white text-black focus:border-black cursor-pointer"
              >
                <option value="newest">Mặc định</option>
                <option value="best_selling">Bán chạy nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A–Z</option>
              </select>
            </div>
          </div>
        </div>

        <SlidingTabs
          tabs={QUICK_CAT_TABS}
          activeId={activeQuickTab}
          onChange={handleQuickTab}
          variant="underline"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Clean Sidebar Filters (collapsible on mobile so products appear immediately above the fold) */}
        <aside className={`lg:col-span-3 space-y-5 text-xs ${mobileFilterOpen ? "block border border-neutral-200 bg-white p-4 mb-2" : "hidden lg:block"}`}>
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <span className="font-bold uppercase tracking-wider text-black">Bộ lọc sản phẩm</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={resetAll} className="text-neutral-500 hover:text-black underline cursor-pointer">Hủy lọc</button>
              <button type="button" onClick={() => setMobileFilterOpen(false)} className="lg:hidden text-black cursor-pointer" aria-label="Đóng bộ lọc">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Từ khóa</div>
            <div className="relative">
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
                placeholder="Tên thẻ, số thẻ..."
                className="w-full pl-3 pr-8 py-2 border border-neutral-300 focus:outline-none focus:border-black"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => { setQ(""); setPage(0); syncUrl({ q: "", page: 0 }); }}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Bộ mở rộng (Set)</div>
            <select
              value={setId}
              onChange={(e) => {
                const v = e.target.value;
                setSetId(v);
                setPage(0);
                syncUrl({ setId: v, page: 0 });
              }}
              className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-black"
            >
              <option value="">Tất cả</option>
              {meta?.sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Độ hiếm</div>
            <select
              value={rarity}
              onChange={(e) => { const v = e.target.value; setRarity(v); setPage(0); syncUrl({ rarity: v, page: 0 }); }}
              className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-black"
            >
              <option value="">Tất cả</option>
              {meta?.rarities.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="font-semibold text-black">Ngôn ngữ</div>
              <select
                value={language}
                onChange={(e) => { const v = e.target.value; setLanguage(v); setPage(0); syncUrl({ language: v, page: 0 }); }}
                className="w-full px-2 py-2 border border-neutral-300 bg-white"
              >
                <option value="">Tất cả</option>
                {meta?.languages.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-black">Tình trạng</div>
              <select
                value={condition}
                onChange={(e) => { const v = e.target.value; setCondition(v); setPage(0); syncUrl({ condition: v, page: 0 }); }}
                className="w-full px-2 py-2 border border-neutral-300 bg-white"
              >
                <option value="">Tất cả</option>
                {meta?.conditions.map((c) => (
                  <option key={c} value={c}>{CONDITION_LABEL[c] || c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Hãng chấm điểm</div>
            <select
              value={gradingCompany}
              onChange={(e) => { const v = e.target.value; setGradingCompany(v); setPage(0); syncUrl({ gradingCompany: v, page: 0 }); }}
              className="w-full px-3 py-2 border border-neutral-300 bg-white"
            >
              <option value="">Tất cả</option>
              {meta?.gradingCompanies.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-black">Mức giá (VNĐ)</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => { const v = e.target.value; setMinPrice(v); setPage(0); syncUrl({ minPrice: v, page: 0 }); }}
                placeholder="Từ"
                className="px-2.5 py-2 border border-neutral-300"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => { const v = e.target.value; setMaxPrice(v); setPage(0); syncUrl({ maxPrice: v, page: 0 }); }}
                placeholder="Đến"
                className="px-2.5 py-2 border border-neutral-300"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const nextMin = active ? "" : preset.min;
                      const nextMax = active ? "" : preset.max;
                      setMinPrice(nextMin);
                      setMaxPrice(nextMax);
                      setPage(0);
                      syncUrl({ minPrice: nextMin, maxPrice: nextMax, page: 0 });
                    }}
                    className={`px-2 py-1 border text-[11px] cursor-pointer transition-colors duration-150 ${
                      active ? "bg-black text-white border-black" : "bg-white text-neutral-700 border-neutral-200 hover:border-black"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-neutral-200">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => { const c = e.target.checked; setInStockOnly(c); setPage(0); syncUrl({ inStockOnly: c, page: 0 }); }} className="accent-black" />
              <span>Còn hàng</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preorder}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setPreorder(checked);
                  setPage(0);
                  syncUrl({ preorder: checked, page: 0 });
                }}
                className="accent-black"
              />
              <span>Sắp về (Pre-order)</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen(false)}
            className="lg:hidden w-full py-2.5 bg-black text-white text-xs font-medium uppercase cursor-pointer"
          >
            Xem {data?.totalElements ?? 0} kết quả
          </button>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-4">
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-neutral-500">Đang lọc:</span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAFAFA] border border-neutral-300 hover:border-black text-black cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAll}
                className="text-neutral-500 hover:text-black underline ml-1 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-square bg-neutral-100 animate-pulse" />
                  <div className="h-3 w-1/2 bg-neutral-100 animate-pulse" />
                  <div className="h-4 w-5/6 bg-neutral-100 animate-pulse" />
                </div>
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <div key={`${activeQuickTab}-${sortBy}-${page}-${pageSize}`} className="animate-tab-panel">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
                {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              <Pagination
                page={page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                pageSize={pageSize}
                onPageChange={handlePageChange}
              />
            </div>
          ) : (
            <div className="border border-neutral-200 bg-white py-16 text-center">
              <p className="text-neutral-500 text-sm">Không tìm thấy sản phẩm phù hợp.</p>
              <button type="button" onClick={resetAll} className="mt-3 px-4 py-2 bg-black text-white text-xs font-medium cursor-pointer">
                Xem tất cả sản phẩm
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
    <Suspense fallback={<div className="max-w-[1280px] mx-auto p-8 text-xs text-neutral-500">Đang tải...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
