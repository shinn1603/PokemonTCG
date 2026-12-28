"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { FlashSale, ProductDetail, Voucher } from "@/lib/types";
import {
  FLASH_SALE_STATUS_LABEL,
  formatDateTime,
  formatVnd,
  VOUCHER_SCOPE_LABEL,
  VOUCHER_TYPE_LABEL
} from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

interface PromotionsTabProps {
  vouchers: Voucher[];
  products: ProductDetail[];
  onReloadVouchers: () => void;
}

const toInputDateTime = (iso?: string) => (iso ? iso.slice(0, 16) : "");

const toLocalDateTimeInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function PromotionsTab({ vouchers, products, onReloadVouchers }: PromotionsTabProps) {
  const { toast } = useApp();
  const [subTab, setSubTab] = useState<"vouchers" | "flashsales">("vouchers");
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 86400000);
  const [editingVoucherId, setEditingVoucherId] = useState<number | null>(null);
  const [vForm, setVForm] = useState({
    code: "", title: "", description: "", voucherType: "FIXED_AMOUNT",
    scopeType: "ALL", scopeValue: "", discountValue: 50000, maxDiscountAmount: "",
    minOrderAmount: 500000, usageLimit: 100, perUserLimit: 2,
    startDate: toLocalDateTimeInput(now),
    endDate: toLocalDateTimeInput(nextMonth)
  });

  const [editingFsId, setEditingFsId] = useState<number | null>(null);
  const [fsForm, setFsForm] = useState({
    name: "",
    description: "",
    startTime: toLocalDateTimeInput(now),
    endTime: toLocalDateTimeInput(new Date(now.getTime() + 2 * 86400000))
  });
  const [fsItems, setFsItems] = useState<{ variantId: string; salePrice: number; totalQuota: number; maxPerUser: number }[]>([]);

  const allVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.active).map((v) => ({ id: v.id, label: `${v.sku} — ${p.name} (${formatVnd(v.price)})` }))
  );

  const loadFlashSales = useCallback(() => {
    apiFetch<FlashSale[]>("/api/v1/admin/flash-sales").then((r) => setFlashSales(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadFlashSales();
  }, [loadFlashSales]);

  useEffect(() => {
    if (subTab === "flashsales") loadFlashSales();
  }, [subTab, loadFlashSales]);

  const resetVoucherForm = () => {
    setEditingVoucherId(null);
    setVForm({
      code: "", title: "", description: "", voucherType: "FIXED_AMOUNT",
      scopeType: "ALL", scopeValue: "", discountValue: 50000, maxDiscountAmount: "",
      minOrderAmount: 500000, usageLimit: 100, perUserLimit: 2,
      startDate: toLocalDateTimeInput(new Date()),
      endDate: toLocalDateTimeInput(new Date(Date.now() + 30 * 86400000))
    });
  };

  const resetFsForm = () => {
    setEditingFsId(null);
    setFsForm({
      name: "",
      description: "",
      startTime: toLocalDateTimeInput(new Date()),
      endTime: toLocalDateTimeInput(new Date(Date.now() + 2 * 86400000))
    });
    setFsItems([]);
  };

  const saveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code: vForm.code,
        title: vForm.title,
        description: vForm.description || null,
        voucherType: vForm.voucherType,
        scopeType: vForm.scopeType,
        scopeValue: vForm.scopeType === "ALL" ? null : vForm.scopeValue || null,
        discountValue: Number(vForm.discountValue),
        maxDiscountAmount: vForm.maxDiscountAmount ? Number(vForm.maxDiscountAmount) : null,
        minOrderAmount: Number(vForm.minOrderAmount),
        usageLimit: Number(vForm.usageLimit),
        perUserLimit: Number(vForm.perUserLimit),
        startDate: vForm.startDate.length === 16 ? vForm.startDate + ":00" : vForm.startDate,
        endDate: vForm.endDate.length === 16 ? vForm.endDate + ":00" : vForm.endDate
      };
      if (editingVoucherId) {
        await apiFetch(`/api/v1/admin/vouchers/${editingVoucherId}`, { method: "PUT", body: JSON.stringify(payload) });
        toast("Đã cập nhật mã giảm giá.");
      } else {
        await apiFetch("/api/v1/admin/vouchers", { method: "POST", body: JSON.stringify(payload) });
        toast("Đã tạo mã giảm giá.");
      }
      resetVoucherForm();
      onReloadVouchers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleVoucher = async (id: number) => {
    try {
      await apiFetch(`/api/v1/admin/vouchers/${id}/toggle`, { method: "PATCH" });
      toast("Đã đổi trạng thái mã giảm giá.");
      onReloadVouchers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteVoucher = async (v: Voucher) => {
    if (!confirm(`Xóa mã giảm giá "${v.code}"?`)) return;
    try {
      await apiFetch(`/api/v1/admin/vouchers/${v.id}`, { method: "DELETE" });
      toast(`Đã xóa mã ${v.code}.`);
      onReloadVouchers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const addFsRow = () => {
    if (!allVariants.length) return;
    setFsItems((prev) => [...prev, { variantId: String(allVariants[0].id), salePrice: 99000, totalQuota: 10, maxPerUser: 1 }]);
  };

  const saveFlashSale = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const startTime = fsForm.startTime.length === 16 ? fsForm.startTime + ":00" : fsForm.startTime;
      const endTime = fsForm.endTime.length === 16 ? fsForm.endTime + ":00" : fsForm.endTime;
      if (editingFsId) {
        await apiFetch(`/api/v1/admin/flash-sales/${editingFsId}`, {
          method: "PUT",
          body: JSON.stringify({
            name: fsForm.name,
            description: fsForm.description,
            startTime,
            endTime
          })
        });
        toast("Đã cập nhật / gia hạn đợt Flash Sale.");
      } else {
        await apiFetch("/api/v1/admin/flash-sales", {
          method: "POST",
          body: JSON.stringify({
            name: fsForm.name,
            description: fsForm.description,
            startTime,
            endTime,
            items: fsItems.map((it) => ({
              variantId: Number(it.variantId),
              salePrice: Number(it.salePrice),
              totalQuota: Number(it.totalQuota),
              maxPerUser: Number(it.maxPerUser)
            }))
          })
        });
        toast("Đã tạo đợt Flash Sale mới.");
      }
      resetFsForm();
      loadFlashSales();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleFlashSale = async (id: number) => {
    try {
      await apiFetch(`/api/v1/admin/flash-sales/${id}/toggle`, { method: "PATCH" });
      toast("Đã cập nhật trạng thái Flash Sale.");
      loadFlashSales();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteFlashSale = async (fs: FlashSale) => {
    if (!confirm(`Xóa hoặc tạm ngưng "${fs.name}"?`)) return;
    try {
      const res = await apiFetch(`/api/v1/admin/flash-sales/${fs.id}`, { method: "DELETE" });
      toast(res.message);
      if (editingFsId === fs.id) resetFsForm();
      loadFlashSales();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6 animate-tab-panel">
      <SlidingTabs
        tabs={[
          { id: "vouchers", label: `Mã giảm giá (${vouchers.length})` },
          { id: "flashsales", label: `Flash Sale (${flashSales.length})` }
        ]}
        activeId={subTab}
        onChange={setSubTab}
        variant="pill"
      />

      {subTab === "vouchers" && (
        <div className="grid md:grid-cols-3 gap-6 items-start animate-tab-panel">
          <form onSubmit={saveVoucher} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">{editingVoucherId ? "Sửa mã giảm giá" : "Tạo mã giảm giá"}</h3>
            <input required placeholder="Mã (VD: TCG200K)" value={vForm.code} onChange={(e) => setVForm({ ...vForm, code: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input required placeholder="Tên chương trình" value={vForm.title} onChange={(e) => setVForm({ ...vForm, title: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input placeholder="Mô tả ngắn" value={vForm.description} onChange={(e) => setVForm({ ...vForm, description: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <select value={vForm.voucherType} onChange={(e) => setVForm({ ...vForm, voucherType: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white">
              <option value="FIXED_AMOUNT">Giảm trực tiếp (VNĐ)</option>
              <option value="PERCENTAGE">Giảm theo %</option>
              <option value="FREE_SHIPPING">Miễn phí vận chuyển</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={vForm.scopeType} onChange={(e) => setVForm({ ...vForm, scopeType: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                <option value="ALL">Toàn cửa hàng</option>
                <option value="PRODUCT_TYPE">Theo danh mục</option>
                <option value="SET">Theo mã Set</option>
              </select>
              {vForm.scopeType !== "ALL" && (
                <input placeholder={vForm.scopeType === "SET" ? "VD: SV3PT5" : "VD: SINGLE"} value={vForm.scopeValue} onChange={(e) => setVForm({ ...vForm, scopeValue: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white" />
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder="Mức giảm" value={vForm.discountValue} onChange={(e) => setVForm({ ...vForm, discountValue: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300 bg-white" />
              <input type="number" placeholder="Giảm tối đa" value={vForm.maxDiscountAmount} onChange={(e) => setVForm({ ...vForm, maxDiscountAmount: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Đơn tối thiểu</span><input type="number" required value={vForm.minOrderAmount} onChange={(e) => setVForm({ ...vForm, minOrderAmount: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-neutral-300 bg-white" /></label>
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Tổng lượt</span><input type="number" required value={vForm.usageLimit} onChange={(e) => setVForm({ ...vForm, usageLimit: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-neutral-300 bg-white" /></label>
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Mỗi khách</span><input type="number" required value={vForm.perUserLimit} onChange={(e) => setVForm({ ...vForm, perUserLimit: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-neutral-300 bg-white" /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Bắt đầu</span><input type="datetime-local" required value={vForm.startDate} onChange={(e) => setVForm({ ...vForm, startDate: e.target.value })} className="w-full px-2 py-1.5 border border-neutral-300 bg-white text-[11px]" /></label>
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Kết thúc</span><input type="datetime-local" required value={vForm.endDate} onChange={(e) => setVForm({ ...vForm, endDate: e.target.value })} className="w-full px-2 py-1.5 border border-neutral-300 bg-white text-[11px]" /></label>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase cursor-pointer">
                {editingVoucherId ? "Cập nhật" : "Tạo mã"}
              </button>
              {editingVoucherId && (
                <button type="button" onClick={resetVoucherForm} className="px-3 border border-neutral-300 bg-white cursor-pointer">Hủy</button>
              )}
            </div>
          </form>

          <div className="md:col-span-2 divide-y divide-neutral-200 border border-neutral-200 bg-white">
            {vouchers.map((v) => (
              <div key={v.id} className="p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                <div>
                  <div className="font-semibold text-sm text-black">{v.code} — {v.title}</div>
                  <div className="text-neutral-500 mt-0.5">
                    {VOUCHER_TYPE_LABEL[v.voucherType] || v.voucherType} · Phạm vi: {VOUCHER_SCOPE_LABEL[v.scopeType] || v.scopeType}
                    {v.scopeValue ? ` (${v.scopeValue})` : ""} · Đã dùng: {v.usedCount}/{v.usageLimit} · Đơn từ: {formatVnd(v.minOrderAmount)}
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">{formatDateTime(v.startDate)} → {formatDateTime(v.endDate)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => toggleVoucher(v.id)} className={`px-2.5 py-1 border text-[11px] font-medium cursor-pointer ${v.active ? "border-black text-black bg-white" : "border-neutral-300 text-neutral-500 bg-neutral-100"}`}>
                    {v.active ? "Đang bật" : "Tạm ngưng"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVoucherId(v.id);
                      setVForm({
                        code: v.code, title: v.title, description: v.description || "",
                        voucherType: v.voucherType, scopeType: v.scopeType || "ALL", scopeValue: v.scopeValue || "",
                        discountValue: Number(v.discountValue), maxDiscountAmount: v.maxDiscountAmount ? String(v.maxDiscountAmount) : "",
                        minOrderAmount: Number(v.minOrderAmount), usageLimit: v.usageLimit, perUserLimit: v.perUserLimit,
                        startDate: toInputDateTime(v.startDate), endDate: toInputDateTime(v.endDate)
                      });
                    }}
                    className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer"
                  >
                    Sửa
                  </button>
                  <button type="button" onClick={() => deleteVoucher(v)} className="px-2.5 py-1 border border-red-200 text-red-700 hover:border-red-600 cursor-pointer">
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "flashsales" && (
        <div className="space-y-6 animate-tab-panel">
          <form onSubmit={saveFlashSale} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">
              {editingFsId ? "Sửa / Gia hạn đợt Flash Sale" : "Tạo đợt Flash Sale mới"}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Tên chương trình" value={fsForm.name} onChange={(e) => setFsForm({ ...fsForm, name: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white" />
              <input placeholder="Mô tả" value={fsForm.description} onChange={(e) => setFsForm({ ...fsForm, description: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white" />
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Bắt đầu</span><input type="datetime-local" required value={fsForm.startTime} onChange={(e) => setFsForm({ ...fsForm, startTime: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" /></label>
              <label className="space-y-1"><span className="text-[10px] text-neutral-500">Kết thúc</span><input type="datetime-local" required value={fsForm.endTime} onChange={(e) => setFsForm({ ...fsForm, endTime: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" /></label>
            </div>
            {!editingFsId && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-black">Danh sách sản phẩm áp dụng ({fsItems.length})</span>
                  <button type="button" onClick={addFsRow} className="px-3 py-1 border border-black bg-white hover:bg-neutral-100 cursor-pointer">+ Thêm SKU</button>
                </div>
                {fsItems.map((it, idx) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                    <select value={it.variantId} onChange={(e) => setFsItems((arr) => arr.map((x, i) => i === idx ? { ...x, variantId: e.target.value } : x))} className="sm:col-span-5 px-2 py-2 border border-neutral-300 bg-white">
                      {allVariants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                    </select>
                    <input type="number" min={1000} placeholder="Giá sale" value={it.salePrice} onChange={(e) => setFsItems((arr) => arr.map((x, i) => i === idx ? { ...x, salePrice: Number(e.target.value) } : x))} className="sm:col-span-2 px-2 py-2 border border-neutral-300 bg-white" />
                    <input type="number" min={1} placeholder="Số suất" value={it.totalQuota} onChange={(e) => setFsItems((arr) => arr.map((x, i) => i === idx ? { ...x, totalQuota: Number(e.target.value) } : x))} className="sm:col-span-2 px-2 py-2 border border-neutral-300 bg-white" />
                    <input type="number" min={1} placeholder="Tối đa/khách" value={it.maxPerUser} onChange={(e) => setFsItems((arr) => arr.map((x, i) => i === idx ? { ...x, maxPerUser: Number(e.target.value) } : x))} className="sm:col-span-2 px-2 py-2 border border-neutral-300 bg-white" />
                    <button type="button" onClick={() => setFsItems((arr) => arr.filter((_, i) => i !== idx))} className="sm:col-span-1 py-2 border border-red-200 text-red-700 cursor-pointer">×</button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button className="px-5 py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase cursor-pointer">
                {editingFsId ? "Lưu gia hạn" : "Tạo Flash Sale"}
              </button>
              {editingFsId && (
                <button type="button" onClick={resetFsForm} className="px-4 py-2.5 border border-neutral-300 bg-white hover:border-black cursor-pointer">
                  Hủy
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3">
            {flashSales.map((fs) => (
              <div key={fs.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-2">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div className="font-semibold text-sm text-black">{fs.name}</div>
                    <div className="text-neutral-500">
                      {formatDateTime(fs.startTime)} → {formatDateTime(fs.endTime)} · Trạng thái:{" "}
                      <strong className="text-black">{FLASH_SALE_STATUS_LABEL[fs.status] || fs.status}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFsId(fs.id);
                        setFsForm({
                          name: fs.name,
                          description: fs.description || "",
                          startTime: toInputDateTime(fs.startTime),
                          endTime: toInputDateTime(fs.endTime)
                        });
                      }}
                      className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer"
                    >
                      Sửa / Gia hạn
                    </button>
                    <button type="button" onClick={() => toggleFlashSale(fs.id)} className={`px-2.5 py-1 border text-[11px] font-medium cursor-pointer ${fs.active !== false ? "border-black text-black" : "border-neutral-300 text-neutral-500 bg-neutral-100"}`}>
                      {fs.active !== false ? "Đang bật" : "Tạm ngưng"}
                    </button>
                    <button type="button" onClick={() => deleteFlashSale(fs)} className="px-2.5 py-1 border border-red-200 text-red-700 hover:border-red-600 cursor-pointer">
                      Xóa
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {fs.items.map((it) => (
                    <div key={it.id} className="px-2.5 py-1 bg-[#FAFAFA] border border-neutral-200">
                      <strong className="text-black">{it.productName}</strong>: {formatVnd(it.salePrice)} (Bán {it.soldCount}/{it.totalQuota})
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
