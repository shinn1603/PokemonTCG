"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CHAT_STATUS_LABEL, formatDateTime } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export interface ChatRoomItem {
  id: number;
  customerName: string;
  customerEmail: string;
  status: string;
  unreadCount: number;
  lastMessageAt: string;
}

interface ChatMsg {
  id: number;
  senderName: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

interface SupportTabProps {
  rooms: ChatRoomItem[];
  onReloadRooms: () => void;
}

export default function SupportTab({ rooms, onReloadRooms }: SupportTabProps) {
  const { toast } = useApp();
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "CLOSED">("ALL");
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [roomMsgs, setRoomMsgs] = useState<ChatMsg[]>([]);
  const [staffReply, setStaffReply] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const filteredRooms = useMemo(() => {
    if (statusFilter === "ALL") return rooms;
    return rooms.filter((r) => r.status === statusFilter);
  }, [rooms, statusFilter]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  useEffect(() => {
    if (!activeRoomId) return;
    const fetchMsgs = () => {
      apiFetch<ChatMsg[]>(`/api/v1/support/rooms/${activeRoomId}/messages`)
        .then((r) => {
          setRoomMsgs(r.data || []);
          onReloadRooms();
        })
        .catch(() => {});
    };
    fetchMsgs();
    const t = setInterval(fetchMsgs, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoomId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [roomMsgs]);

  const sendStaffMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoomId || !staffReply.trim()) return;
    try {
      const res = await apiFetch<ChatMsg>(`/api/v1/support/rooms/${activeRoomId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: staffReply.trim() })
      });
      setRoomMsgs((prev) => [...prev, res.data]);
      setStaffReply("");
      onReloadRooms();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleRoomStatus = async () => {
    if (!activeRoom) return;
    const next = activeRoom.status === "OPEN" ? "CLOSED" : "OPEN";
    try {
      await apiFetch(`/api/v1/admin/support/rooms/${activeRoom.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next })
      });
      toast(next === "CLOSED" ? "Đã đóng hội thoại." : "Đã mở lại hội thoại.");
      onReloadRooms();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-3 animate-tab-panel">
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: "ALL" as const, label: `Tất cả (${rooms.length})` },
          { id: "OPEN" as const, label: `Đang mở (${rooms.filter((r) => r.status === "OPEN").length})` },
          { id: "CLOSED" as const, label: `Đã đóng (${rooms.filter((r) => r.status === "CLOSED").length})` }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`px-2.5 py-1 font-medium border cursor-pointer transition-colors ${
              statusFilter === f.id ? "bg-black text-white border-black" : "bg-white text-neutral-700 border-neutral-200 hover:border-black"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-3 bg-white border border-neutral-200 h-[500px]">
        <div className="border-r border-neutral-200 overflow-y-auto">
          {filteredRooms.length === 0 ? (
            <div className="p-6 text-xs text-neutral-400">Chưa có hội thoại phù hợp.</div>
          ) : (
            filteredRooms.map((rm) => (
              <button
                key={rm.id}
                type="button"
                onClick={() => setActiveRoomId(rm.id)}
                className={`w-full text-left p-4 border-b border-neutral-200 text-xs hover:bg-[#FAFAFA] cursor-pointer ${activeRoomId === rm.id ? "bg-[#FAFAFA]" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-medium text-black ${rm.unreadCount > 0 ? "font-bold" : ""}`}>{rm.customerName}</span>
                  <div className="flex items-center gap-1">
                    {rm.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-black text-white text-[10px] font-medium">{rm.unreadCount}</span>
                    )}
                    <span className={`px-1.5 py-0.5 border text-[10px] ${rm.status === "OPEN" ? "border-black text-black" : "border-neutral-300 text-neutral-400"}`}>
                      {CHAT_STATUS_LABEL[rm.status] || rm.status}
                    </span>
                  </div>
                </div>
                <div className="text-neutral-500 mt-0.5">{rm.customerEmail}</div>
                <div className="text-[10px] text-neutral-400 mt-1">{formatDateTime(rm.lastMessageAt)}</div>
              </button>
            ))
          )}
        </div>

        <div className="md:col-span-2 flex flex-col min-h-0">
          {activeRoom && (
            <div className="px-4 py-2.5 border-b border-neutral-200 flex items-center justify-between text-xs bg-white">
              <div>
                <span className="font-semibold text-black">{activeRoom.customerName}</span>
                <span className="text-neutral-500 ml-2">({CHAT_STATUS_LABEL[activeRoom.status] || activeRoom.status})</span>
              </div>
              <button type="button" onClick={toggleRoomStatus} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer">
                {activeRoom.status === "OPEN" ? "Đóng hội thoại" : "Mở lại"}
              </button>
            </div>
          )}
          <div className="flex-1 p-4 overflow-y-auto space-y-2.5 bg-[#FAFAFA]">
            {!activeRoom ? (
              <div className="h-full flex items-center justify-center text-xs text-neutral-400">Chọn một hội thoại để trả lời khách.</div>
            ) : (
              <>
                {roomMsgs.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.senderRole !== "CUSTOMER" ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-neutral-400 mb-0.5">
                      {m.senderName} · {formatDateTime(m.createdAt)}
                    </span>
                    <div className={`px-3 py-2 text-xs max-w-[80%] ${m.senderRole !== "CUSTOMER" ? "bg-black text-white" : "bg-white border border-neutral-200 text-black"}`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </>
            )}
          </div>
          {activeRoom && (
            <form onSubmit={sendStaffMessage} className="p-3 border-t border-neutral-200 flex gap-2 bg-white">
              <input value={staffReply} onChange={(e) => setStaffReply(e.target.value)} placeholder="Nhập nội dung phản hồi..." className="flex-1 px-3 py-2 border border-neutral-300 focus:border-black text-xs" />
              <button className="px-4 py-2 bg-black text-white cursor-pointer" aria-label="Gửi"><Send className="w-4 h-4" /></button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
