"use client";

import React, { useEffect, useState } from "react";
import { Ticket, Truck, Check, Copy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Voucher } from "@/lib/types";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function VouchersPage() {
  const { user, toast } = useApp();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);

  const load = () => {
    apiFetch<Voucher[]>("/api/v1/vouchers/public").then((r) => setVouchers(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const saveVoucher = async (code: string) => {
    if (!user) {
      toast("Vui lòng đăng nhập để lưu voucher vào ví", "error");
      return;
    }
    try {
      await apiFetch(`/api/v1/vouchers/save/${code}`, { method: "POST" });
      toast(`Đã lưu mã ${code} vào ví voucher!`);
      load();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-3xl p-7">
        <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
          <Ticket className="w-7 h-7 text-amber-300" /> Kho Voucher PokéVault
        </h1>
        <p className="text-sm text-blue-100 mt-1">
          Lưu ngay mã giảm giá đơn hàng & mã Freeship để cộng dồn (Stack ưu đãi) cùng PokéPoint khi checkout!
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {vouchers.map((v) => {
          const isShip = v.voucherType === "FREE_SHIPPING";
          const pct = Math.min(100, Math.round((v.usedCount / Math.max(1, v.usageLimit)) * 100));
          return (
            <div key={v.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex shadow-sm">
              <div
                className={`w-28 shrink-0 flex flex-col items-center justify-center p-3 text-white text-center ${
                  isShip ? "bg-emerald-600" : "bg-blue-600"
                }`}
              >
                {isShip ? <Truck className="w-7 h-7 mb-1" /> : <Ticket className="w-7 h-7 mb-1" />}
                <div className="text-[11px] font-black uppercase">{isShip ? "FREESHIP" : "VOUCHER"}</div>
                <div className="text-xs font-bold mt-1">
                  {v.voucherType === "PERCENTAGE" ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900">{v.title}</span>
                    <button
                      onClick={() => { navigator.clipboard?.writeText(v.code); toast(`Đã copy mã ${v.code}`); }}
                      className="text-[11px] font-mono bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded flex items-center gap-1"
                    >
                      {v.code} <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{v.description}</p>
                  <div className="text-[11px] text-slate-500 mt-1.5">
                    Đơn tối thiểu: <strong>{formatVnd(v.minOrderAmount)}</strong> • HSD: {formatDateTime(v.endDate)}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500" style={{ width: `${Math.max(6, pct)}%` }} />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Đã dùng {v.usedCount}/{v.usageLimit} lượt</div>
                  </div>
                  <button
                    disabled={v.savedByUser || !v.usableNow}
                    onClick={() => saveVoucher(v.code)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                      v.savedByUser
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {v.savedByUser ? <><Check className="w-3.5 h-3.5" /> Đã lưu</> : "Lưu mã"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
