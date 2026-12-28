"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BlogPostSummary } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import SlidingTabs from "@/components/SlidingTabs";

function BlogListContent() {
  const sp = useSearchParams();
  const [categories, setCategories] = useState<{ id: number; slug: string; name: string }[]>([]);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [selectedCat, setSelectedCat] = useState("");
  const [q, setQ] = useState(sp.get("q") || "");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Tin tức & Hướng dẫn | PokéVault Store";
    apiFetch<{ id: number; slug: string; name: string }[]>("/api/v1/blog/categories")
      .then((r) => setCategories(r.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setQ(sp.get("q") || "");
  }, [sp]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCat) params.set("category", selectedCat);
    if (q.trim()) params.set("q", q.trim());
    setLoading(true);
    apiFetch<BlogPostSummary[]>(`/api/v1/blog/posts?${params.toString()}`)
      .then((r) => setPosts(r.data || []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [selectedCat, q]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Tin tức</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-black">Tin tức &amp; Hướng dẫn</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Thông tin bộ mở rộng mới, phân loại thẻ và hướng dẫn bảo quản.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm kiếm bài viết..."
            className="w-full pl-3 pr-14 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none text-xs"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Xóa từ khóa"
              className="absolute right-8 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
        </div>
      </div>

      <SlidingTabs
        tabs={[
          { id: "", label: "Tất cả" },
          ...categories.map((c) => ({ id: c.slug, label: c.name }))
        ]}
        activeId={selectedCat}
        onChange={setSelectedCat}
        variant="pill"
      />

      {loading ? (
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border border-neutral-200 bg-white p-4 space-y-3">
              <div className="h-44 bg-neutral-100 animate-pulse" />
              <div className="h-3 w-1/3 bg-neutral-100 animate-pulse" />
              <div className="h-4 w-5/6 bg-neutral-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="border border-neutral-200 bg-white py-14 px-6 text-center space-y-3">
          <p className="text-sm text-neutral-600">
            Không tìm thấy bài viết phù hợp{q.trim() ? ` cho "${q.trim()}"` : ""}.
          </p>
          {(q || selectedCat) && (
            <button
              type="button"
              onClick={() => { setQ(""); setSelectedCat(""); }}
              className="px-4 py-2 bg-black text-white text-xs font-medium cursor-pointer"
            >
              Xem tất cả bài viết
            </button>
          )}
        </div>
      ) : (
        <div key={`${selectedCat}-${q}`} className="grid md:grid-cols-3 gap-6 animate-tab-panel">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group bg-white border border-neutral-200 hover:border-black transition-colors flex flex-col"
            >
              <div className="h-48 bg-[#FAFAFA] border-b border-neutral-100 p-4 flex items-center justify-center overflow-hidden">
                <img src={post.featuredImageUrl || ""} alt={post.title} className="max-h-full max-w-full object-contain product-card-img" />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wide">{post.category?.name}</span>
                <h2 className="font-semibold text-sm text-black mt-1.5 line-clamp-2 group-hover:text-[#5C5C5C] leading-snug">
                  {post.title}
                </h2>
                <p className="text-xs text-neutral-600 mt-2 line-clamp-3 flex-1 leading-relaxed">{post.excerpt}</p>
                <div className="flex items-center justify-between text-[11px] text-neutral-400 mt-4 pt-3 border-t border-neutral-100">
                  <span>{formatDateTime(post.publishedAt)}</span>
                  <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.viewCount}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BlogListPage() {
  return (
    <Suspense fallback={<div className="max-w-[1280px] mx-auto p-8 text-xs text-neutral-500">Đang tải...</div>}>
      <BlogListContent />
    </Suspense>
  );
}
