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
        <p className="text-slate-600 mb-4">Đăng nhập để điểm danh hằng ngày và quản lý sổ cái PokéPoint.</p>
        <Link href="/login" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">Đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Balance Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white p-7 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="text-xs text-blue-200 font-semibold uppercase">Số dư PokéPoint khả dụng (1 điểm = 1₫)</div>
          <div className="text-4xl font-black mt-1 flex items-center gap-2">
            <Coins className="w-9 h-9 text-amber-300" /> {(data?.balance ?? user.pointBalance).toLocaleString()} Xu
          </div>
          <div className="flex gap-5 text-xs text-blue-100 mt-3">
            <span>Tổng đã nhận: <strong>{(data?.totalEarned ?? 0).toLocaleString()}</strong></span>
            <span>Tổng đã dùng: <strong>{(data?.totalSpent ?? 0).toLocaleString()}</strong></span>
            <span>Chuỗi điểm danh: <strong>{data?.currentStreak ?? 0} ngày</strong></span>
          </div>
        </div>
        <button
          disabled={busy || data?.checkedInToday}
          onClick={checkin}
          className={`px-6 py-3.5 rounded-2xl font-black text-sm flex items-center gap-2 shadow-lg ${
            data?.checkedInToday
              ? "bg-white/20 text-white/80 cursor-not-allowed"
              : "bg-amber-400 hover:bg-amber-300 text-slate-950"
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          {data?.checkedInToday ? "Đã điểm danh hôm nay" : "Điểm danh nhận Xu ngay!"}
        </button>
      </div>

      {/* 7-day Streak Schedule */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-extrabold text-base mb-4">Lịch trình Điểm danh 7 ngày (Gamification Streak)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
          {(data?.weeklySchedule || []).map((d) => (
            <div
              key={d.day}
              className={`rounded-2xl p-3 text-center border ${
                d.completed ? "bg-emerald-50 border-emerald-400 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <div className="text-[11px] font-bold">Ngày {d.day}</div>
              <div className="text-sm font-black text-amber-600 mt-1">+{d.reward}</div>
              <div className="text-[10px] mt-1">{d.completed ? "Đã nhận" : "PokéPoint"}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-extrabold text-base mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" /> Sổ cái giao dịch PokéPoint (Transaction Ledger)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4">Thời gian</th>
                <th className="py-2.5 pr-4">Loại giao dịch</th>
                <th className="py-2.5 pr-4">Diễn giải</th>
                <th className="py-2.5 pr-4 text-right">Biến động</th>
                <th className="py-2.5 text-right">Số dư sau GD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentTransactions || []).map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2.5 pr-4 text-slate-500">{formatDateTime(tx.createdAt)}</td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-slate-700">{tx.txType}</td>
                  <td className="py-2.5 pr-4">{tx.note}</td>
                  <td className={`py-2.5 pr-4 text-right font-extrabold ${tx.amount >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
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
