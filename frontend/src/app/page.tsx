"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { BlogPostSummary, FlashSale, PageResponse, ProductSummary, TcgSet } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/context/AppContext";

export default function HomePage() {
  const { addToCart } = useApp();
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [allNewest, setAllNewest] = useState<ProductSummary[]>([]);
  const [preorders, setPreorders] = useState<ProductSummary[]>([]);
  const [sets, setSets] = useState<TcgSet[]>([]);
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?featured=true&size=8"),
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?size=8&sortBy=best_selling"),
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?preorder=true&size=4"),
      apiFetch<TcgSet[]>("/api/v1/catalog/sets"),
      apiFetch<FlashSale[]>("/api/v1/flash-sales"),
      apiFetch<BlogPostSummary[]>("/api/v1/blog/posts")
    ])
      .then(([featRes, allRes, preRes, setRes, fsRes, blogRes]) => {
        setFeatured(featRes.data.items || []);
        setAllNewest(allRes.data.items || []);
        setPreorders(preRes.data.items || []);
        setSets(setRes.data || []);
        setFlashSales(fsRes.data || []);
        setPosts((blogRes.data || []).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeSale = flashSales.find((f) => f.status === "ACTIVE") || flashSales[0];

  return (
    <div className="space-y-14 pb-8">
      {/* Clean Minimal Banner */}
      <section className="bg-[#0A0A0A] text-white">
        <div className="max-w-[1280px] mx-auto px-4 py-12 lg:py-16 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[11px] uppercase tracking-[0.2em] text-neutral-400">
              Pokemon TCG
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Scarlet &amp; Violet — 151 &amp; Prismatic Evolutions
            </h1>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/products"
                className="px-6 py-3 bg-white text-black text-xs font-semibold uppercase tracking-wider hover:bg-neutral-200 transition"
              >
                Xem tất cả sản phẩm
              </Link>
              <Link
                href="/products?preorder=true"
                className="px-6 py-3 border border-neutral-600 text-white text-xs font-semibold uppercase tracking-wider hover:border-white transition"
              >
                Sắp về
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-3 gap-4">
            {[
              { name: "Charizard ex #199/165", img: "https://images.pokemontcg.io/sv3pt5/199_hires.png", slug: "charizard-ex-199-165-sv151" },
              { name: "Umbreon VMAX PSA 10", img: "https://images.pokemontcg.io/swsh7/215_hires.png", slug: "umbreon-vmax-215-203-psa-10" },
              { name: "Pikachu ex #238/191", img: "https://images.pokemontcg.io/sv8/238_hires.png", slug: "pikachu-ex-238-191-surging-sparks" }
            ].map((c) => (
              <Link key={c.slug} href={`/products/${c.slug}`} className="group block text-center">
                <div className="bg-neutral-900 border border-neutral-800 p-3 flex items-center justify-center aspect-[3/4]">
                  <img src={c.img} alt={c.name} className="max-h-full object-contain group-hover:scale-105 transition duration-300" />
                </div>
                <div className="text-xs text-neutral-300 mt-2 truncate">{c.name}</div>
              </Link>
            ))}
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
              className="py-4 px-5 border border-neutral-200 bg-[#FAFAFA] hover:border-black hover:bg-white transition text-center text-sm font-semibold text-black"
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products — 4-column clean grid */}
      <section className="max-w-[1280px] mx-auto px-4">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
          <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sản phẩm nổi bật</h2>
          <Link href="/products" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4">
            Xem tất cả
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => <div key={i} className="aspect-square bg-neutral-100 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* Sale / Flash Sale Section */}
      {activeSale && activeSale.items.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sản phẩm khuyến mãi</h2>
            <Link href="/flash-sale" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {activeSale.items.map((item) => (
              <div key={item.id} className="group flex flex-col">
                <div className="relative aspect-square bg-[#FAFAFA] border border-neutral-100 overflow-hidden">
                  <Link href={`/products/${item.productSlug}`} className="w-full h-full flex items-center justify-center p-5">
                    <img src={item.productImage || ""} alt={item.productName} className="max-h-full object-contain product-card-img" />
                  </Link>
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[11px] font-medium bg-black text-white">
                    -{item.discountPercent}%
                  </span>
                  <button
                    onClick={() => addToCart(item.variantId, 1)}
                    className="absolute bottom-2.5 left-2.5 right-2.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium py-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Thêm vào giỏ
                  </button>
                </div>
                <div className="pt-3">
                  <div className="text-[11px] text-neutral-500 truncate">{item.variantSummary}</div>
                  <Link href={`/products/${item.productSlug}`} className="text-[13px] font-medium text-black mt-1 line-clamp-2 hover:text-neutral-600">
                    {item.productName}
                  </Link>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-[14px] font-bold text-black">{formatVnd(item.salePrice)}</span>
                    <span className="text-xs text-neutral-400 line-through">{formatVnd(item.originalPrice)}</span>
                  </div>
                </div>
              </div>
            ))}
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
                className="border border-neutral-200 bg-[#FAFAFA] hover:border-black hover:bg-white p-4 flex flex-col items-center justify-center text-center transition"
              >
                {s.logoUrl ? (
                  <img src={s.logoUrl} alt={s.name} className="h-11 object-contain mb-2" />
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
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Sắp về</h2>
            <Link href="/products?preorder=true" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {preorders.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Best Selling */}
      {allNewest.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Bán chạy</h2>
            <Link href="/products?sortBy=best_selling" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-8">
            {allNewest.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Blog / News */}
      {posts.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-black">Tin tức</h2>
            <Link href="/blog" className="text-xs font-medium text-neutral-600 hover:text-black underline underline-offset-4">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group block">
                <div className="h-48 bg-[#FAFAFA] border border-neutral-100 flex items-center justify-center p-4 overflow-hidden">
                  <img src={post.featuredImageUrl || ""} alt={post.title} className="h-full object-contain product-card-img" />
                </div>
                <div className="pt-3">
                  <div className="text-[11px] text-neutral-500 uppercase">{post.category?.name}</div>
                  <h3 className="font-semibold text-sm text-black mt-1 line-clamp-2 group-hover:text-neutral-600">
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
