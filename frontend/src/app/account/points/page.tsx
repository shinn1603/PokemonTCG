"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Coins, CalendarCheck, History } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { LoyaltyDashboard } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function PointsPage() {
  const { user, refreshUser, toast } = useApp();
  const [data, setData] = useState<LoyaltyDashboard | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    if (!user) return;
    apiFetch<LoyaltyDashboard>("/api/v1/loyalty/dashboard")
      .then((r) => setData(r.data))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const checkin = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<LoyaltyDashboard>("/api/v1/loyalty/checkin", { method: "POST" });
      setData(res.data);
      await refreshUser();
      toast(res.message);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-stone-600 mb-4">Đăng nhập để điểm danh nhận Xu mỗi ngày và xem lịch sử điểm của bạn.</p>
        <Link href="/login" className="px-5 py-2.5 rounded-xl bg-[#C12B2B] text-white font-bold text-sm">Đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-3xl bg-[#1C1917] text-white p-7 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="text-xs text-stone-400 font-semibold uppercase">Số dư hiện có (1 Xu = 1₫ khi thanh toán)</div>
          <div className="text-4xl font-black mt-1 flex items-center gap-2 text-amber-300">
            <Coins className="w-8 h-8" /> {(data?.balance ?? user.pointBalance).toLocaleString()} Xu
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-stone-300 mt-3">
            <span>Tổng đã tích: <strong>{(data?.totalEarned ?? 0).toLocaleString()}</strong></span>
            <span>Tổng đã dùng: <strong>{(data?.totalSpent ?? 0).toLocaleString()}</strong></span>
            <span>Chuỗi điểm danh: <strong>{data?.currentStreak ?? 0} ngày liên tiếp</strong></span>
          </div>
        </div>
        <button
          disabled={busy || data?.checkedInToday}
          onClick={checkin}
          className={`px-6 py-3.5 rounded-2xl font-black text-sm flex items-center gap-2 transition ${
            data?.checkedInToday
              ? "bg-white/15 text-stone-300 cursor-not-allowed"
              : "bg-amber-400 hover:bg-amber-300 text-stone-950"
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          {data?.checkedInToday ? "Hôm nay đã điểm danh" : "Điểm danh nhận Xu"}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
        <h2 className="font-extrabold text-base text-stone-900 mb-4">Điểm danh nhận điểm mỗi ngày</h2>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
          {(data?.weeklySchedule || []).map((d) => (
            <div
              key={d.day}
              className={`rounded-2xl p-3 text-center border ${
                d.completed ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "bg-[#FAF9F6] border-[#E5DFD5] text-stone-700"
              }`}
            >
              <div className="text-[11px] font-bold">Ngày {d.day}</div>
              <div className="text-sm font-black text-[#B87E0A] mt-1">+{d.reward}</div>
              <div className="text-[10px] mt-1">{d.completed ? "Đã nhận" : "Xu"}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
        <h2 className="font-extrabold text-base text-stone-900 mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-[#C12B2B]" /> Lịch sử cộng / trừ điểm
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500">
                <th className="py-2.5 pr-4">Thời gian</th>
                <th className="py-2.5 pr-4">Loại</th>
                <th className="py-2.5 pr-4">Nội dung</th>
                <th className="py-2.5 pr-4 text-right">Thay đổi</th>
                <th className="py-2.5 text-right">Còn lại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(data?.recentTransactions || []).map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2.5 pr-4 text-stone-500">{formatDateTime(tx.createdAt)}</td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-stone-700">{tx.txType}</td>
                  <td className="py-2.5 pr-4">{tx.note}</td>
                  <td className={`py-2.5 pr-4 text-right font-extrabold ${tx.amount >= 0 ? "text-emerald-700" : "text-[#C12B2B]"}`}>
                    {tx.amount >= 0 ? "+" : ""}{tx.amount.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right font-bold">{tx.balanceAfter.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
