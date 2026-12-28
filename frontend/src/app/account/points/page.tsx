"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { LoyaltyDashboard } from "@/lib/types";
import { formatDateTime, formatNumber, POINT_TX_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function PointsPage() {
  const { user, refreshUser, toast } = useApp();
  const [data, setData] = useState<LoyaltyDashboard | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Điểm thưởng | PokéVault Store";
  }, []);

  const load = () => {
    if (!user) return;
    apiFetch<LoyaltyDashboard>("/api/v1/loyalty/dashboard")
      .then((r) => setData(r.data))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-neutral-600">Vui lòng đăng nhập để xem điểm tích lũy và điểm danh.</p>
        <Link href="/login?redirect=/account/points" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <Link href="/account" className="hover:text-black">Tài khoản</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Điểm thưởng</span>
      </div>

      {/* Balance Header */}
      <div className="bg-[#FAFAFA] border border-neutral-200 p-6 sm:p-7 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="text-xs text-neutral-500 uppercase tracking-wide">Số dư điểm thưởng (1 điểm = 1₫)</div>
          <div className="text-3xl font-bold text-black mt-1">
            {formatNumber(data?.balance ?? user.pointBalance)} điểm
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-neutral-600 mt-3">
            <span>Đã tích: <strong className="text-black">{formatNumber(data?.totalEarned ?? 0)}</strong></span>
            <span>Đã dùng: <strong className="text-black">{formatNumber(data?.totalSpent ?? 0)}</strong></span>
            <span>Chuỗi điểm danh: <strong className="text-black">{data?.currentStreak ?? 0} ngày</strong></span>
          </div>
        </div>
        <button
          disabled={busy || data?.checkedInToday}
          onClick={checkin}
          className={`px-6 py-3 text-xs font-medium uppercase tracking-wide flex items-center gap-2 border cursor-pointer ${
            data?.checkedInToday
              ? "bg-white text-neutral-400 border-neutral-200 cursor-not-allowed"
              : "bg-black hover:bg-neutral-800 text-white border-black"
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          {data?.checkedInToday ? "Đã điểm danh hôm nay" : "Điểm danh hôm nay"}
        </button>
      </div>

      {/* 7-day Schedule */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Điểm danh 7 ngày</h2>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
          {(data?.weeklySchedule || []).map((d) => (
            <div
              key={d.day}
              className={`p-3.5 text-center border ${
                d.day === 7 ? "col-span-2 sm:col-span-1" : ""
              } ${
                d.completed ? "bg-black text-white border-black" : "bg-white border-neutral-200 text-black"
              }`}
            >
              <div className="text-[11px] opacity-80">Ngày {d.day}</div>
              <div className="text-sm font-bold mt-1">+{formatNumber(d.reward)}</div>
              <div className="text-[10px] mt-1 opacity-75">{d.completed ? "Đã nhận" : "điểm"}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ledger (safe horizontal scroll on narrow mobile screens) */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Lịch sử giao dịch điểm</h2>
        <div className="border border-neutral-200 bg-white overflow-x-auto">
          <table className="w-full min-w-[580px] text-xs text-left">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-neutral-500">
                <th className="py-3 px-4 font-medium whitespace-nowrap">Thời gian</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">Loại giao dịch</th>
                <th className="py-3 px-4 font-medium">Mô tả</th>
                <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Thay đổi</th>
                <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Số dư sau</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {(data?.recentTransactions || []).map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 px-4 text-neutral-500 whitespace-nowrap">{formatDateTime(tx.createdAt)}</td>
                  <td className="py-3 px-4 font-medium text-neutral-800 whitespace-nowrap">
                    {POINT_TX_LABEL[tx.txType] || tx.txType}
                  </td>
                  <td className="py-3 px-4 text-black">{tx.note}</td>
                  <td className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${tx.amount >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                    {tx.amount >= 0 ? "+" : ""}{formatNumber(tx.amount)}
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-black whitespace-nowrap">{formatNumber(tx.balanceAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
