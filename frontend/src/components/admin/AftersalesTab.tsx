"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

export interface AdminReturn {
  id: number;
  orderCode: string;
  customerEmail: string;
  reasonCode: string;
  description: string;
  evidenceUrls: string[];
  refundMethod: string;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountHolder?: string;
  refundAmount: number;
  refundTxRef?: string;
  status: string;
  adminNote?: string;
  createdAt: string;
}

interface AdminReview {
  id: number;
  productId: number;
  productName: string;
  userName: string;
  userEmail: string;
  rating: number;
  content: string;
  imageUrls: string[];
  status: string;
  createdAt: string;
}

interface AftersalesTabProps {
  returns: AdminReturn[];
  onReloadReturns: () => void;
}

export default function AftersalesTab({ returns, onReloadReturns }: AftersalesTabProps) {
  const { toast } = useApp();
  const [subTab, setSubTab] = useState<"returns" | "reviews">("returns");
  const [reviews, setReviews] = useState<AdminReview[]>([]);

  const [processing, setProcessing] = useState<{ item: AdminReturn; action: "APPROVE" | "REJECT" | "REFUND" } | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [refundTxRef, setRefundTxRef] = useState("");
  const [restockItems, setRestockItems] = useState(true);

  const loadReviews = useCallback(() => {
    apiFetch<AdminReview[]>("/api/v1/admin/reviews").then((r) => setReviews(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (subTab === "reviews") loadReviews();
  }, [subTab, loadReviews]);

  const openActionModal = (item: AdminReturn, action: "APPROVE" | "REJECT" | "REFUND") => {
    setProcessing({ item, action });
    setAdminNote(
      action === "REFUND"
        ? "Đã kiểm tra video mở hộp và hoàn tiền"
        : action === "APPROVE"
        ? "Đồng ý đổi trả, chờ khách gửi lại hàng"
        : "Video mở hộp chưa đủ điều kiện"
    );
    setRefundTxRef(item.refundMethod === "BANK_TRANSFER" ? "REF-" + Date.now() : "");
    setRestockItems(action === "REFUND");
  };

  const confirmProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processing) return;
    try {
      await apiFetch(`/api/v1/admin/returns/${processing.item.id}/process`, {
        method: "POST",
        body: JSON.stringify({
          action: processing.action,
          adminNote: adminNote.trim(),
          refundTxRef: refundTxRef.trim() || null,
          restockItems
        })
      });
      toast("Đã cập nhật yêu cầu đổi trả.");
      setProcessing(null);
      onReloadReturns();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleReview = async (rev: AdminReview) => {
    const next = rev.status === "APPROVED" ? "HIDDEN" : "APPROVED";
    try {
      await apiFetch(`/api/v1/admin/reviews/${rev.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next })
      });
      toast(next === "HIDDEN" ? "Đã ẩn đánh giá và tính lại điểm sản phẩm." : "Đã hiện lại đánh giá.");
      loadReviews();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6 animate-tab-panel">
      <SlidingTabs
        tabs={[
          { id: "returns", label: `Yêu cầu đổi trả (${returns.length})` },
          { id: "reviews", label: `Kiểm duyệt đánh giá (${reviews.length})` }
        ]}
        activeId={subTab}
        onChange={setSubTab}
        variant="pill"
      />

      {subTab === "returns" && (
        <div className="space-y-3 animate-tab-panel">
          {returns.length === 0 ? (
            <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">Chưa có yêu cầu đổi trả nào.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="bg-white border border-neutral-200 p-5 text-xs space-y-2.5">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="font-semibold text-sm text-black">Đơn #{r.orderCode}</span>
                    <span className="ml-2 text-neutral-500">{r.customerEmail} · {r.reasonCode} · {formatDateTime(r.createdAt)}</span>
                  </div>
                  <span className="px-2.5 py-0.5 border border-neutral-300 bg-[#FAFAFA] text-black font-medium">{r.status}</span>
                </div>

                <p className="text-neutral-700">{r.description}</p>

                {/* Evidence links */}
                {r.evidenceUrls?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-neutral-500">Minh chứng mở hộp:</span>
                    {r.evidenceUrls.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 border border-neutral-300 bg-[#FAFAFA] hover:border-black text-black"
                      >
                        Video/Ảnh #{idx + 1} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="p-3 bg-[#FAFAFA] border border-neutral-100 space-y-1">
                  <div>
                    Hoàn: <strong className="text-black">{formatVnd(r.refundAmount)}</strong> · Phương thức: <strong className="text-black">{r.refundMethod}</strong>
                    {r.refundTxRef && <span className="ml-2 text-neutral-500">Mã GD: {r.refundTxRef}</span>}
                  </div>
                  {r.refundMethod === "BANK_TRANSFER" && (
                    <div className="text-neutral-700">
                      Ngân hàng: <strong className="text-black">{r.bankName}</strong> · STK: <strong className="text-black">{r.bankAccountNo}</strong> · Chủ TK: <strong className="text-black">{r.bankAccountHolder}</strong>
                    </div>
                  )}
                  {r.adminNote && <div className="text-neutral-600">Ghi chú xử lý: {r.adminNote}</div>}
                </div>

                {(r.status === "PENDING" || r.status === "APPROVED") && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.status === "PENDING" && (
                      <button onClick={() => openActionModal(r, "APPROVE")} className="px-3 py-1.5 border border-black text-black hover:bg-neutral-100 font-medium cursor-pointer">
                        Duyệt
                      </button>
                    )}
                    <button onClick={() => openActionModal(r, "REFUND")} className="px-3 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer">
                      Hoàn tiền &amp; Nhập kho
                    </button>
                    {r.status === "PENDING" && (
                      <button onClick={() => openActionModal(r, "REJECT")} className="px-3 py-1.5 border border-red-300 text-red-700 hover:border-red-600 font-medium cursor-pointer">
                        Từ chối
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === "reviews" && (
        <div className="space-y-3 animate-tab-panel">
          {reviews.length === 0 ? (
            <div className="border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">Chưa có đánh giá nào.</div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="bg-white border border-neutral-200 p-4 flex flex-wrap justify-between items-start gap-3 text-xs">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-black">{rev.productName}</span>
                    <span className="inline-flex items-center gap-0.5 text-black">
                      <Star className="w-3 h-3 fill-black text-black" /> {rev.rating}
                    </span>
                    <span className={`px-2 py-0.5 border text-[10px] font-medium ${rev.status === "APPROVED" ? "border-black text-black" : "border-neutral-300 text-neutral-500 bg-neutral-100"}`}>
                      {rev.status === "APPROVED" ? "Hiển thị" : "Đã ẩn"}
                    </span>
                  </div>
                  <div className="text-neutral-500">{rev.userName} ({rev.userEmail}) · {formatDateTime(rev.createdAt)}</div>
                  <p className="text-neutral-800">{rev.content}</p>
                </div>
                <button
                  onClick={() => toggleReview(rev)}
                  className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black font-medium cursor-pointer"
                >
                  {rev.status === "APPROVED" ? "Ẩn đánh giá" : "Hiện lại"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Process Return Modal */}
      {processing && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={confirmProcessReturn} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-semibold text-base text-black">
              {processing.action === "REFUND" ? "Hoàn tiền đơn" : processing.action === "APPROVE" ? "Duyệt đổi trả" : "Từ chối đổi trả"} — #{processing.item.orderCode}
            </h3>
            <textarea required rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Ghi chú xử lý..." className="w-full p-3 border border-neutral-300" />
            {processing.action === "REFUND" && (
              <>
                {processing.item.refundMethod === "BANK_TRANSFER" && (
                  <input required value={refundTxRef} onChange={(e) => setRefundTxRef(e.target.value)} placeholder="Mã giao dịch chuyển khoản hoàn tiền *" className="w-full px-3 py-2 border border-neutral-300" />
                )}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={restockItems} onChange={(e) => setRestockItems(e.target.checked)} className="accent-black" />
                  <span>Nhập lại tồn kho các sản phẩm trong đơn</span>
                </label>
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProcessing(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Xác nhận</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
