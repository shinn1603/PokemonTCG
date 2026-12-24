"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Eye } from "lucide-react";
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
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs text-neutral-500">Đang tải bài viết...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <Link href="/blog" className="hover:text-black">Tin tức</Link>
        <span className="mx-2">/</span>
        <span className="text-black">{post.title}</span>
      </div>

      <article className="space-y-6">
        <div className="space-y-3 border-b border-neutral-200 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500">
            <span className="font-medium text-black uppercase">{post.category?.name}</span>
            <span>·</span>
            <span>{post.authorName}</span>
            <span>·</span>
            <span>{formatDateTime(post.publishedAt)}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.viewCount}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold text-black leading-snug">{post.title}</h1>
          {post.excerpt && (
            <p className="text-sm text-neutral-600 border-l-2 border-black pl-4 leading-relaxed">{post.excerpt}</p>
          )}
        </div>

        {post.featuredImageUrl && (
          <div className="bg-[#FAFAFA] border border-neutral-200 p-8 flex justify-center">
            <img src={post.featuredImageUrl} alt={post.title} className="max-h-80 object-contain" />
          </div>
        )}

        <div className="text-sm leading-7 whitespace-pre-line text-neutral-800">{post.content}</div>

        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-5 border-t border-neutral-200">
            {post.tags.map((t) => (
              <span key={t} className="px-2.5 py-1 bg-[#FAFAFA] border border-neutral-200 text-neutral-600 text-xs">
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>

      {post.relatedProducts?.length > 0 && (
        <section className="space-y-4 pt-8 border-t border-neutral-200">
          <h2 className="text-base font-semibold uppercase tracking-wide text-black">Sản phẩm liên quan</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {post.relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="pt-8 border-t border-neutral-200 space-y-5">
        <h2 className="text-base font-semibold uppercase tracking-wide text-black">
          Bình luận ({post.comments.length})
        </h2>

        {user ? (
          <form onSubmit={submitComment} className="space-y-3">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="Nhập bình luận..."
              className="w-full p-3 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
            />
            <button
              disabled={sending}
              className="px-5 py-2.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide"
            >
              {sending ? "Đang gửi..." : "Gửi bình luận"}
            </button>
          </form>
        ) : (
          <div className="p-4 bg-[#FAFAFA] border border-neutral-200 text-xs text-neutral-600">
            <Link href="/login" className="text-black font-medium underline">Đăng nhập</Link> để bình luận bài viết.
          </div>
        )}

        <div className="divide-y divide-neutral-200 border-t border-neutral-200">
          {post.comments.map((c) => (
            <div key={c.id} className="py-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-black">{c.userName}</span>
                <span className="text-neutral-400">{formatDateTime(c.createdAt)}</span>
              </div>
              <p className="text-sm text-neutral-700">{c.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
