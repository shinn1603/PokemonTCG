"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Sparkles, Send, X, Headphones } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductSummary } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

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

export default function SupportWidget() {
  const { user, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ai" | "live">("ai");

  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<BotMsg[]>([
    {
      role: "bot",
      text: "Chào bạn! Bạn cần tìm thẻ nào (VD: \"Charizard\", \"hộp dưới 2 triệu\") hay hỏi về độ mới NM/LP, phí ship cứ nhắn mình nha."
    }
  ]);

  const [roomId, setRoomId] = useState<number | null>(null);
  const [liveMessages, setLiveMessages] = useState<LiveMsg[]>([]);
  const [liveInput, setLiveInput] = useState("");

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

  const sendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    const text = aiInput.trim();
    setAiMessages((prev) => [...prev, { role: "user", text }]);
    setAiInput("");
    setAiLoading(true);
    try {
      const res = await apiFetch<{ reply: string; suggestedProducts: ProductSummary[]; escalateToHuman: boolean }>(
        "/api/v1/support/chatbot",
        { method: "POST", body: JSON.stringify({ message: text }) }
      );
      setAiMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: res.data.reply,
          products: res.data.suggestedProducts,
          escalate: res.data.escalateToHuman
        }
      ]);
    } catch {
      setAiMessages((prev) => [...prev, { role: "bot", text: "Hiện không kết nối được máy chủ, bạn thử lại sau chút nhé." }]);
    } finally {
      setAiLoading(false);
    }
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

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#1C1917] text-white font-semibold shadow-xl hover:bg-[#C12B2B] transition"
        >
          <MessageCircle className="w-4 h-4 text-amber-300" />
          <span className="text-sm">Hỗ trợ & Tìm thẻ</span>
        </button>
      ) : (
        <div className="w-[360px] max-w-[92vw] h-[500px] bg-white rounded-2xl shadow-2xl border border-[#E5DFD5] flex flex-col overflow-hidden">
          <div className="bg-[#1C1917] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {tab === "ai" ? <Sparkles className="w-4 h-4 text-amber-400" /> : <Headphones className="w-4 h-4 text-emerald-400" />}
              <div>
                <div className="text-sm font-bold">{tab === "ai" ? "Hỏi đáp nhanh" : "Nhắn trực tiếp với shop"}</div>
                <div className="text-[11px] text-stone-400">PokéVault hỗ trợ mỗi ngày</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-stone-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 border-b border-[#E7E2D8] text-xs font-semibold">
            <button
              onClick={() => setTab("ai")}
              className={`py-2.5 ${tab === "ai" ? "text-[#C12B2B] border-b-2 border-[#C12B2B] bg-[#FDF2F2]/60" : "text-stone-500"}`}
            >
              Tìm thẻ nhanh
            </button>
            <button
              onClick={() => setTab("live")}
              className={`py-2.5 ${tab === "live" ? "text-[#C12B2B] border-b-2 border-[#C12B2B] bg-[#FDF2F2]/60" : "text-stone-500"}`}
            >
              Nhắn với shop
            </button>
          </div>

          {tab === "ai" ? (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#F7F5F0]">
                {aiMessages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                        m.role === "user"
                          ? "bg-[#1C1917] text-white rounded-br-sm"
                          : "bg-white border border-[#E7E2D8] text-stone-800 rounded-bl-sm"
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
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#E7E2D8] hover:border-[#C12B2B]"
                          >
                            <img src={p.baseImageUrl || ""} alt={p.name} className="w-10 h-12 object-contain" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate text-stone-900">{p.name}</div>
                              <div className="text-xs font-bold text-[#C12B2B]">{formatVnd(p.minPrice)}</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                    {m.escalate && (
                      <button
                        onClick={() => setTab("live")}
                        className="mt-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#C12B2B] text-white hover:bg-[#9E1F1F]"
                      >
                        Nhắn trực tiếp nhân viên →
                      </button>
                    )}
                  </div>
                ))}
                {aiLoading && <div className="text-xs text-stone-400">Đang kiểm tra kho...</div>}
              </div>
              <form onSubmit={sendAi} className="p-2.5 border-t border-[#E7E2D8] bg-white flex gap-2">
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Gõ tên thẻ, tầm tiền hoặc câu hỏi..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-[#E5DFD5] focus:outline-none focus:border-[#C12B2B]"
                />
                <button className="p-2 rounded-xl bg-[#1C1917] text-white hover:bg-[#C12B2B]">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : !user ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3 bg-[#F7F5F0]">
              <Headphones className="w-9 h-9 text-stone-400" />
              <p className="text-sm text-stone-600">Đăng nhập để nhắn trực tiếp với shop và xem lại tin nhắn cũ nhé.</p>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#C12B2B] text-white text-xs font-semibold"
              >
                Đăng nhập
              </Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F7F5F0]">
                {liveMessages.length === 0 && (
                  <div className="text-center text-xs text-stone-400 py-8">
                    Chào {user.fullName}, bạn cần shop kiểm tra đơn hay tìm mẫu nào cứ nhắn ở đây nhé.
                  </div>
                )}
                {liveMessages.map((m) => {
                  const mine = m.senderRole === "CUSTOMER";
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      <span className="text-[10px] text-stone-400 mb-0.5">{m.senderName}</span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                          mine ? "bg-[#1C1917] text-white" : "bg-white border border-[#E7E2D8] text-stone-800"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendLive} className="p-2.5 border-t border-[#E7E2D8] bg-white flex gap-2">
                <input
                  value={liveInput}
                  onChange={(e) => setLiveInput(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-[#E5DFD5] focus:outline-none focus:border-[#C12B2B]"
                />
                <button className="p-2 rounded-xl bg-[#C12B2B] text-white hover:bg-[#9E1F1F]">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
