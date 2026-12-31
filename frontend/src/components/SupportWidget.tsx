"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageSquare, Send, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductSummary, SupportFaq } from "@/lib/types";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";

interface BotMsg {
  role: "user" | "bot";
  text: string;
  products?: ProductSummary[];
  escalate?: boolean;
}

interface LiveMsg {
  id: number;
  senderName: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

const SUPPORT_TABS: TabOption<"ai" | "live">[] = [
  { id: "ai", label: "Tra cứu nhanh" },
  { id: "live", label: "Chat nhân viên" }
];

export default function SupportWidget() {
  const { user, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ai" | "live">("ai");
  const [quickPrompts, setQuickPrompts] = useState<string[]>([]);

  useEffect(() => {
    apiFetch<SupportFaq[]>("/api/v1/storefront/faqs")
      .then((res) => {
        const prompts = (res.data || [])
          .filter((f) => f.showAsQuickPrompt)
          .map((f) => f.question);
        setQuickPrompts(prompts);
      })
      .catch(() => {});
  }, []);

  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<BotMsg[]>([
    { role: "bot", text: "Nhập tên sản phẩm, tầm giá hoặc câu hỏi về giao hàng / đổi trả." }
  ]);

  const [roomId, setRoomId] = useState<number | null>(null);
  const [liveMessages, setLiveMessages] = useState<LiveMsg[]>([]);
  const [liveInput, setLiveInput] = useState("");

  const aiEndRef = useRef<HTMLDivElement>(null);
  const liveEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open && tab === "ai") {
      aiEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [aiMessages, aiLoading, open, tab]);

  useEffect(() => {
    if (open && tab === "live") {
      liveEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [liveMessages, open, tab]);

  useEffect(() => {
    if (!open || tab !== "live" || !user) return;
    let active = true;
    const loadRoom = async () => {
      try {
        const roomRes = await apiFetch<{ id: number }>("/api/v1/support/room");
        if (!active) return;
        setRoomId(roomRes.data.id);
        const msgRes = await apiFetch<LiveMsg[]>(`/api/v1/support/rooms/${roomRes.data.id}/messages`);
        if (active) setLiveMessages(msgRes.data || []);
      } catch {}
    };
    loadRoom();
    const interval = setInterval(loadRoom, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [open, tab, user]);

  const askBot = async (text: string) => {
    if (!text.trim() || aiLoading) return;
    const cleaned = text.trim();
    setAiMessages((prev) => [...prev, { role: "user", text: cleaned }]);
    setAiInput("");
    setAiLoading(true);
    try {
      const res = await apiFetch<{ reply: string; suggestedProducts: ProductSummary[]; escalateToHuman: boolean }>(
        "/api/v1/support/chatbot",
        { method: "POST", body: JSON.stringify({ message: cleaned }) }
      );
      setAiMessages((prev) => [
        ...prev,
        { role: "bot", text: res.data.reply, products: res.data.suggestedProducts, escalate: res.data.escalateToHuman }
      ]);
    } catch {
      setAiMessages((prev) => [...prev, { role: "bot", text: "Không kết nối được máy chủ." }]);
    } finally {
      setAiLoading(false);
    }
  };

  const sendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    await askBot(aiInput);
  };

  const sendLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId || !liveInput.trim()) return;
    try {
      const res = await apiFetch<LiveMsg>(`/api/v1/support/rooms/${roomId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: liveInput.trim() })
      });
      setLiveMessages((prev) => [...prev, res.data]);
      setLiveInput("");
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const currentLoginUrl =
    typeof window !== "undefined"
      ? `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
      : "/login";

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="w-12 h-12 rounded-full bg-black text-white shadow-lg hover:bg-neutral-800 active:scale-95 flex items-center justify-center transition-[background-color,transform] duration-200 cursor-pointer"
          title="Hỗ trợ trực tuyến"
          aria-label="Mở hộp thoại hỗ trợ"
        >
          <MessageSquare className="w-5 h-5" />
        </button>
      ) : (
        <div className="animate-modal-in w-[360px] max-w-[calc(100vw-2rem)] h-[480px] max-h-[82vh] bg-white border border-neutral-200 shadow-2xl flex flex-col">
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between text-xs font-semibold">
            <span>Hỗ trợ trực tuyến</span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Đóng hỗ trợ"
              className="text-neutral-400 hover:text-white transition-colors duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 pt-2.5 bg-white">
            <SlidingTabs
              tabs={SUPPORT_TABS}
              activeId={tab}
              onChange={setTab}
              variant="underline"
            />
          </div>

          {tab === "ai" ? (
            <div key="ai" className="flex-1 flex flex-col min-h-0 animate-tab-panel">
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#FAFAFA]">
                {aiMessages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[88%] px-3 py-2 text-xs whitespace-pre-line leading-relaxed ${
                        m.role === "user" ? "bg-black text-white" : "bg-white border border-neutral-200 text-neutral-800"
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.products && m.products.length > 0 && (
                      <div className="mt-2 w-full space-y-1.5">
                        {m.products.map((p) => (
                          <Link
                            key={p.id}
                            href={`/products/${p.slug}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 p-2 bg-white border border-neutral-200 hover:border-black transition-colors duration-150 cursor-pointer"
                          >
                            <img src={p.baseImageUrl || ""} alt={p.name} className="w-9 h-11 object-contain" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium truncate text-black">{p.name}</div>
                              <div className="text-xs font-bold text-black">{formatVnd(p.minPrice)}</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                    {m.escalate && (
                      <button
                        type="button"
                        onClick={() => setTab("live")}
                        className="mt-2 text-xs font-medium px-3 py-1.5 bg-black text-white hover:bg-neutral-800 cursor-pointer transition-colors duration-150"
                      >
                        Chuyển sang chat nhân viên
                      </button>
                    )}
                  </div>
                ))}
                {aiMessages.length <= 1 && quickPrompts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {quickPrompts.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => askBot(q)}
                        className="px-2.5 py-1 bg-white border border-neutral-300 hover:border-black text-[11px] text-neutral-800 cursor-pointer transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                {aiLoading && <div className="text-xs text-neutral-400">Đang tìm...</div>}
                <div ref={aiEndRef} />
              </div>
              <form onSubmit={sendAi} className="p-2 border-t border-neutral-200 bg-white flex gap-2">
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Nhập nội dung..."
                  className="flex-1 text-xs px-3 py-2 border border-neutral-300 focus:border-black transition-colors duration-150"
                />
                <button
                  disabled={aiLoading}
                  className="px-3 bg-black text-white hover:bg-neutral-800 active:scale-95 disabled:opacity-50 transition-[background-color,transform] duration-150 cursor-pointer"
                  aria-label="Gửi"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : !user ? (
            <div key="live-guest" className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3 bg-[#FAFAFA] animate-tab-panel">
              <p className="text-xs text-neutral-600">Đăng nhập để chat với nhân viên cửa hàng.</p>
              <Link href={currentLoginUrl} onClick={() => setOpen(false)} className="px-4 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium transition-colors duration-150">
                Đăng nhập
              </Link>
            </div>
          ) : (
            <div key="live-user" className="flex-1 flex flex-col min-h-0 animate-tab-panel">
              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFAFA]">
                {liveMessages.length === 0 ? (
                  <div className="text-xs text-neutral-400 text-center py-8">Gửi tin nhắn để bắt đầu trao đổi với CSKH.</div>
                ) : (
                  liveMessages.map((m) => {
                    const mine = m.senderRole === "CUSTOMER";
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                        <span className="text-[10px] text-neutral-400 mb-0.5">
                          {m.senderName} · {formatDateTime(m.createdAt)}
                        </span>
                        <div className={`max-w-[85%] px-3 py-2 text-xs ${mine ? "bg-black text-white" : "bg-white border border-neutral-200 text-neutral-800"}`}>
                          {m.content}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={liveEndRef} />
              </div>
              <form onSubmit={sendLive} className="p-2 border-t border-neutral-200 bg-white flex gap-2">
                <input
                  value={liveInput}
                  onChange={(e) => setLiveInput(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 text-xs px-3 py-2 border border-neutral-300 focus:border-black transition-colors duration-150"
                />
                <button className="px-3 bg-black text-white hover:bg-neutral-800 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer" aria-label="Gửi">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
