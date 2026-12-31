"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ShippingZone, StorePolicy, StoreSettingItem, SupportFaq } from "@/lib/types";
import { formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

type SubTab = "settings" | "shipping" | "policies" | "faqs";

const GROUP_LABEL: Record<string, string> = {
  BRAND: "Thông tin thương hiệu & liên hệ",
  HERO: "Banner trang chủ (Hero)",
  BUSINESS: "Quy tắc nghiệp vụ (COD, OTP/Giữ chỗ, Điểm thưởng)",
  PAYMENT: "Tài khoản nhận chuyển khoản VietQR",
  PACKING: "Quy cách đóng gói theo danh mục"
};

const GROUP_ORDER = ["BRAND", "HERO", "BUSINESS", "PAYMENT", "PACKING"];

export default function SettingsTab() {
  const { toast, refreshStoreConfig } = useApp();
  const [subTab, setSubTab] = useState<SubTab>("settings");
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState<StoreSettingItem[]>([]);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<number | null>(null);
  const [zoneForm, setZoneForm] = useState({
    provinceName: "",
    metro: false,
    standardFee: 35000,
    standardEta: "2 - 4 ngày",
    expressEnabled: false,
    expressFee: 40000,
    expressEta: "2 - 4 giờ",
    carriersText: "Giao Hàng Nhanh (GHN), Giao Hàng Tiết Kiệm (GHTK), Viettel Post",
    sortOrder: 25,
    active: true
  });

  const [policies, setPolicies] = useState<StorePolicy[]>([]);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [editingPolicyId, setEditingPolicyId] = useState<number | null>(null);
  const [policyForm, setPolicyForm] = useState({
    slug: "",
    title: "",
    content: "",
    sortOrder: 1,
    active: true
  });

  const [faqs, setFaqs] = useState<SupportFaq[]>([]);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [faqForm, setFaqForm] = useState({
    question: "",
    keywords: "",
    answer: "",
    relatedProductType: "",
    showAsQuickPrompt: true,
    sortOrder: 1,
    active: true
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, zRes, pRes, fRes] = await Promise.all([
        apiFetch<StoreSettingItem[]>("/api/v1/admin/storefront/settings"),
        apiFetch<ShippingZone[]>("/api/v1/admin/storefront/shipping-zones"),
        apiFetch<StorePolicy[]>("/api/v1/admin/storefront/policies"),
        apiFetch<SupportFaq[]>("/api/v1/admin/storefront/faqs")
      ]);
      const list = sRes.data || [];
      setSettings(list);
      const map: Record<string, string> = {};
      for (const item of list) map[item.key] = item.value;
      setDraftValues(map);
      setZones(zRes.data || []);
      setPolicies(pRes.data || []);
      setFaqs(fRes.data || []);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch("/api/v1/admin/storefront/settings", {
        method: "PUT",
        body: JSON.stringify(draftValues)
      });
      toast("Đã lưu cấu hình cửa hàng vào cơ sở dữ liệu.");
      await Promise.all([loadAll(), refreshStoreConfig()]);
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setSavingSettings(false);
    }
  };

  // Shipping Zones CRUD
  const openNewZone = () => {
    setEditingZoneId(null);
    setZoneForm({
      provinceName: "",
      metro: false,
      standardFee: 35000,
      standardEta: "2 - 4 ngày",
      expressEnabled: false,
      expressFee: 40000,
      expressEta: "2 - 4 giờ",
      carriersText: "Giao Hàng Nhanh (GHN), Giao Hàng Tiết Kiệm (GHTK), Viettel Post",
      sortOrder: zones.length + 1,
      active: true
    });
    setZoneModalOpen(true);
  };

  const openEditZone = (z: ShippingZone) => {
    setEditingZoneId(z.id);
    setZoneForm({
      provinceName: z.provinceName,
      metro: z.metro,
      standardFee: z.standardFee,
      standardEta: z.standardEta,
      expressEnabled: z.expressEnabled,
      expressFee: z.expressFee || 0,
      expressEta: z.expressEta || "2 - 4 giờ",
      carriersText: (z.carriers || []).join(", "),
      sortOrder: z.sortOrder,
      active: z.active
    });
    setZoneModalOpen(true);
  };

  const submitZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        provinceName: zoneForm.provinceName,
        metro: zoneForm.metro,
        standardFee: Number(zoneForm.standardFee),
        standardEta: zoneForm.standardEta,
        expressEnabled: zoneForm.expressEnabled,
        expressFee: zoneForm.expressEnabled ? Number(zoneForm.expressFee) : 0,
        expressEta: zoneForm.expressEnabled ? zoneForm.expressEta : null,
        carriers: zoneForm.carriersText.split(",").map((s) => s.trim()).filter(Boolean),
        sortOrder: Number(zoneForm.sortOrder),
        active: zoneForm.active
      };
      if (editingZoneId) {
        await apiFetch(`/api/v1/admin/storefront/shipping-zones/${editingZoneId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        toast("Đã cập nhật khu vực vận chuyển.");
      } else {
        await apiFetch("/api/v1/admin/storefront/shipping-zones", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        toast("Đã thêm khu vực vận chuyển.");
      }
      setZoneModalOpen(false);
      await Promise.all([loadAll(), refreshStoreConfig()]);
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteZone = async (id: number) => {
    if (!confirm("Xóa khu vực vận chuyển này?")) return;
    try {
      await apiFetch(`/api/v1/admin/storefront/shipping-zones/${id}`, { method: "DELETE" });
      toast("Đã xóa khu vực vận chuyển.", "info");
      await Promise.all([loadAll(), refreshStoreConfig()]);
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  // Policies CRUD
  const openNewPolicy = () => {
    setEditingPolicyId(null);
    setPolicyForm({ slug: "", title: "", content: "", sortOrder: policies.length + 1, active: true });
    setPolicyModalOpen(true);
  };

  const openEditPolicy = (p: StorePolicy) => {
    setEditingPolicyId(p.id);
    setPolicyForm({ slug: p.slug, title: p.title, content: p.content, sortOrder: p.sortOrder, active: p.active });
    setPolicyModalOpen(true);
  };

  const submitPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...policyForm, sortOrder: Number(policyForm.sortOrder) };
      if (editingPolicyId) {
        await apiFetch(`/api/v1/admin/storefront/policies/${editingPolicyId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        toast("Đã cập nhật chính sách.");
      } else {
        await apiFetch("/api/v1/admin/storefront/policies", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        toast("Đã thêm chính sách.");
      }
      setPolicyModalOpen(false);
      await Promise.all([loadAll(), refreshStoreConfig()]);
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deletePolicy = async (id: number) => {
    if (!confirm("Xóa chính sách này?")) return;
    try {
      await apiFetch(`/api/v1/admin/storefront/policies/${id}`, { method: "DELETE" });
      toast("Đã xóa chính sách.", "info");
      await Promise.all([loadAll(), refreshStoreConfig()]);
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  // FAQs CRUD
  const openNewFaq = () => {
    setEditingFaqId(null);
    setFaqForm({
      question: "",
      keywords: "",
      answer: "",
      relatedProductType: "",
      showAsQuickPrompt: true,
      sortOrder: faqs.length + 1,
      active: true
    });
    setFaqModalOpen(true);
  };

  const openEditFaq = (f: SupportFaq) => {
    setEditingFaqId(f.id);
    setFaqForm({
      question: f.question,
      keywords: f.keywords,
      answer: f.answer,
      relatedProductType: f.relatedProductType || "",
      showAsQuickPrompt: f.showAsQuickPrompt,
      sortOrder: f.sortOrder,
      active: f.active
    });
    setFaqModalOpen(true);
  };

  const submitFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...faqForm,
        relatedProductType: faqForm.relatedProductType || null,
        sortOrder: Number(faqForm.sortOrder)
      };
      if (editingFaqId) {
        await apiFetch(`/api/v1/admin/storefront/faqs/${editingFaqId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        toast("Đã cập nhật câu hỏi hỗ trợ.");
      } else {
        await apiFetch("/api/v1/admin/storefront/faqs", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        toast("Đã thêm câu hỏi hỗ trợ.");
      }
      setFaqModalOpen(false);
      await loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteFaq = async (id: number) => {
    if (!confirm("Xóa câu hỏi hỗ trợ này?")) return;
    try {
      await apiFetch(`/api/v1/admin/storefront/faqs/${id}`, { method: "DELETE" });
      toast("Đã xóa câu hỏi hỗ trợ.", "info");
      await loadAll();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6 animate-tab-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          tabs={[
            { id: "settings" as const, label: `Thông số cửa hàng (${settings.length})` },
            { id: "shipping" as const, label: `Khu vực vận chuyển (${zones.length})` },
            { id: "policies" as const, label: `Chính sách (${policies.length})` },
            { id: "faqs" as const, label: `FAQ Chatbot (${faqs.length})` }
          ]}
          activeId={subTab}
          onChange={setSubTab}
          variant="pill"
        />
        <button
          type="button"
          disabled={loading}
          onClick={loadAll}
          className="px-3 py-1.5 border border-neutral-300 bg-white hover:border-black text-xs text-black inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </button>
      </div>

      {/* 1. Store Settings */}
      {subTab === "settings" && (
        <form onSubmit={saveSettings} className="space-y-6">
          {GROUP_ORDER.map((group) => {
            const items = settings.filter((s) => s.groupName === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="border border-neutral-200 bg-white p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-black border-b border-neutral-200 pb-2">
                  {GROUP_LABEL[group] || group}
                </h3>
                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  {items.map((item) => (
                    <div key={item.key} className={item.valueType === "TEXT" ? "md:col-span-2" : ""}>
                      <label className="font-medium text-neutral-700 block mb-1">
                        {item.label} <span className="text-neutral-400 font-mono text-[10px]">({item.key})</span>
                      </label>
                      {item.valueType === "TEXT" ? (
                        <textarea
                          rows={2}
                          value={draftValues[item.key] ?? ""}
                          onChange={(e) => setDraftValues((prev) => ({ ...prev, [item.key]: e.target.value }))}
                          className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black"
                        />
                      ) : (
                        <input
                          value={draftValues[item.key] ?? ""}
                          onChange={(e) => setDraftValues((prev) => ({ ...prev, [item.key]: e.target.value }))}
                          className="w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="flex justify-end">
            <button
              disabled={savingSettings}
              className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {savingSettings ? "Đang lưu..." : "Lưu toàn bộ cấu hình"}
            </button>
          </div>
        </form>
      )}

      {/* 2. Shipping Zones */}
      {subTab === "shipping" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <p className="text-neutral-500">Toàn bộ tỉnh/thành, phí vận chuyển tiêu chuẩn, hỏa tốc và đơn vị giao hàng đều lấy trực tiếp từ bảng này.</p>
            <button type="button" onClick={openNewZone} className="px-3.5 py-2 bg-black text-white font-medium inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Thêm tỉnh/thành
            </button>
          </div>
          <div className="border border-neutral-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAFAFA] border-b border-neutral-200 text-neutral-600 uppercase text-[11px]">
                  <th className="p-3 font-medium">Tỉnh / Thành phố</th>
                  <th className="p-3 font-medium">Tiêu chuẩn</th>
                  <th className="p-3 font-medium">Hỏa tốc</th>
                  <th className="p-3 font-medium">Đơn vị vận chuyển</th>
                  <th className="p-3 font-medium">Trạng thái</th>
                  <th className="p-3 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {zones.map((z) => (
                  <tr key={z.id} className="hover:bg-[#FAFAFA]">
                    <td className="p-3 font-medium text-black whitespace-nowrap">
                      {z.provinceName}
                      {z.metro && <span className="ml-2 px-1.5 py-0.5 text-[10px] border border-black bg-black text-white">Nội thành</span>}
                    </td>
                    <td className="p-3 whitespace-nowrap">{formatVnd(z.standardFee)} · {z.standardEta}</td>
                    <td className="p-3 whitespace-nowrap">
                      {z.expressEnabled ? `${formatVnd(z.expressFee)} · ${z.expressEta || "2 - 4 giờ"}` : <span className="text-neutral-400">Không hỗ trợ</span>}
                    </td>
                    <td className="p-3 text-neutral-600">{(z.carriers || []).join(", ")}</td>
                    <td className="p-3 whitespace-nowrap">{z.active ? "Đang bật" : "Đang ẩn"}</td>
                    <td className="p-3 text-right whitespace-nowrap space-x-2">
                      <button type="button" onClick={() => openEditZone(z)} className="px-2 py-1 border border-neutral-300 hover:border-black cursor-pointer inline-flex items-center gap-1">
                        <Pencil className="w-3 h-3" /> Sửa
                      </button>
                      <button type="button" onClick={() => deleteZone(z.id)} className="px-2 py-1 text-red-700 hover:text-red-900 cursor-pointer inline-flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Store Policies */}
      {subTab === "policies" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-neutral-500">
              Hỗ trợ biến tự động: <code className="bg-[#FAFAFA] px-1 border">{`{codMaxAmount}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{reservationMinutes}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{returnWindowDays}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{hotline}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{contactEmail}`}</code>.
            </p>
            <button type="button" onClick={openNewPolicy} className="px-3.5 py-2 bg-black text-white font-medium inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Thêm chính sách
            </button>
          </div>
          <div className="space-y-3">
            {policies.map((p) => (
              <div key={p.id} className="border border-neutral-200 bg-white p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-black">{p.title}</span>
                    <span className="ml-2 font-mono text-neutral-500">#{p.slug}</span>
                    {!p.active && <span className="ml-2 px-1.5 py-0.5 bg-neutral-100 text-neutral-500">Đang ẩn</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => openEditPolicy(p)} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer inline-flex items-center gap-1">
                      <Pencil className="w-3 h-3" /> Sửa
                    </button>
                    <button type="button" onClick={() => deletePolicy(p.id)} className="px-2.5 py-1 text-red-700 hover:text-red-900 cursor-pointer inline-flex items-center gap-1">
                      <Trash2 className="w-3 h-3" /> Xóa
                    </button>
                  </div>
                </div>
                <p className="text-neutral-600 whitespace-pre-line">{p.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Support Chatbot FAQs */}
      {subTab === "faqs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-neutral-500">
              Cấu hình câu hỏi gợi ý &amp; trả lời tự động. Hỗ trợ biến:{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{storeName}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{codMaxAmount}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{reservationMinutes}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{returnWindowDays}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{hotline}`}</code>,{" "}
              <code className="bg-[#FAFAFA] px-1 border">{`{contactEmail}`}</code>.
            </p>
            <button type="button" onClick={openNewFaq} className="px-3.5 py-2 bg-black text-white font-medium inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi FAQ
            </button>
          </div>
          <div className="space-y-3">
            {faqs.map((f) => (
              <div key={f.id} className="border border-neutral-200 bg-white p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-black">{f.question}</span>
                    {f.showAsQuickPrompt && (
                      <span className="px-2 py-0.5 border border-black text-[10px]">Nút gợi ý nhanh</span>
                    )}
                    {f.relatedProductType && (
                      <span className="px-2 py-0.5 bg-[#FAFAFA] border border-neutral-300 text-[10px]">
                        Gợi ý SP: {PRODUCT_TYPE_LABEL[f.relatedProductType] || f.relatedProductType}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => openEditFaq(f)} className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer inline-flex items-center gap-1">
                      <Pencil className="w-3 h-3" /> Sửa
                    </button>
                    <button type="button" onClick={() => deleteFaq(f.id)} className="px-2.5 py-1 text-red-700 hover:text-red-900 cursor-pointer inline-flex items-center gap-1">
                      <Trash2 className="w-3 h-3" /> Xóa
                    </button>
                  </div>
                </div>
                <div className="text-neutral-500">Từ khóa khớp: <span className="font-mono text-black">{f.keywords}</span></div>
                <p className="text-neutral-700 whitespace-pre-line">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shipping Zone Modal */}
      {zoneModalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitZone} className="animate-modal-in bg-white border border-neutral-200 max-w-lg w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-black">{editingZoneId ? "Cập nhật khu vực vận chuyển" : "Thêm khu vực vận chuyển"}</h3>
              <button type="button" onClick={() => setZoneModalOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Tên tỉnh / thành phố" value={zoneForm.provinceName} onChange={(e) => setZoneForm({ ...zoneForm, provinceName: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder="Phí tiêu chuẩn (VNĐ)" value={zoneForm.standardFee} onChange={(e) => setZoneForm({ ...zoneForm, standardFee: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
              <input required placeholder="Thời gian dự kiến (VD: 2 - 4 ngày)" value={zoneForm.standardEta} onChange={(e) => setZoneForm({ ...zoneForm, standardEta: e.target.value })} className="px-3 py-2 border border-neutral-300" />
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={zoneForm.metro} onChange={(e) => setZoneForm({ ...zoneForm, metro: e.target.checked })} className="accent-black" />
                Khu vực nội thành
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={zoneForm.expressEnabled} onChange={(e) => setZoneForm({ ...zoneForm, expressEnabled: e.target.checked })} className="accent-black" />
                Hỗ trợ giao hỏa tốc
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={zoneForm.active} onChange={(e) => setZoneForm({ ...zoneForm, active: e.target.checked })} className="accent-black" />
                Hiển thị
              </label>
            </div>
            {zoneForm.expressEnabled && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Phí hỏa tốc (VNĐ)" value={zoneForm.expressFee} onChange={(e) => setZoneForm({ ...zoneForm, expressFee: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
                <input placeholder="ETA hỏa tốc (VD: 2 - 4 giờ)" value={zoneForm.expressEta} onChange={(e) => setZoneForm({ ...zoneForm, expressEta: e.target.value })} className="px-3 py-2 border border-neutral-300" />
              </div>
            )}
            <input required placeholder="Đơn vị vận chuyển (cách nhau dấu phẩy)" value={zoneForm.carriersText} onChange={(e) => setZoneForm({ ...zoneForm, carriersText: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setZoneModalOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Lưu</button>
            </div>
          </form>
        </div>
      )}

      {/* Policy Modal */}
      {policyModalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitPolicy} className="animate-modal-in bg-white border border-neutral-200 max-w-xl w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-black">{editingPolicyId ? "Sửa chính sách" : "Thêm chính sách"}</h3>
              <button type="button" onClick={() => setPolicyModalOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Slug (VD: returns, shipping)" value={policyForm.slug} onChange={(e) => setPolicyForm({ ...policyForm, slug: e.target.value })} className="px-3 py-2 border border-neutral-300 font-mono" />
              <input type="number" placeholder="Thứ tự" value={policyForm.sortOrder} onChange={(e) => setPolicyForm({ ...policyForm, sortOrder: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
            </div>
            <input required placeholder="Tiêu đề chính sách" value={policyForm.title} onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <textarea required rows={6} placeholder="Mỗi dòng là một mục gạch đầu dòng..." value={policyForm.content} onChange={(e) => setPolicyForm({ ...policyForm, content: e.target.value })} className="w-full p-3 border border-neutral-300" />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={policyForm.active} onChange={(e) => setPolicyForm({ ...policyForm, active: e.target.checked })} className="accent-black" />
              Hiển thị công khai
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPolicyModalOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Lưu</button>
            </div>
          </form>
        </div>
      )}

      {/* FAQ Modal */}
      {faqModalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitFaq} className="animate-modal-in bg-white border border-neutral-200 max-w-xl w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-black">{editingFaqId ? "Sửa câu hỏi FAQ" : "Thêm câu hỏi FAQ"}</h3>
              <button type="button" onClick={() => setFaqModalOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Câu hỏi hiển thị" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <input required placeholder="Từ khóa nhận diện (cách nhau dấu phẩy, VD: cod,ship,giao hàng)" value={faqForm.keywords} onChange={(e) => setFaqForm({ ...faqForm, keywords: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <textarea required rows={4} placeholder="Câu trả lời (hỗ trợ {storeName}, {codMaxAmount}, {reservationMinutes}, {returnWindowDays})" value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className="w-full p-3 border border-neutral-300" />
            <div className="grid grid-cols-2 gap-2">
              <select value={faqForm.relatedProductType} onChange={(e) => setFaqForm({ ...faqForm, relatedProductType: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white">
                <option value="">Không kèm sản phẩm gợi ý</option>
                <option value="SINGLE">Gợi ý Thẻ lẻ (SINGLE)</option>
                <option value="SEALED">Gợi ý Sealed</option>
                <option value="GRADED">Gợi ý Graded PSA/CGC</option>
                <option value="ACCESSORY">Gợi ý Phụ kiện</option>
              </select>
              <input type="number" placeholder="Thứ tự" value={faqForm.sortOrder} onChange={(e) => setFaqForm({ ...faqForm, sortOrder: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={faqForm.showAsQuickPrompt} onChange={(e) => setFaqForm({ ...faqForm, showAsQuickPrompt: e.target.checked })} className="accent-black" />
                Hiện nút gợi ý nhanh
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={faqForm.active} onChange={(e) => setFaqForm({ ...faqForm, active: e.target.checked })} className="accent-black" />
                Kích hoạt
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFaqModalOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Lưu</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
