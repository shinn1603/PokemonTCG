"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Plus, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BLOG_STATUS_LABEL, formatDateTime } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

interface AdminBlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt?: string;
  content: string;
  featuredImageUrl?: string;
  category?: { id: number; slug: string; name: string };
  authorName: string;
  tagsCsv?: string;
  status: string;
  viewCount: number;
  publishedAt?: string;
}

interface AdminComment {
  id: number;
  postId: number;
  postTitle: string;
  userName: string;
  content: string;
  status: string;
  moderationNote?: string;
  createdAt: string;
}

interface BlogCategory {
  id: number;
  slug: string;
  name: string;
}

export default function BlogTab() {
  const { toast } = useApp();
  const [subTab, setSubTab] = useState<"posts" | "comments">("posts");
  const [posts, setPosts] = useState<AdminBlogPost[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [postForm, setPostForm] = useState({
    title: "", slug: "", excerpt: "", content: "", featuredImageUrl: "",
    categoryId: "", tagsCsv: "", status: "PUBLISHED"
  });

  const loadPosts = useCallback(() => {
    apiFetch<AdminBlogPost[]>("/api/v1/admin/blog/posts").then((r) => setPosts(r.data || [])).catch(() => {});
  }, []);

  const loadComments = useCallback(() => {
    apiFetch<AdminComment[]>("/api/v1/admin/blog/comments").then((r) => setComments(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadPosts();
    loadComments();
    apiFetch<BlogCategory[]>("/api/v1/blog/categories").then((r) => setCategories(r.data || [])).catch(() => {});
  }, [loadPosts, loadComments]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPostModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openCreate = () => {
    setEditingPostId(null);
    setPostForm({
      title: "", slug: "", excerpt: "", content: "",
      featuredImageUrl: "",
      categoryId: categories[0]?.id ? String(categories[0].id) : "", tagsCsv: "", status: "PUBLISHED"
    });
    setPostModalOpen(true);
  };

  const openEdit = (p: AdminBlogPost) => {
    setEditingPostId(p.id);
    setPostForm({
      title: p.title, slug: p.slug, excerpt: p.excerpt || "", content: p.content,
      featuredImageUrl: p.featuredImageUrl || "",
      categoryId: p.category?.id ? String(p.category.id) : "",
      tagsCsv: p.tagsCsv || "", status: p.status
    });
    setPostModalOpen(true);
  };

  const savePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...postForm,
        categoryId: postForm.categoryId ? Number(postForm.categoryId) : null
      };
      if (editingPostId) {
        await apiFetch(`/api/v1/admin/blog/posts/${editingPostId}`, { method: "PUT", body: JSON.stringify(payload) });
        toast("Đã cập nhật bài viết.");
      } else {
        await apiFetch("/api/v1/admin/blog/posts", { method: "POST", body: JSON.stringify(payload) });
        toast("Đã đăng bài viết mới.");
      }
      setPostModalOpen(false);
      loadPosts();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deletePost = async (p: AdminBlogPost) => {
    if (!confirm(`Xóa bài viết "${p.title}"?`)) return;
    try {
      await apiFetch(`/api/v1/admin/blog/posts/${p.id}`, { method: "DELETE" });
      toast("Đã xóa bài viết.");
      loadPosts();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const moderateComment = async (id: number, status: "APPROVED" | "HIDDEN") => {
    try {
      await apiFetch(`/api/v1/admin/blog/comments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, note: status === "APPROVED" ? "Đã duyệt" : "Đã ẩn" })
      });
      toast("Đã cập nhật trạng thái bình luận.");
      loadComments();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteComment = async (id: number) => {
    if (!confirm("Xóa vĩnh viễn bình luận này?")) return;
    try {
      await apiFetch(`/api/v1/admin/blog/comments/${id}`, { method: "DELETE" });
      toast("Đã xóa bình luận.");
      loadComments();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const pendingCount = comments.filter((c) => c.status === "PENDING").length;

  return (
    <div className="space-y-6 animate-tab-panel">
      <SlidingTabs
        tabs={[
          { id: "posts", label: `Bài viết (${posts.length})` },
          { id: "comments", label: `Duyệt bình luận (${comments.length}${pendingCount > 0 ? ` · ${pendingCount} chờ` : ""})` }
        ]}
        activeId={subTab}
        onChange={setSubTab}
        variant="pill"
      />

      {subTab === "posts" && (
        <div className="space-y-4 animate-tab-panel">
          <div className="flex justify-end">
            <button type="button" onClick={openCreate} className="px-4 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Đăng bài mới
            </button>
          </div>
          <div className="divide-y divide-neutral-200 border border-neutral-200 bg-white">
            {posts.map((p) => (
              <div key={p.id} className="p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-black">{p.title}</span>
                    <span className={`px-2 py-0.5 border text-[10px] font-medium ${p.status === "PUBLISHED" ? "border-black text-black" : "border-neutral-300 text-neutral-500 bg-neutral-100"}`}>
                      {BLOG_STATUS_LABEL[p.status] || p.status}
                    </span>
                  </div>
                  <div className="text-neutral-500 mt-0.5">{p.category?.name || "—"} · {p.authorName} · {p.viewCount} lượt xem</div>
                </div>
                <div className="flex gap-1.5">
                  {p.status === "PUBLISHED" && (
                    <Link href={`/blog/${p.slug}`} target="_blank" className="px-2.5 py-1 border border-neutral-300 hover:border-black inline-flex items-center gap-1 text-black">
                      Xem bài <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                  <button type="button" onClick={() => openEdit(p)} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer">Sửa</button>
                  <button type="button" onClick={() => deletePost(p)} className="px-2.5 py-1 border border-red-200 text-red-700 hover:border-red-600 cursor-pointer">Xóa</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "comments" && (
        <div className="divide-y divide-neutral-200 border border-neutral-200 bg-white animate-tab-panel">
          {comments.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">Chưa có bình luận nào.</div>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="p-4 flex flex-wrap justify-between items-start gap-3 text-xs">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-black">{c.userName}</span>
                    <span className="text-neutral-500">trên &ldquo;{c.postTitle}&rdquo;</span>
                    <span className={`px-2 py-0.5 border text-[10px] font-medium ${c.status === "PENDING" ? "border-black bg-black text-white" : c.status === "APPROVED" ? "border-neutral-400 text-black" : "border-neutral-200 text-neutral-400 bg-neutral-100"}`}>
                      {BLOG_STATUS_LABEL[c.status] || c.status}
                    </span>
                  </div>
                  <p className="text-neutral-800">{c.content}</p>
                  <div className="text-[11px] text-neutral-400">{formatDateTime(c.createdAt)}{c.moderationNote ? ` · ${c.moderationNote}` : ""}</div>
                </div>
                <div className="flex gap-1.5">
                  {c.status !== "APPROVED" && (
                    <button type="button" onClick={() => moderateComment(c.id, "APPROVED")} className="px-2.5 py-1 bg-black text-white cursor-pointer">Duyệt</button>
                  )}
                  {c.status !== "HIDDEN" && (
                    <button type="button" onClick={() => moderateComment(c.id, "HIDDEN")} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer">Ẩn</button>
                  )}
                  <button type="button" onClick={() => deleteComment(c.id)} className="px-2.5 py-1 border border-red-200 text-red-700 hover:border-red-600 cursor-pointer">Xóa</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {postModalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={savePost} className="animate-modal-in bg-white border border-neutral-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">{editingPostId ? "Sửa bài viết" : "Đăng bài viết mới"}</h3>
              <button type="button" onClick={() => setPostModalOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Tiêu đề *" value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="grid grid-cols-2 gap-2">
              <select value={postForm.categoryId} onChange={(e) => setPostForm({ ...postForm, categoryId: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white">
                <option value="">-- Chọn danh mục --</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={postForm.status} onChange={(e) => setPostForm({ ...postForm, status: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white">
                <option value="PUBLISHED">Đã xuất bản</option>
                <option value="DRAFT">Bản nháp</option>
              </select>
            </div>
            <input placeholder="URL ảnh đại diện" value={postForm.featuredImageUrl} onChange={(e) => setPostForm({ ...postForm, featuredImageUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <input placeholder="Tags (cách nhau dấu phẩy)" value={postForm.tagsCsv} onChange={(e) => setPostForm({ ...postForm, tagsCsv: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <input placeholder="Mô tả ngắn (excerpt)" value={postForm.excerpt} onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <textarea required rows={7} placeholder="Nội dung bài viết *" value={postForm.content} onChange={(e) => setPostForm({ ...postForm, content: e.target.value })} className="w-full p-3 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPostModalOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">{editingPostId ? "Lưu thay đổi" : "Đăng bài"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
