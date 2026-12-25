"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { PageResponse, ProductSummary, TcgSet } from "@/lib/types";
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

  const initialPage = Math.max(0, (Number(sp.get("page")) || 1) - 1);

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
  const [sortBy, setSortBy] = useState(sp.get("sortBy") || "newest");
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    setQ(sp.get("q") || "");
    setProductType(sp.get("productType") || "");
    setSetId(sp.get("setId") || "");
    setPreorder(sp.get("preorder") === "true");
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
    preorder?: boolean;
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
    const nextPreorder = overrides?.preorder ?? preorder;
    const nextSortBy = overrides?.sortBy ?? sortBy;
    const nextPage = overrides?.page ?? 0;

    if (nextQ) params.set("q", nextQ);
    if (nextType) params.set("productType", nextType);
    if (nextSetId) params.set("setId", nextSetId);
    if (nextPreorder) params.set("preorder", "true");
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl font-bold uppercase tracking-wide text-black">{heading}</h1>
            <span className="text-xs text-neutral-500">({data?.totalElements ?? 0} sản phẩm)</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-neutral-500">Hiển thị:</span>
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
            <div className="flex items-center gap-1.5">
              <span className="text-neutral-500">Sắp xếp:</span>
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
        {/* Clean Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <span className="font-bold uppercase tracking-wider text-black">Bộ lọc sản phẩm</span>
            <button onClick={resetAll} className="text-neutral-500 hover:text-black underline">Hủy lọc</button>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Từ khóa</div>
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
              placeholder="Tên thẻ, số thẻ..."
              className="w-full px-3 py-2 border border-neutral-300 focus:outline-none focus:border-black"
            />
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Danh mục</div>
            <select
              value={productType}
              onChange={(e) => {
                const v = e.target.value;
                setProductType(v);
                setPage(0);
                syncUrl({ productType: v, page: 0 });
              }}
              className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-black"
            >
              <option value="">Tất cả</option>
              <option value="SINGLE">Thẻ lẻ</option>
              <option value="SEALED">Sealed (Box / ETB / Pack)</option>
              <option value="GRADED">Graded (PSA / BGS / CGC)</option>
              <option value="ACCESSORY">Phụ kiện</option>
            </select>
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
              onChange={(e) => { setRarity(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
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
                onChange={(e) => { setLanguage(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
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
                onChange={(e) => { setCondition(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
                className="w-full px-2 py-2 border border-neutral-300 bg-white"
              >
                <option value="">Tất cả</option>
                {meta?.conditions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Hãng chấm điểm</div>
            <select
              value={gradingCompany}
              onChange={(e) => { setGradingCompany(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
              className="w-full px-3 py-2 border border-neutral-300 bg-white"
            >
              <option value="">Tất cả</option>
              {meta?.gradingCompanies.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-black">Mức giá (VNĐ)</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
                placeholder="Từ"
                className="px-2.5 py-2 border border-neutral-300"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(0); clearPageFromUrlIfPresent(); }}
                placeholder="Đến"
                className="px-2.5 py-2 border border-neutral-300"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-neutral-200">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => { setInStockOnly(e.target.checked); setPage(0); clearPageFromUrlIfPresent(); }} />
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
              />
              <span>Sắp về (Pre-order)</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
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
            <div className="border border-neutral-200 py-16 text-center">
              <p className="text-neutral-500 text-sm">Không tìm thấy sản phẩm phù hợp.</p>
              <button onClick={resetAll} className="mt-3 px-4 py-2 bg-black text-white text-xs font-medium">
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
