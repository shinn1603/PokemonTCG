"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Layers, Award, Package, ShieldCheck, BookOpen } from "lucide-react";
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
    <div className="space-y-14 pb-10">
      {/* Warm Obsidian Hero */}
      <section className="bg-[#181615] text-stone-100 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background:
              "radial-gradient(circle at 75% 30%, rgba(217, 155, 22, 0.25), transparent 52%), radial-gradient(circle at 20% 80%, rgba(193, 43, 43, 0.22), transparent 50%)"
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 py-14 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-medium">
              Thẻ Pokémon chính hãng Anh / Nhật
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.14] text-white">
              Thẻ lẻ chuẩn độ mới, hộp nguyên seal &amp; <span className="text-amber-300">Slab PSA 10</span>
            </h1>
            <p className="text-stone-300 text-sm sm:text-base max-w-lg leading-relaxed">
              Mọi lá bài đều được kiểm tra kỹ mặt trước, góc cạnh và bọc sleeve + toploader trước khi gửi. Thẻ hiếm được giữ chỗ 15 phút khi thanh toán để tránh trùng đơn.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="px-6 py-3 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold text-sm flex items-center gap-2 transition"
              >
                Xem tất cả thẻ <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products?productType=GRADED"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-stone-100 font-semibold text-sm transition"
              >
                Xem thẻ PSA / CGC
              </Link>
              <Link
                href="/vouchers"
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm transition"
              >
                Lấy mã giảm giá
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-5 items-center">
            {[
              { name: "Charizard ex SIR", img: "https://images.pokemontcg.io/sv3pt5/199_hires.png", tag: "Set 151", slug: "charizard-ex-199-165-sv151" },
              { name: "Umbreon VMAX", img: "https://images.pokemontcg.io/swsh7/215_hires.png", tag: "PSA 10", slug: "umbreon-vmax-215-203-psa-10" },
              { name: "Pikachu ex SIR", img: "https://images.pokemontcg.io/sv8/238_hires.png", tag: "Surging Sparks", slug: "pikachu-ex-238-191-surging-sparks" }
            ].map((c, idx) => (
              <Link
                key={idx}
                href={`/products/${c.slug}`}
                className={`bg-white/[0.06] backdrop-blur border rounded-2xl p-2.5 text-center hover:-translate-y-1.5 transition ${
                  idx === 1 ? "scale-105 border-amber-400/50 shadow-2xl" : "border-white/10"
                }`}
              >
                <img src={c.img} alt={c.name} className="w-full aspect-[3/4] object-contain rounded-lg" />
                <div className="mt-2 text-[11px] font-bold text-amber-300">{c.tag}</div>
                <div className="text-xs font-medium text-stone-200 truncate">{c.name}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Clean Category Cards */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { type: "SINGLE", title: "Thẻ lẻ (Singles)", desc: "Bản Anh & Nhật • NM, LP, SIR", icon: Layers, iconStyle: "bg-red-50 text-[#C12B2B]" },
            { type: "SEALED", title: "Hộp nguyên seal", desc: "Booster Box, ETB, Pack lẻ", icon: Package, iconStyle: "bg-stone-100 text-stone-800" },
            { type: "GRADED", title: "Thẻ PSA / CGC", desc: "Chấm điểm sẵn, tra mã Cert", icon: Award, iconStyle: "bg-amber-50 text-amber-700" },
            { type: "ACCESSORY", title: "Phụ kiện giữ thẻ", desc: "Sleeve, Toploader, Zip Binder", icon: ShieldCheck, iconStyle: "bg-emerald-50 text-emerald-700" }
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.type}
                href={`/products?productType=${cat.type}`}
                className="bg-white border border-[#E7E2D8] rounded-2xl p-5 hover:border-stone-400 hover:shadow-md transition flex flex-col gap-3"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${cat.iconStyle}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-stone-900 text-sm sm:text-base">{cat.title}</div>
                  <div className="text-xs text-stone-500 mt-0.5">{cat.desc}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Flash Sale — Deep Crimson & Warm Gold */}
      {activeSale && activeSale.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#2B1215] via-[#3D1519] to-[#1F1716] p-6 sm:p-7 text-white border border-[#5A2328]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4" /> Deal giờ vàng
                </div>
                <h2 className="text-2xl font-black mt-0.5 text-white">{activeSale.name}</h2>
              </div>
              <Link
                href="/flash-sale"
                className="px-4 py-2 rounded-xl bg-amber-400 text-stone-950 font-bold text-xs hover:bg-amber-300 transition"
              >
                Xem tất cả deal →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeSale.items.map((item) => {
                const pct = Math.min(100, Math.round((item.soldCount / Math.max(1, item.totalQuota)) * 100));
                return (
                  <div key={item.id} className="bg-white text-stone-900 rounded-2xl p-4 flex flex-col border border-stone-200/80">
                    <Link href={`/products/${item.productSlug}`} className="relative flex justify-center h-40 mb-3 bg-[#F7F5F0] rounded-xl p-2">
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#C12B2B] text-white text-[10px] font-bold">
                        -{item.discountPercent}%
                      </span>
                      <img src={item.productImage || ""} alt={item.productName} className="h-full object-contain" />
                    </Link>
                    <Link href={`/products/${item.productSlug}`} className="font-bold text-sm line-clamp-2 hover:text-[#C12B2B]">
                      {item.productName}
                    </Link>
                    <div className="text-[11px] text-stone-500 mt-0.5">{item.variantSummary}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-base font-black text-[#C12B2B]">{formatVnd(item.salePrice)}</span>
                      <span className="text-xs text-stone-400 line-through">{formatVnd(item.originalPrice)}</span>
                    </div>
                    <div className="mt-2.5">
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div className="h-full bg-[#C12B2B]" style={{ width: `${Math.max(10, pct)}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-stone-500 mt-1">
                        <span>Đã bán {item.soldCount}/{item.totalQuota}</span>
                        <span>Tối đa {item.maxPerUser}/người</span>
                      </div>
                    </div>
                    <button
                      onClick={() => addToCart(item.variantId, 1)}
                      className="mt-3 w-full py-2 rounded-xl bg-[#1C1917] hover:bg-[#C12B2B] text-white font-semibold text-xs transition"
                    >
                      Mua giá ưu đãi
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
            <h2 className="text-xl font-extrabold text-stone-900">Chọn theo Set bài</h2>
            <Link href="/products" className="text-sm font-semibold text-[#C12B2B] hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {sets.map((s) => (
              <Link
                key={s.id}
                href={`/products?setId=${s.id}`}
                className="bg-white border border-[#E7E2D8] rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-stone-400 hover:shadow-sm transition"
              >
                {s.logoUrl ? (
                  <img src={s.logoUrl} alt={s.name} className="h-12 object-contain mb-2" />
                ) : (
                  <div className="font-black text-stone-800 text-lg mb-2">{s.code}</div>
                )}
                <div className="text-xs font-bold text-stone-800 line-clamp-1">{s.name}</div>
                <div className="text-[11px] text-stone-400">{s.series}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-extrabold text-stone-900">Thẻ đang được tìm nhiều</h2>
            <p className="text-xs text-stone-500 mt-0.5">Bấm vào từng thẻ để chọn bản Anh/Nhật hoặc độ mới NM / LP</p>
          </div>
          <Link href="/products" className="text-sm font-semibold text-[#C12B2B] hover:underline">
            Xem hết →
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-stone-200/70 animate-pulse" />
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
          <div className="bg-[#EFECE4] border border-[#E2DCCE] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs font-bold uppercase text-[#9A6700]">Sắp về hàng</span>
                <h2 className="text-xl font-extrabold text-stone-900">Đặt trước Set mới (Pre-order)</h2>
              </div>
              <Link href="/products?preorder=true" className="text-sm font-semibold text-[#C12B2B] hover:underline">
                Xem thêm →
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
            <h2 className="text-xl font-extrabold text-stone-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#C12B2B]" /> Góc chia sẻ &amp; Kinh nghiệm chơi thẻ
            </h2>
            <Link href="/blog" className="text-sm font-semibold text-[#C12B2B] hover:underline">
              Xem tất cả bài viết →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden hover:shadow-md transition flex flex-col"
              >
                <div className="h-44 bg-[#F4F1EA] flex items-center justify-center p-4">
                  <img src={post.featuredImageUrl || ""} alt={post.title} className="h-full object-contain" />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <span className="text-[11px] font-bold text-[#C12B2B] uppercase">{post.category?.name}</span>
                  <h3 className="font-bold text-stone-900 text-sm mt-1 line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-stone-500 mt-2 line-clamp-2 flex-1">{post.excerpt}</p>
                  <div className="text-[11px] text-stone-400 mt-3">{post.viewCount} lượt đọc</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
