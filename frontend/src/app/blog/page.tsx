"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BlogPostSummary } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function BlogListPage() {
  const [categories, setCategories] = useState<{ id: number; slug: string; name: string }[]>([]);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [selectedCat, setSelectedCat] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    apiFetch<{ id: number; slug: string; name: string }[]>("/api/v1/blog/categories")
      .then((r) => setCategories(r.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCat) params.set("category", selectedCat);
    if (q.trim()) params.set("q", q.trim());
    apiFetch<BlogPostSummary[]>(`/api/v1/blog/posts?${params.toString()}`)
      .then((r) => setPosts(r.data || []))
      .catch(() => {});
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
            className="w-full pl-3 pr-9 py-2 border border-neutral-300 bg-white focus:border-black focus:outline-none text-xs"
          />
          <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCat("")}
          className={`px-3.5 py-1.5 text-xs font-medium border ${
            !selectedCat ? "bg-black text-white border-black" : "bg-white border-neutral-200 text-neutral-700 hover:border-black"
          }`}
        >
          Tất cả
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(c.slug)}
            className={`px-3.5 py-1.5 text-xs font-medium border ${
              selectedCat === c.slug ? "bg-black text-white border-black" : "bg-white border-neutral-200 text-neutral-700 hover:border-black"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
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
    </div>
  );
}
