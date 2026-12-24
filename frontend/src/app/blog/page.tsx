"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Eye, Search } from "lucide-react";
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
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#C12B2B]" /> Góc chia sẻ &amp; Kinh nghiệm chơi thẻ
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">Cách nhận biết thẻ thật/giả, mẹo giữ thẻ đẹp và tin tức Set mới</p>
        </div>
        <div className="relative w-72">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm bài viết..."
            className="w-full pl-3.5 pr-9 py-2 rounded-xl border border-[#E5DFD5] bg-white text-xs"
          />
          <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCat("")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
            !selectedCat ? "bg-[#1C1917] text-white" : "bg-white border border-[#E5DFD5] text-stone-600"
          }`}
        >
          Tất cả
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(c.slug)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
              selectedCat === c.slug ? "bg-[#1C1917] text-white" : "bg-white border border-[#E5DFD5] text-stone-600"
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
            className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden hover:shadow-md transition flex flex-col"
          >
            <div className="h-48 bg-[#F4F1EA] p-4 flex items-center justify-center">
              <img src={post.featuredImageUrl || ""} alt={post.title} className="h-full object-contain" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-[11px] font-bold text-[#C12B2B] uppercase">{post.category?.name}</span>
              <h2 className="font-extrabold text-base text-stone-900 mt-1 line-clamp-2">{post.title}</h2>
              <p className="text-xs text-stone-600 mt-2 line-clamp-3 flex-1">{post.excerpt}</p>
              <div className="flex items-center justify-between text-[11px] text-stone-400 mt-4 pt-3 border-t border-stone-100">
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
