"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, RefreshCw, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { EmailLogItem } from "@/lib/types";
import { EMAIL_STATUS_LABEL, EMAIL_TYPE_LABEL, formatDateTime } from "@/lib/format";
import { useApp } from "@/context/AppContext";

const MAIL_TYPE_FILTERS = [
  { id: "ALL", label: "Tất cả" },
  { id: "OTP", label: "OTP" },
  { id: "ORDER_CREATED", label: "Đơn hàng mới" },
  { id: "PAYMENT_CONFIRMED", label: "Thanh toán" },
  { id: "ORDER_STATUS", label: "Trạng thái đơn" },
  { id: "WELCOME", label: "Chào mừng" },
  { id: "PASSWORD_RESET", label: "Đặt lại MK" }
];

export default function EmailsTab() {
  const { toast } = useApp();
  const [emails, setEmails] = useState<EmailLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<EmailLogItem | null>(null);

  const loadEmails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<EmailLogItem[]>("/api/v1/admin/notifications/emails");
      setEmails(res.data || []);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadEmails();
  }, [loadEmails]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedEmail(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(() => {
    let smtp = 0;
    let simulated = 0;
    let failed = 0;
    for (const e of emails) {
      if (e.deliveryStatus === "SENT_SMTP") smtp++;
      else if (e.deliveryStatus === "FAILED") failed++;
      else simulated++;
    }
    return { total: emails.length, smtp, simulated, failed };
  }, [emails]);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return emails.filter((e) => {
      if (typeFilter !== "ALL" && e.mailType !== typeFilter) return false;
      if (!kw) return true;
      return (
        e.recipientEmail.toLowerCase().includes(kw) ||
        e.subject.toLowerCase().includes(kw) ||
        (e.referenceCode || "").toLowerCase().includes(kw)
      );
    });
  }, [emails, typeFilter, search]);

  return (
    <div className="space-y-5 animate-tab-panel">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="border border-neutral-200 bg-white p-4">
          <div className="text-neutral-500">Tổng email đã ghi nhận</div>
          <div className="text-xl font-bold text-black mt-1">{counts.total}</div>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <div className="text-neutral-500">Gửi SMTP thành công</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{counts.smtp}</div>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <div className="text-neutral-500">Lưu hộp thư hệ thống</div>
          <div className="text-xl font-bold text-black mt-1">{counts.simulated}</div>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <div className="text-neutral-500">Lỗi gửi SMTP</div>
          <div className="text-xl font-bold text-red-700 mt-1">{counts.failed}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="border border-neutral-200 bg-[#FAFAFA] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {MAIL_TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.id;
              const cnt = f.id === "ALL" ? emails.length : emails.filter((e) => e.mailType === f.id).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`px-2.5 py-1 border font-medium cursor-pointer transition-colors ${
                    active ? "bg-black text-white border-black" : "bg-white text-neutral-700 border-neutral-200 hover:border-black"
                  }`}
                >
                  {f.label} ({cnt})
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={loadEmails}
            className="px-3 py-1.5 border border-neutral-300 bg-white hover:border-black text-black font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Làm mới
          </button>
        </div>

        <div className="relative max-w-md">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo email người nhận, tiêu đề hoặc mã đơn..."
            className="w-full pl-3 pr-9 py-2 border border-neutral-300 bg-white focus:border-black"
          />
          <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
        </div>
      </div>

      {/* Table */}
      {loading && emails.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
          Đang tải nhật ký email...
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
          Không có email nào phù hợp bộ lọc.
        </div>
      ) : (
        <div className="border border-neutral-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#FAFAFA] border-b border-neutral-200 text-neutral-600 uppercase text-[11px]">
                <th className="p-3 font-medium">Thời gian</th>
                <th className="p-3 font-medium">Người nhận</th>
                <th className="p-3 font-medium">Loại email</th>
                <th className="p-3 font-medium">Tiêu đề / Mã tham chiếu</th>
                <th className="p-3 font-medium">Trạng thái</th>
                <th className="p-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filtered.map((em) => (
                <tr key={em.id} className="hover:bg-[#FAFAFA] transition-colors">
                  <td className="p-3 text-neutral-500 whitespace-nowrap">{formatDateTime(em.createdAt)}</td>
                  <td className="p-3 font-medium text-black whitespace-nowrap">{em.recipientEmail}</td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black text-[10px] font-medium">
                      {EMAIL_TYPE_LABEL[em.mailType] || em.mailType}
                    </span>
                  </td>
                  <td className="p-3 min-w-[240px]">
                    <div className="font-medium text-black line-clamp-1">{em.subject}</div>
                    {em.referenceCode && (
                      <div className="text-[11px] font-mono text-neutral-500 mt-0.5">Mã: {em.referenceCode}</div>
                    )}
                    {em.errorMessage && (
                      <div className="text-[11px] text-red-700 mt-0.5 line-clamp-1">Lỗi: {em.errorMessage}</div>
                    )}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 border text-[10px] font-medium ${
                      em.deliveryStatus === "SENT_SMTP"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : em.deliveryStatus === "FAILED"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-neutral-200 bg-[#FAFAFA] text-neutral-700"
                    }`}>
                      {EMAIL_STATUS_LABEL[em.deliveryStatus] || em.deliveryStatus}
                    </span>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedEmail(em)}
                      className="px-2.5 py-1 border border-black text-black hover:bg-black hover:text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Mail className="w-3 h-3" /> Xem HTML
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* HTML Preview Modal */}
      {selectedEmail && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-modal-in bg-white border border-neutral-200 max-w-2xl w-full p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black text-[10px] font-medium">
                    {EMAIL_TYPE_LABEL[selectedEmail.mailType] || selectedEmail.mailType}
                  </span>
                  <span className="text-neutral-500">{formatDateTime(selectedEmail.createdAt)}</span>
                </div>
                <h3 className="font-semibold text-sm text-black">{selectedEmail.subject}</h3>
                <div className="text-neutral-500">
                  Người nhận: <strong className="text-black">{selectedEmail.recipientEmail}</strong>
                  {selectedEmail.referenceCode && <> · Mã: <span className="font-mono">{selectedEmail.referenceCode}</span></>}
                </div>
                {selectedEmail.errorMessage && (
                  <div className="text-red-700">Lỗi SMTP: {selectedEmail.errorMessage}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmail(null)}
                className="p-1 text-neutral-500 hover:text-black cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              srcDoc={selectedEmail.htmlContent}
              sandbox=""
              title={selectedEmail.subject}
              className="w-full h-[500px] border border-neutral-200 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
