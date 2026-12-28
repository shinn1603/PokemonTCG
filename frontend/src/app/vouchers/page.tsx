"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Voucher } from "@/lib/types";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";

type VoucherFilter = "ALL" | "DISCOUNT" | "FREE_SHIPPING";

const FILTER_TABS: TabOption<VoucherFilter>[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "DISCOUNT", label: "Giảm đơn hàng" },
  { id: "FREE_SHIPPING", label: "Miễn phí vận chuyển" }
];

export default function VouchersPage() {
  const router = useRouter();
  const { user, toast } = useApp();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [filter, setFilter] = useState<VoucherFilter>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const load = () => {
    apiFetch<Voucher[]>("/api/v1/vouchers/public").then((r) => setVouchers(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    document.title = "Mã giảm giá | PokéVault Store";
    load();
  }, [user]);

  const filtered = useMemo(() => {
    if (filter === "FREE_SHIPPING") return vouchers.filter((v) => v.voucherType === "FREE_SHIPPING");
    if (filter === "DISCOUNT") return vouchers.filter((v) => v.voucherType !== "FREE_SHIPPING");
    return vouchers;
  }, [vouchers, filter]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
    } catch {}
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((cur) => (cur === code ? null : cur)), 2000);
    toast(`Đã sao chép mã ${code}.`);
  };

  const saveVoucher = async (code: string) => {
    if (!user) {
      toast("Vui lòng đăng nhập để lưu mã giảm giá.", "info");
      router.push("/login?redirect=/vouchers");
      return;
    }
    try {
      await apiFetch(`/api/v1/vouchers/save/${code}`, { method: "POST" });
      toast(`Đã lưu mã ${code}.`);
      load();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-6">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Mã giảm giá</span>
      </div>

      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl font-semibold text-black">Mã giảm giá</h1>
        <p className="text-xs text-neutral-500 mt-1">
          Lưu mã giảm giá đơn hàng và mã miễn phí vận chuyển để áp dụng nhanh khi thanh toán.
        </p>
      </div>

      <SlidingTabs tabs={FILTER_TABS} activeId={filter} onChange={setFilter} variant="pill" />

      {filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">
          Hiện chưa có mã giảm giá nào trong mục này.
        </div>
      ) : (
        <div key={filter} className="grid md:grid-cols-2 gap-4 animate-tab-panel">
          {filtered.map((v) => {
            const isShip = v.voucherType === "FREE_SHIPPING";
            const pct = Math.min(100, Math.round((v.usedCount / Math.max(1, v.usageLimit)) * 100));
            const isCopied = copiedCode === v.code;
            return (
              <div key={v.id} className="bg-white border border-neutral-200 flex">
                <div
                  className={`w-24 sm:w-28 shrink-0 flex flex-col items-center justify-center p-3 text-center border-r border-neutral-200 ${
                    isShip ? "bg-[#FAFAFA] text-black" : "bg-black text-white"
                  }`}
                >
                  <div className="text-[10px] font-medium uppercase tracking-wider opacity-80">
                    {isShip ? "Vận chuyển" : "Đơn hàng"}
                  </div>
                  <div className="text-sm font-bold mt-1">
                    {v.voucherType === "PERCENTAGE" ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-black">{v.title}</span>
                      <button
                        type="button"
                        onClick={() => copyCode(v.code)}
                        className="text-[11px] font-mono border border-neutral-200 bg-[#FAFAFA] hover:border-black px-2 py-0.5 flex items-center gap-1 text-black shrink-0 cursor-pointer"
                      >
                        {isCopied ? (
                          <><Check className="w-3 h-3" /> Đã chép</>
                        ) : (
                          <>{v.code} <Copy className="w-3 h-3" /></>
                        )}
                      </button>
                    </div>
                    {v.description && <p className="text-xs text-neutral-500 mt-1">{v.description}</p>}
                    <div className="text-[11px] text-neutral-500 mt-1.5">
                      Đơn tối thiểu: <strong className="text-black">{formatVnd(v.minOrderAmount)}</strong> · HSD: {formatDateTime(v.endDate)}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="h-1 bg-neutral-200 overflow-hidden">
                        <div className="h-full bg-black" style={{ width: `${Math.max(6, pct)}%` }} />
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-1">Đã dùng {v.usedCount}/{v.usageLimit}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.savedByUser && (
                        <Link href="/products" className="text-xs font-medium text-black underline underline-offset-4">
                          Dùng ngay
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={v.savedByUser || !v.usableNow}
                        onClick={() => saveVoucher(v.code)}
                        className={`px-3.5 py-1.5 text-xs font-medium flex items-center gap-1 border cursor-pointer disabled:cursor-not-allowed ${
                          v.savedByUser
                            ? "bg-[#FAFAFA] text-neutral-600 border-neutral-300"
                            : "bg-black hover:bg-neutral-800 text-white border-black disabled:bg-neutral-300 disabled:border-neutral-300"
                        }`}
                      >
                        {v.savedByUser ? <><Check className="w-3.5 h-3.5" /> Đã lưu</> : !v.usableNow ? "Hết hạn" : "Lưu mã"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
