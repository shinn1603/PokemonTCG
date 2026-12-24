"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck, Flame, Layers, Award, Package, BookOpen } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BlogPostSummary, FlashSale, PageResponse, ProductSummary, TcgSet } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/context/AppContext";

export default function HomePage() {
  const { addToCart } = useApp();
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [preorders, setPreorders] = useState<ProductSummary[]>([]);
  const [sets, setSets] = useState<TcgSet[]>([]);
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?featured=true&size=8"),
      apiFetch<PageResponse<ProductSummary>>("/api/v1/catalog/products?preorder=true&size=4"),
      apiFetch<TcgSet[]>("/api/v1/catalog/sets"),
      apiFetch<FlashSale[]>("/api/v1/flash-sales"),
      apiFetch<BlogPostSummary[]>("/api/v1/blog/posts")
    ])
      .then(([featRes, preRes, setRes, fsRes, blogRes]) => {
        setFeatured(featRes.data.items || []);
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
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" /> Sàn Chuyên Biệt Pokémon TCG Chính Hãng EN / JP
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Săn Thẻ Hiếm <span className="text-amber-400">SIR & PSA 10</span> Chuẩn Collector
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-xl leading-relaxed">
              Kiểm định nguồn gốc 100%, giữ chỗ tồn kho tự động 15 phút chống bán trùng thẻ độc bản, đóng gói 4 lớp chống cong & tích điểm PokéPoint giảm giá đa tầng.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-600/30"
              >
                Khám phá Kho Thẻ <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products?productType=GRADED"
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm"
              >
                Xem Thẻ Graded PSA 10
              </Link>
              <Link
                href="/vouchers"
                className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
              >
                Nhận Voucher ngay
              </Link>
            </div>
          </div>

          {/* Showcase Cards */}
          <div className="grid grid-cols-3 gap-3 sm:gap-5 items-center">
            {[
              { name: "Charizard ex SIR", img: "https://images.pokemontcg.io/sv3pt5/199_hires.png", tag: "SV 151" },
              { name: "Umbreon VMAX PSA 10", img: "https://images.pokemontcg.io/swsh7/215_hires.png", tag: "PSA 10" },
              { name: "Pikachu ex SIR", img: "https://images.pokemontcg.io/sv8/238_hires.png", tag: "Surging Sparks" }
            ].map((c, idx) => (
              <Link
                key={idx}
                href="/products"
                className={`bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-2.5 text-center hover:-translate-y-2 transition ${
                  idx === 1 ? "scale-105 border-amber-400/60 shadow-2xl shadow-amber-500/20" : ""
                }`}
              >
                <img src={c.img} alt={c.name} className="w-full aspect-[3/4] object-contain rounded-lg" />
                <div className="mt-2 text-[11px] font-bold text-amber-300">{c.tag}</div>
                <div className="text-xs font-semibold truncate">{c.name}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Core TCG Categories */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { type: "SINGLE", title: "Thẻ Lẻ (Singles)", desc: "EN/JP • NM, LP, Holo, SIR", icon: Layers, bg: "from-blue-600 to-cyan-600" },
            { type: "SEALED", title: "Hộp Nguyên Seal", desc: "Booster Box, ETB, Packs", icon: Package, bg: "from-indigo-600 to-purple-600" },
            { type: "GRADED", title: "Thẻ Graded (Slab)", desc: "PSA 10, BGS, CGC có Cert", icon: Award, bg: "from-amber-500 to-orange-600" },
            { type: "ACCESSORY", title: "Phụ Kiện Collector", desc: "Sleeve, Toploader, Zip Binder", icon: ShieldCheck, bg: "from-emerald-600 to-teal-600" }
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.type}
                href={`/products?productType=${cat.type}`}
                className={`rounded-2xl p-5 text-white bg-gradient-to-br ${cat.bg} shadow-md hover:shadow-xl hover:-translate-y-1 transition`}
              >
                <Icon className="w-7 h-7 mb-3 opacity-90" />
                <div className="font-extrabold text-base">{cat.title}</div>
                <div className="text-xs text-white/85 mt-1">{cat.desc}</div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Active Flash Sale */}
      {activeSale && activeSale.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="rounded-3xl bg-gradient-to-r from-rose-600 via-red-600 to-orange-500 p-6 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <div className="flex items-center gap-2 text-amber-200 text-xs font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4" /> Flash Sale đang diễn ra
                </div>
                <h2 className="text-2xl font-black mt-0.5">{activeSale.name}</h2>
              </div>
              <Link
                href="/flash-sale"
                className="px-4 py-2 rounded-xl bg-white text-rose-600 font-bold text-xs hover:bg-rose-50"
              >
                Xem tất cả deal →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeSale.items.map((item) => {
                const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                return (
                  <div key={item.id} className="bg-white text-slate-900 rounded-2xl p-4 flex flex-col">
                    <Link href={`/products/${item.productSlug}`} className="relative flex justify-center h-40 mb-3">
                      <span className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
                        -{item.discountPercent}%
                      </span>
                      <img src={item.productImage || ""} alt={item.productName} className="h-full object-contain" />
                    </Link>
                    <Link href={`/products/${item.productSlug}`} className="font-bold text-sm line-clamp-2 hover:text-blue-600">
                      {item.productName}
                    </Link>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.variantSummary}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-base font-black text-rose-600">{formatVnd(item.salePrice)}</span>
                      <span className="text-xs text-slate-400 line-through">{formatVnd(item.originalPrice)}</span>
                    </div>
                    <div className="mt-2">
                      <div className="h-2 rounded-full bg-rose-100 overflow-hidden">
                        <div className="h-full bg-rose-500" style={{ width: `${Math.max(10, pct)}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                        <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                        <span>Tối đa {item.maxPerUser}/khách</span>
                      </div>
                    </div>
                    <button
                      onClick={() => addToCart(item.variantId, 1)}
                      className="mt-3 w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                    >
                      Săn deal ngay
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Sets Strip */}
      {sets.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-900">Khám phá theo Bộ mở rộng (Sets)</h2>
            <Link href="/products" className="text-sm font-semibold text-blue-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {sets.map((s) => (
              <Link
                key={s.id}
                href={`/products?setId=${s.id}`}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-400 hover:shadow-md transition"
              >
                {s.logoUrl ? (
                  <img src={s.logoUrl} alt={s.name} className="h-12 object-contain mb-2" />
                ) : (
                  <div className="font-black text-blue-600 text-lg mb-2">{s.code}</div>
                )}
                <div className="text-xs font-bold text-slate-800 line-clamp-1">{s.name}</div>
                <div className="text-[11px] text-slate-400">{s.series}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-500" /> Sản phẩm nổi bật & Chase Cards
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Chọn trực tiếp biến thể EN/JP, Condition NM/LP hoặc Slab PSA 10</p>
          </div>
          <Link href="/products" className="text-sm font-semibold text-blue-600 hover:underline">
            Xem kho thẻ →
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Pre-order Section */}
      {preorders.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="bg-indigo-50 border border-indigo-200 rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs font-bold uppercase text-indigo-600">Đặt trước Set mới</span>
                <h2 className="text-xl font-extrabold text-slate-900">Pre-order Đảm Bảo Suất Phát Hành</h2>
              </div>
              <Link href="/products?preorder=true" className="text-sm font-semibold text-indigo-700 hover:underline">
                Xem tất cả →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {preorders.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Blog Preview */}
      {posts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" /> Cẩm nang Collector & Phân biệt Thật/Giả
            </h2>
            <Link href="/blog" className="text-sm font-semibold text-blue-600 hover:underline">
              Đọc tất cả bài viết →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition flex flex-col"
              >
                <div className="h-44 bg-slate-100 flex items-center justify-center p-4">
                  <img src={post.featuredImageUrl || ""} alt={post.title} className="h-full object-contain" />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <span className="text-[11px] font-bold text-blue-600 uppercase">{post.category?.name}</span>
                  <h3 className="font-bold text-slate-900 text-sm mt-1 line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 flex-1">{post.excerpt}</p>
                  <div className="text-[11px] text-slate-400 mt-3">{post.viewCount} lượt xem</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
