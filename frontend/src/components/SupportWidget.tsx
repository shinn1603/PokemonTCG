"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Bot, Send, X, Headphones } from "lucide-react";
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

  // AI Chatbot state
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<BotMsg[]>([
    {
      role: "bot",
      text: "Chào Trainer! Mình là Trợ lý AI PokéVault. Bạn muốn tìm thẻ (VD: \"Charizard\", \"Hộp dưới 2 triệu\") hay hỏi về Condition NM/LP, PSA 10, chính sách đổi trả?"
    }
  ]);

  // Livechat state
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
      setAiMessages((prev) => [...prev, { role: "bot", text: "Xin lỗi, không thể kết nối máy chủ AI lúc này." }]);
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
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-xl hover:scale-105 transition"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-sm">Trợ lý AI & CSKH</span>
        </button>
      ) : (
        <div className="w-[360px] max-w-[92vw] h-[510px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {tab === "ai" ? <Bot className="w-5 h-5 text-amber-400" /> : <Headphones className="w-5 h-5 text-emerald-400" />}
              <div>
                <div className="text-sm font-bold">{tab === "ai" ? "Trợ lý AI PokéVault" : "CSKH Trực Tuyến"}</div>
                <div className="text-[11px] text-slate-400">Hỗ trợ thẻ Pokémon TCG 24/7</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setTab("ai")}
              className={`py-2.5 ${tab === "ai" ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/40" : "text-slate-500"}`}
            >
              Trợ lý AI (Tìm thẻ)
            </button>
            <button
              onClick={() => setTab("live")}
              className={`py-2.5 ${tab === "live" ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/40" : "text-slate-500"}`}
            >
              Chat CSKH trực tuyến
            </button>
          </div>

          {tab === "ai" ? (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
                {aiMessages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                        m.role === "user"
                          ? "bg-blue-600 text-white rounded-br-sm"
                          : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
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
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400"
                          >
                            <img src={p.baseImageUrl || ""} alt={p.name} className="w-10 h-12 object-contain" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{p.name}</div>
                              <div className="text-xs font-bold text-blue-600">{formatVnd(p.minPrice)}</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                    {m.escalate && (
                      <button
                        onClick={() => setTab("live")}
                        className="mt-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        Chuyển sang Chat CSKH →
                      </button>
                    )}
                  </div>
                ))}
                {aiLoading && <div className="text-xs text-slate-400 italic">Trợ lý đang tra cứu kho thẻ...</div>}
              </div>
              <form onSubmit={sendAi} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="VD: Charizard, hộp dưới 2 triệu, PSA 10..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
                <button className="p-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : !user ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
              <Headphones className="w-10 h-10 text-slate-300" />
              <p className="text-sm text-slate-600">Vui lòng đăng nhập để chat trực tiếp với nhân viên CSKH và lưu lịch sử hội thoại.</p>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Đăng nhập ngay
              </Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50">
                {liveMessages.length === 0 && (
                  <div className="text-center text-xs text-slate-400 py-8">
                    Chào {user.fullName}! Hãy gửi tin nhắn để kết nối nhân viên CSKH PokéVault.
                  </div>
                )}
                {liveMessages.map((m) => {
                  const mine = m.senderRole === "CUSTOMER";
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      <span className="text-[10px] text-slate-400 mb-0.5">{m.senderName}</span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                          mine ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-800"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendLive} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
                <input
                  value={liveInput}
                  onChange={(e) => setLiveInput(e.target.value)}
                  placeholder="Nhập tin nhắn gửi CSKH..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
                <button className="p-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">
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
