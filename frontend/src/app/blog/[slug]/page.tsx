"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Eye, MessageSquare } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BlogPostDetail } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/context/AppContext";

export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, toast } = useApp();
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  const load = () => {
    if (!slug) return;
    apiFetch<BlogPostDetail>(`/api/v1/blog/posts/${slug}`)
      .then((r) => setPost(r.data))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [slug]);

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    try {
      const res = await apiFetch(`/api/v1/blog/posts/${slug}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: comment.trim() })
      });
      toast(res.message);
      setComment("");
      load();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setSending(false);
    }
  };

  if (!post) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-center text-stone-500">Đang tải bài viết...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">
      <article className="bg-white rounded-3xl border border-[#E7E2D8] p-6 sm:p-10 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
          <span className="px-2.5 py-1 rounded-full bg-red-50 text-[#C12B2B] font-bold">{post.category?.name}</span>
          <span>• {post.authorName}</span>
          <span>• {formatDateTime(post.publishedAt)}</span>
          <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.viewCount} lượt đọc</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-stone-900 leading-tight">{post.title}</h1>
        {post.excerpt && <p className="text-sm text-stone-600 italic border-l-4 border-[#C12B2B] pl-4">{post.excerpt}</p>}

        {post.featuredImageUrl && (
          <div className="bg-[#F4F1EA] rounded-2xl p-6 flex justify-center">
            <img src={post.featuredImageUrl} alt={post.title} className="max-h-80 object-contain" />
          </div>
        )}

        <div className="text-sm leading-7 whitespace-pre-line text-stone-800">{post.content}</div>

        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-4 border-t border-stone-100">
            {post.tags.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] text-stone-600 text-xs font-medium">
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>

      {post.relatedProducts?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-stone-900">Sản phẩm nhắc đến trong bài</h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {post.relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-white rounded-3xl border border-[#E7E2D8] p-6 sm:p-8 space-y-5">
        <h2 className="font-extrabold text-lg text-stone-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#C12B2B]" /> Bình luận ({post.comments.length})
        </h2>

        {user ? (
          <form onSubmit={submitComment} className="space-y-3">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="Viết bình luận của bạn..."
              className="w-full p-3.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] text-sm"
            />
            <button
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#C12B2B] text-white font-bold text-xs transition"
            >
              {sending ? "Đang gửi..." : "Gửi bình luận"}
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-[#F7F5F0] text-xs text-stone-600">
            <Link href="/login" className="text-[#C12B2B] font-bold underline">Đăng nhập</Link> để để lại bình luận nhé.
          </div>
        )}

        <div className="space-y-3">
          {post.comments.map((c) => (
            <div key={c.id} className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-100">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-stone-900">{c.userName}</span>
                <span className="text-stone-400">{formatDateTime(c.createdAt)}</span>
              </div>
              <p className="text-sm text-stone-700">{c.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
