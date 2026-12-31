"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Loader2, ShoppingBag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BlogPostSummary, FlashSale, HeroProductItem, PageResponse, ProductSummary, TcgSet } from "@/lib/types";
import { formatCountdown, formatVnd } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";
import { useApp } from "@/context/AppContext";

type ShowcaseTab = "ALL" | "SINGLE" | "SEALED" | "GRADED" | "ACCESSORY";

const SHOWCASE_TABS: TabOption<ShowcaseTab>[] = [
  { id: "ALL", label: "Nổi bật" },
  { id: "SINGLE", label: "Thẻ lẻ" },
  { id: "SEALED", label: "Sealed" },
  { id: "GRADED", label: "PSA / CGC" },
  { id: "ACCESSORY", label: "Phụ kiện" }
];

export default function HomePage() {
  const { addToCart, storeConfig } = useApp();
  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("ALL");

  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [catalogPool, setCatalogPool] = useState<ProductSummary[]>([]);
  const [preorders, setPreorders] = useState<ProductSummary[]>([]);
  const [sets, setSets] = useState<TcgSet[]>([]);
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [addingFsId, setAddingFsId] = useState<number | null>(null);
  const [addedFsId, setAddedFsId] = useState<number | null>(null);

  useEffect(() => {
    document.title = "PokéVault Store — Pokemon TCG Chính Hãng";
    Promise.all([
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?featured=true&size=8"),
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?size=32&sortBy=best_selling"),
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?preorder=true&size=4"),
      apiFetch<TcgSet[]>("/api/v1/catalog/sets"),
      apiFetch<FlashSale[]>("/api/v1/flash-sales"),
      apiFetch<BlogPostSummary[]>("/api/v1/blog/posts")
    ])
      .then(([featRes, allRes, preRes, setRes, fsRes, blogRes]) => {
        setFeatured(featRes.data.items || []);
        setCatalogPool(allRes.data.items || []);
        setPreorders(preRes.data.items || []);
        setSets(setRes.data || []);
        setFlashSales(fsRes.data || []);
        setPosts((blogRes.data || []).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const heroCards: HeroProductItem[] = useMemo(() => {
    if (storeConfig?.heroProducts && storeConfig.heroProducts.length > 0) {
      return storeConfig.heroProducts;
    }
    return featured.slice(0, 3).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      setLabel: p.set?.name || p.productType,
      imageUrl: p.baseImageUrl
    }));
  }, [storeConfig?.heroProducts, featured]);

  const safeHeroIdx = heroCards.length > 0 ? activeHeroIdx % heroCards.length : 0;
  const activeHero = heroCards[safeHeroIdx] || null;

  const activeSale = useMemo(
    () => flashSales.find((f) => f.status === "ACTIVE" && new Date(f.endTime).getTime() > nowMs) || null,
    [flashSales, nowMs]
  );

  useEffect(() => {
    if (!activeSale) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeSale]);

  const showcaseItems = useMemo(() => {
    if (showcaseTab === "ALL") return featured.slice(0, 8);
    return catalogPool.filter((p) => p.productType === showcaseTab).slice(0, 8);
  }, [showcaseTab, featured, catalogPool]);

  const showcaseViewAllHref =
    showcaseTab === "ALL" ? "/products" : `/products?productType=${showcaseTab}`;

  const handleAddFlashItem = async (itemId: number, variantId: number) => {
    if (addingFsId === itemId) return;
    setAddingFsId(itemId);
    try {
      const ok = await addToCart(variantId, 1);
      if (ok) {
        setAddedFsId(itemId);
        setTimeout(() => setAddedFsId((cur) => (cur === itemId ? null : cur)), 1400);
      }
    } finally {
      setAddingFsId(null);
    }
  };

  return (
    <div className="space-y-14 pb-10">
      {/* Hero Banner with Layered Blurred Atmospheric Background (100% DB-driven) */}
      <section className="relative overflow-hidden bg-[#09090B] text-white border-b border-neutral-900">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          {heroCards.map((card, idx) => (
            card.imageUrl ? (
              <img
                key={card.slug}
                src={card.imageUrl}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover scale-125 blur-3xl transition-opacity duration-500 ease-out ${
                  idx === safeHeroIdx ? "opacity-35" : "opacity-0"
                }`}
              />
            ) : null
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/92 via-[#09090B]/74 to-[#09090B]/78" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/40" />
          <div className="absolute inset-0 hero-dot-overlay opacity-35" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-4 py-10 sm:py-12 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[11px] uppercase tracking-[0.2em] text-neutral-300">
              {activeHero?.setLabel || storeConfig?.brandShort || "POKÉMON TCG"}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
              {storeConfig?.heroTitle || "Scarlet & Violet — 151 & Prismatic Evolutions"}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md">
              {storeConfig?.heroSubtitle || "Thẻ lẻ chính hãng, sản phẩm nguyên seal và thẻ chấm điểm PSA / CGC tra cứu mã chứng nhận trực tiếp."}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/products"
                className="px-6 py-3 bg-white text-black text-xs font-semibold uppercase tracking-wider hover:bg-neutral-200 active:scale-[0.98] transition-[background-color,transform] duration-200 cursor-pointer"
              >
                Xem tất cả sản phẩm
              </Link>
              <Link
                href="/products?preorder=true"
                className="px-6 py-3 bg-white/[0.06] backdrop-blur-sm border border-white/25 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/[0.14] hover:border-white active:scale-[0.98] transition-[background-color,border-color,transform] duration-200 cursor-pointer"
              >
                Sắp về
              </Link>
            </div>

            {heroCards.length > 0 && (
              <div className="flex items-center gap-2 pt-2">
                {heroCards.map((card, idx) => (
                  <button
                    key={card.slug}
                    type="button"
                    onClick={() => setActiveHeroIdx(idx)}
                    aria-label={`Xem ${card.name}`}
                    className={`h-1 transition-[width,background-color] duration-200 cursor-pointer ${
                      idx === safeHeroIdx ? "w-8 bg-white" : "w-3 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 grid grid-cols-3 gap-2.5 sm:gap-4">
            {heroCards.length === 0
              ? [1, 2, 3].map((i) => (
                  <div key={i} className="aspect-[3/4] bg-white/[0.06] border border-white/10 animate-pulse" />
                ))
              : heroCards.map((c, idx) => {
                  const isFocused = idx === safeHeroIdx;
                  return (
                    <Link
                      key={c.slug}
                      href={`/products/${c.slug}`}
                      onMouseEnter={() => setActiveHeroIdx(idx)}
                      onFocus={() => setActiveHeroIdx(idx)}
                      className="group block text-center cursor-pointer"
                    >
                      <div
                        className={`backdrop-blur-md border p-2 sm:p-3 flex items-center justify-center aspect-[3/4] transition-[transform,border-color,background-color,box-shadow] duration-200 ${
                          isFocused
                            ? "bg-white/[0.1] border-white/40 -translate-y-1 shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
                            : "bg-white/[0.04] border-white/15 hover:border-white/30"
                        }`}
                      >
                        {c.imageUrl && (
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            className="max-h-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                          />
                        )}
                      </div>
                      <div
                        className={`text-[11px] sm:text-xs mt-2 truncate transition-colors duration-200 ${
                          isFocused ? "text-white font-medium" : "text-neutral-400 group-hover:text-neutral-200"
                        }`}
                      >
                        {c.name}
                      </div>
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* Quick Category Links */}
      <section className="max-w-[1280px] mx-auto px-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Thẻ lẻ (Singles)", href: "/products?productType=SINGLE" },
            { label: "Booster Box & ETB", href: "/products?productType=SEALED" },
            { label: "Graded PSA / CGC", href: "/products?productType=GRADED" },
            { label: "Phụ kiện TCG", href: "/products?productType=ACCESSORY" }
          ].map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="group py-4 px-4 sm:px-5 border border-neutral-200 bg-white/85 backdrop-blur-sm hover:border-black hover:bg-white hover:shadow-sm transition-[border-color,background-color,box-shadow] duration-200 flex items-center justify-between text-xs sm:text-sm font-semibold text-black cursor-pointer"
            >
              <span>{cat.label}</span>
              <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition-[color,transform] duration-200 shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Featured & Category Tabs Showcase */}
      <section className="max-w-[1280px] mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div className="space-y-3 flex-1 min-w-0">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sản phẩm nổi bật</h2>
            <SlidingTabs
              tabs={SHOWCASE_TABS}
              activeId={showcaseTab}
              onChange={setShowcaseTab}
              variant="underline"
            />
          </div>
          <Link
            href={showcaseViewAllHref}
            className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4 pb-3 transition-colors duration-200 shrink-0"
          >
            Xem tất cả
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-square bg-neutral-100 animate-pulse" />
                <div className="h-3 w-1/2 bg-neutral-100 animate-pulse" />
                <div className="h-4 w-5/6 bg-neutral-100 animate-pulse" />
              </div>
            ))}
          </div>
        ) : showcaseItems.length === 0 ? (
          <div className="border border-neutral-200 bg-white/80 py-12 text-center text-xs text-neutral-500 animate-tab-panel">
            Chưa có sản phẩm trong mục này.
          </div>
        ) : (
          <div key={showcaseTab} className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8 animate-tab-panel">
            {showcaseItems.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Active Flash Sale Section (strictly ACTIVE only) */}
      {activeSale && activeSale.items.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3 mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sản phẩm khuyến mãi</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-black text-white text-[11px] font-medium">
                <Clock className="w-3 h-3" />
                Còn {formatCountdown(activeSale.endTime, nowMs)}
              </span>
            </div>
            <Link href="/flash-sale" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4 transition-colors duration-200">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {activeSale.items.map((item) => {
              const soldOut = item.remainingQuota <= 0 || item.availableStock <= 0;
              const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
              const isAdding = addingFsId === item.id;
              const isAdded = addedFsId === item.id;
              return (
                <div key={item.id} className="group flex flex-col bg-white/80 p-2 -m-2 transition-colors duration-200 hover:bg-white">
                  <div className="relative aspect-square bg-[#FAFAFA] border border-neutral-200/80 group-hover:border-neutral-400 transition-colors duration-200 overflow-hidden">
                    <Link href={`/products/${item.productSlug}`} className="w-full h-full flex items-center justify-center p-4 sm:p-5 cursor-pointer">
                      <img src={item.productImage || ""} alt={item.productName} loading="lazy" className="max-h-full object-contain product-card-img" />
                    </Link>
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] sm:text-[11px] font-medium bg-black text-white">
                      Flash Sale -{item.discountPercent}%
                    </span>
                    <button
                      type="button"
                      disabled={soldOut || isAdding}
                      onClick={() => handleAddFlashItem(item.id, item.variantId)}
                      className="hidden md:flex absolute bottom-2.5 left-2.5 right-2.5 bg-black hover:bg-neutral-800 active:scale-[0.98] text-white text-xs font-medium py-2 items-center justify-center gap-1.5 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-[opacity,transform,background-color] duration-200 disabled:bg-neutral-300 cursor-pointer"
                    >
                      {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
                      <span>{soldOut ? "Hết suất" : isAdded ? "Đã thêm" : "Thêm vào giỏ"}</span>
                    </button>
                  </div>
                  <div className="pt-3 flex-1 flex flex-col">
                    <div className="text-[11px] text-neutral-500 truncate">{item.variantSummary}</div>
                    <Link href={`/products/${item.productSlug}`} className="text-[13px] font-medium text-black mt-1 line-clamp-2 hover:text-neutral-600 transition-colors duration-150">
                      {item.productName}
                    </Link>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-[14px] font-bold text-black">{formatVnd(item.salePrice)}</span>
                      <span className="text-xs text-neutral-400 line-through">{formatVnd(item.originalPrice)}</span>
                    </div>
                    <div className="mt-2">
                      <div className="h-1 bg-neutral-200 overflow-hidden">
                        <div className="h-full bg-black" style={{ width: `${Math.max(8, pct)}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-neutral-500 mt-1">
                        <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                        <span>Còn {item.remainingQuota} suất</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={soldOut || isAdding}
                      onClick={() => handleAddFlashItem(item.id, item.variantId)}
                      className="md:hidden mt-2.5 w-full py-1.5 bg-black hover:bg-neutral-800 text-white text-[11px] font-medium flex items-center justify-center gap-1 disabled:bg-neutral-300 cursor-pointer"
                    >
                      {isAdding ? <Loader2 className="w-3 h-3 animate-spin" /> : isAdded ? <Check className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />}
                      <span>{soldOut ? "Hết suất" : isAdded ? "Đã thêm" : "Thêm giỏ"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sets Bar */}
      {sets.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Bộ mở rộng (Sets)</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {sets.map((s) => (
              <Link
                key={s.id}
                href={`/products?setId=${s.id}`}
                className="group border border-neutral-200 bg-white/85 backdrop-blur-sm hover:border-black hover:bg-white hover:shadow-sm p-4 flex flex-col items-center justify-center text-center transition-[border-color,background-color,box-shadow] duration-200 cursor-pointer"
              >
                {s.logoUrl ? (
                  <img src={s.logoUrl} alt={s.name} className="h-11 object-contain mb-2 transition-transform duration-200 group-hover:scale-105" />
                ) : (
                  <div className="font-bold text-black text-base mb-2">{s.code}</div>
                )}
                <div className="text-xs font-medium text-black line-clamp-1">{s.name}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Pre-order / Upcoming */}
      {preorders.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sắp về (Pre-order)</h2>
            <Link href="/products?preorder=true" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4 transition-colors duration-200">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {preorders.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Best Selling */}
      {catalogPool.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Bán chạy</h2>
            <Link href="/products?sortBy=best_selling" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4 transition-colors duration-200">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {catalogPool.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Blog / News */}
      {posts.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Tin tức</h2>
            <Link href="/blog" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4 transition-colors duration-200">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group block bg-white/85 border border-neutral-200 hover:border-black transition-colors duration-200 cursor-pointer">
                <div className="h-48 bg-[#FAFAFA] border-b border-neutral-100 flex items-center justify-center p-4 overflow-hidden">
                  <img src={post.featuredImageUrl || ""} alt={post.title} loading="lazy" className="h-full object-contain product-card-img" />
                </div>
                <div className="p-4">
                  <div className="text-[11px] text-neutral-500 uppercase">{post.category?.name}</div>
                  <h3 className="font-semibold text-sm text-black mt-1 line-clamp-2 group-hover:text-neutral-600 transition-colors duration-150">
                    {post.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
