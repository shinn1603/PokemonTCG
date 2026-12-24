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
    return <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-500">Đang tải bài viết...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">
      <article className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold">{post.category?.name}</span>
          <span>• {post.authorName}</span>
          <span>• {formatDateTime(post.publishedAt)}</span>
          <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.viewCount} lượt xem</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">{post.title}</h1>
        {post.excerpt && <p className="text-sm text-slate-600 italic border-l-4 border-blue-500 pl-4">{post.excerpt}</p>}

        {post.featuredImageUrl && (
          <div className="bg-slate-50 rounded-2xl p-6 flex justify-center">
            <img src={post.featuredImageUrl} alt={post.title} className="max-h-80 object-contain" />
          </div>
        )}

        <div className="prose prose-slate max-w-none text-sm leading-7 whitespace-pre-line text-slate-800">
          {post.content}
        </div>

        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
            {post.tags.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>

      {/* Related Products inside Blog for SEO Conversion */}
      {post.relatedProducts?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold">Sản phẩm liên quan trong bài viết</h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {post.relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Comments with Pre/Post Moderation */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
        <h2 className="font-extrabold text-lg flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" /> Thảo luận ({post.comments.length})
        </h2>

        {user ? (
          <form onSubmit={submitComment} className="space-y-3">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="Chia sẻ kinh nghiệm chơi / sưu tầm thẻ Pokémon của bạn... (Tài khoản mới hoặc bình luận chứa link sẽ qua kiểm duyệt)"
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
            >
              {sending ? "Đang gửi..." : "Gửi bình luận"}
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-600">
            Vui lòng <Link href="/login" className="text-blue-600 font-bold underline">đăng nhập</Link> để tham gia bình luận.
          </div>
        )}

        <div className="space-y-3">
          {post.comments.map((c) => (
            <div key={c.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-slate-900">{c.userName}</span>
                <span className="text-slate-400">{formatDateTime(c.createdAt)}</span>
              </div>
              <p className="text-sm text-slate-700">{c.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
