"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ShieldCheck, Ticket, Coins, Truck, QrCode, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Address, CheckoutPreview, OrderRecord, Voucher } from "@/lib/types";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function CheckoutPage() {
  const { user, refreshCart, refreshUser, toast } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState<number | "NEW">("NEW");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [province, setProvince] = useState("TP. Hồ Chí Minh");
  const [fullAddress, setFullAddress] = useState("");
  const [shippingMethod, setShippingMethod] = useState("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState("VIETQR");
  const [voucherCode, setVoucherCode] = useState("");
  const [shippingVoucherCode, setShippingVoucherCode] = useState("");
  const [pointsToUse, setPointsToUse] = useState<number>(0);
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadPreview = useCallback(async (prov: string, shipMethod: string, vCode: string, sCode: string, pts: number) => {
    try {
      const res = await apiFetch<CheckoutPreview>("/api/v1/orders/preview", {
        method: "POST",
        body: JSON.stringify({
          province: prov,
          shippingMethod: shipMethod,
          voucherCode: vCode || null,
          shippingVoucherCode: sCode || null,
          pointsToUse: pts
        })
      });
      setPreview(res.data);
      if (!res.data.codAllowed && paymentMethod === "COD") {
        setPaymentMethod("VIETQR");
      }
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  }, [paymentMethod, toast]);

  useEffect(() => {
    if (!user) return;
    setReceiverName(user.fullName);
    setReceiverPhone(user.phone || "");

    Promise.all([
      apiFetch<Address[]>("/api/v1/auth/addresses"),
      apiFetch<Voucher[]>("/api/v1/vouchers/public")
    ]).then(([addrRes, vRes]) => {
      const addrs = addrRes.data || [];
      setAddresses(addrs);
      setVouchers(vRes.data || []);
      const def = addrs.find((a) => a.isDefault) || addrs[0];
      if (def) {
        setSelectedAddressId(def.id);
        setProvince(def.province);
        loadPreview(def.province, "STANDARD", "", "", 0);
      } else {
        loadPreview("TP. Hồ Chí Minh", "STANDARD", "", "", 0);
      }
    }).catch(() => {});
  }, [user, loadPreview]);

  const activeProvince = selectedAddressId === "NEW"
    ? province
    : addresses.find((a) => a.id === selectedAddressId)?.province || province;

  const applyPromos = () => {
    loadPreview(activeProvince, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse);
  };

  const placeOrder = async () => {
    setSubmitting(true);
    try {
      const body = {
        addressId: selectedAddressId !== "NEW" ? selectedAddressId : null,
        receiverName: selectedAddressId === "NEW" ? receiverName : null,
        receiverPhone: selectedAddressId === "NEW" ? receiverPhone : null,
        shippingProvince: selectedAddressId === "NEW" ? province : null,
        shippingAddressFull: selectedAddressId === "NEW" ? fullAddress : null,
        customerNote,
        paymentMethod,
        shippingMethod,
        voucherCode: preview?.appliedVoucherCode || null,
        shippingVoucherCode: preview?.appliedShippingVoucherCode || null,
        pointsToUse: preview?.pointsApplied || 0
      };
      const res = await apiFetch<OrderRecord>("/api/v1/orders", {
        method: "POST",
        body: JSON.stringify(body)
      });
      setCreatedOrder(res.data);
      await refreshCart();
      await refreshUser();
      toast("Đã tạo đơn hàng #" + res.data.orderCode);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const simulatePayment = async (success: boolean) => {
    if (!createdOrder) return;
    try {
      const res = await apiFetch<OrderRecord>(`/api/v1/payments/${createdOrder.orderCode}/simulate`, {
        method: "POST",
        body: JSON.stringify({ success })
      });
      setCreatedOrder(res.data);
      toast(res.message, success ? "success" : "error");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-stone-600 mb-4">Bạn cần đăng nhập trước khi đặt hàng.</p>
        <Link href="/login" className="px-5 py-2.5 rounded-xl bg-[#C12B2B] text-white font-bold text-sm">Đăng nhập</Link>
      </div>
    );
  }

  if (createdOrder) {
    const isPaid = createdOrder.paymentStatus === "PAID";
    const isFailed = createdOrder.paymentStatus === "FAILED";
    const needQr = createdOrder.status === "PENDING_PAYMENT" && !isPaid;

    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-[#E7E2D8] p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            {isFailed ? (
              <XCircle className="w-14 h-14 text-[#C12B2B] mx-auto" />
            ) : (
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            )}
            <h1 className="text-2xl font-black text-stone-900">
              {isPaid
                ? "Đã nhận thanh toán & xác nhận đơn!"
                : isFailed
                ? "Thanh toán chưa thành công"
                : createdOrder.paymentMethod === "COD"
                ? "Đặt hàng thành công!"
                : "Quét mã VietQR để hoàn tất đơn"}
            </h1>
            <p className="text-sm text-stone-500">
              Mã đơn: <strong className="text-stone-900">{createdOrder.orderCode}</strong> • Trạng thái:{" "}
              <strong className="text-[#C12B2B]">{createdOrder.status}</strong>
            </p>
          </div>

          {needQr && createdOrder.paymentInfo && (
            <div className="grid sm:grid-cols-2 gap-6 items-center bg-[#FAF9F6] rounded-2xl p-5 border border-[#E7E2D8]">
              <div className="text-center">
                {createdOrder.paymentInfo.qrUrl && (
                  <img
                    src={createdOrder.paymentInfo.qrUrl}
                    alt="VietQR"
                    className="w-56 mx-auto rounded-xl border bg-white p-2 shadow-sm"
                  />
                )}
                <div className="text-[11px] text-[#9A6700] font-bold mt-2">
                  Shop giữ hàng đến: {formatDateTime(createdOrder.paymentExpiresAt)}
                </div>
              </div>
              <div className="space-y-2 text-xs text-stone-700">
                <div className="font-bold text-sm flex items-center gap-1.5 text-stone-900">
                  <QrCode className="w-4 h-4 text-[#C12B2B]" /> Thông tin chuyển khoản
                </div>
                <div>Ngân hàng: <strong>{createdOrder.paymentInfo.bankId}</strong></div>
                <div>Số tài khoản: <strong>{createdOrder.paymentInfo.accountNo}</strong></div>
                <div>Chủ tài khoản: <strong>{createdOrder.paymentInfo.accountName}</strong></div>
                <div>Số tiền: <strong className="text-[#C12B2B] text-sm">{formatVnd(createdOrder.grandTotal)}</strong></div>
                <div>Nội dung: <code className="bg-amber-100 px-2 py-0.5 rounded font-bold">{createdOrder.paymentInfo.transferContent}</code></div>

                <div className="pt-3 border-t border-stone-200 space-y-2">
                  <div className="text-[11px] text-stone-500 font-semibold">Thử nghiệm xác nhận chuyển khoản:</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => simulatePayment(true)}
                      className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                    >
                      Xác nhận đã chuyển
                    </button>
                    <button
                      onClick={() => simulatePayment(false)}
                      className="flex-1 py-2 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold"
                    >
                      Báo lỗi giao dịch
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <Link href="/account" className="px-5 py-2.5 rounded-xl bg-[#1C1917] text-white font-bold text-sm">
              Xem đơn hàng của tôi
            </Link>
            <Link href="/products" className="px-5 py-2.5 rounded-xl border border-[#E5DFD5] font-bold text-sm text-stone-700">
              Xem thêm thẻ khác
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black text-stone-900 mb-6">Thanh toán đơn hàng</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Address */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
            <h2 className="font-extrabold text-base text-stone-900">1. Địa chỉ nhận hàng</h2>
            {addresses.length > 0 && (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                      selectedAddressId === a.id ? "border-[#C12B2B] bg-[#FDF2F2]/60" : "border-[#E5DFD5]"
                    }`}
                  >
                    <input
                      type="radio"
                      checked={selectedAddressId === a.id}
                      onChange={() => {
                        setSelectedAddressId(a.id);
                        loadPreview(a.province, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse);
                      }}
                      className="mt-1"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-stone-900">
                        {a.receiverName} • {a.phone}{" "}
                        {a.isDefault && <span className="ml-1 px-1.5 py-0.5 bg-stone-200 text-stone-700 rounded text-[10px]">Mặc định</span>}
                      </div>
                      <div className="text-stone-600 mt-0.5">{a.fullAddress}</div>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-semibold text-[#C12B2B] cursor-pointer pt-1">
                  <input
                    type="radio"
                    checked={selectedAddressId === "NEW"}
                    onChange={() => setSelectedAddressId("NEW")}
                  />
                  Giao tới địa chỉ khác
                </label>
              </div>
            )}

            {selectedAddressId === "NEW" && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <input
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Họ tên người nhận *"
                  className="px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                />
                <input
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="Số điện thoại (09...) *"
                  className="px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                />
                <select
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    loadPreview(e.target.value, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse);
                  }}
                  className="px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                >
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh (Có giao hỏa tốc)</option>
                  <option value="Hà Nội">Hà Nội (Có giao hỏa tốc)</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Bình Dương">Bình Dương</option>
                  <option value="Đồng Nai">Đồng Nai</option>
                </select>
                <input
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện *"
                  className="px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                />
              </div>
            )}
          </div>

          {/* 2. Shipping */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-3">
            <h2 className="font-extrabold text-base flex items-center gap-2 text-stone-900">
              <Truck className="w-5 h-5 text-[#C12B2B]" /> 2. Hình thức giao hàng
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {(preview?.availableShippingOptions || []).map((opt) => (
                <label
                  key={opt.method}
                  className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 ${
                    shippingMethod === opt.method ? "border-[#C12B2B] bg-[#FDF2F2]/60" : "border-[#E5DFD5]"
                  }`}
                >
                  <input
                    type="radio"
                    checked={shippingMethod === opt.method}
                    onChange={() => {
                      setShippingMethod(opt.method);
                      loadPreview(activeProvince, opt.method, voucherCode, shippingVoucherCode, pointsToUse);
                    }}
                    className="mt-1"
                  />
                  <div className="text-xs flex-1">
                    <div className="font-bold text-stone-900">{opt.label}</div>
                    <div className="text-stone-500 mt-0.5">Dự kiến: {opt.eta}</div>
                    <div className="font-extrabold text-[#C12B2B] mt-1">{formatVnd(opt.fee)}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 3. Vouchers & Points */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
            <h2 className="font-extrabold text-base flex items-center gap-2 text-stone-900">
              <Ticket className="w-5 h-5 text-amber-600" /> 3. Mã giảm giá &amp; Điểm thưởng
            </h2>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-stone-700">Mã giảm tiền hàng</label>
                <select
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                >
                  <option value="">-- Không áp dụng --</option>
                  {vouchers.filter((v) => v.voucherType !== "FREE_SHIPPING" && v.usableNow).map((v) => (
                    <option key={v.id} value={v.code}>{v.code} — {v.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700">Mã giảm phí ship</label>
                <select
                  value={shippingVoucherCode}
                  onChange={(e) => setShippingVoucherCode(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6]"
                >
                  <option value="">-- Không áp dụng --</option>
                  {vouchers.filter((v) => v.voucherType === "FREE_SHIPPING" && v.usableNow).map((v) => (
                    <option key={v.id} value={v.code}>{v.code} — {v.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FEF9EC] border border-[#F3DFA2] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-600" />
                <div>
                  <div className="font-bold text-stone-900">Dùng điểm Xu (1 Xu = 1₫)</div>
                  <div className="text-stone-600">
                    Đang có: <strong>{(preview?.userPointBalance ?? user.pointBalance).toLocaleString()}</strong> • Dùng tối đa cho đơn này:{" "}
                    <strong>{(preview?.maxUsablePoints ?? 0).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={preview?.maxUsablePoints ?? 0}
                  value={pointsToUse}
                  onChange={(e) => setPointsToUse(Math.max(0, Number(e.target.value)))}
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-bold"
                />
                <button
                  type="button"
                  onClick={applyPromos}
                  className="px-4 py-2 rounded-xl bg-[#1C1917] hover:bg-[#C12B2B] text-white font-bold transition"
                >
                  Áp dụng
                </button>
              </div>
            </div>
          </div>

          {/* 4. Payment */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-3">
            <h2 className="font-extrabold text-base flex items-center gap-2 text-stone-900">
              <ShieldCheck className="w-5 h-5 text-emerald-700" /> 4. Thanh toán
            </h2>
            <div className="space-y-2.5 text-xs">
              {[
                { id: "VIETQR", title: "Chuyển khoản VietQR", desc: "Quét mã thanh toán nhanh, giữ chỗ hàng trong 15 phút." },
                { id: "MOMO", title: "Ví MoMo", desc: "Thanh toán qua ứng dụng MoMo." },
                { id: "COD", title: "Thanh toán khi nhận hàng (COD)", desc: "Kiểm tra hàng rồi thanh toán (áp dụng đơn có sẵn từ 3.000.000₫ trở xuống)." }
              ].map((m) => {
                const disabled = m.id === "COD" && preview && !preview.codAllowed;
                return (
                  <label
                    key={m.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                      disabled
                        ? "bg-stone-50 border-stone-200 opacity-60 cursor-not-allowed"
                        : paymentMethod === m.id
                        ? "border-[#C12B2B] bg-[#FDF2F2]/60 cursor-pointer"
                        : "border-[#E5DFD5] cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      disabled={Boolean(disabled)}
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="mt-1"
                    />
                    <div>
                      <div className="font-bold text-stone-900">{m.title}</div>
                      <div className="text-stone-500 mt-0.5">{m.desc}</div>
                      {disabled && preview?.codDisabledReason && (
                        <div className="mt-1 text-[#C12B2B] font-semibold flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> {preview.codDisabledReason}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
            <textarea
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder="Ghi chú cho shop (VD: giao giờ hành chính...)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] text-xs mt-2"
              rows={2}
            />
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 h-fit space-y-4 sticky top-28">
          <h2 className="font-extrabold text-lg text-stone-900">Tóm tắt đơn hàng</h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {(preview?.items || []).map((item) => (
              <div key={item.variantId} className="flex gap-2.5 text-xs border-b border-stone-100 pb-2.5">
                <img src={item.productImage || ""} alt={item.productName} className="w-10 h-12 object-contain" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold line-clamp-1 text-stone-900">{item.productName}</div>
                  <div className="text-stone-500">{item.variantSummary} × {item.quantity}</div>
                </div>
                <div className="font-bold">{formatVnd(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs border-t border-stone-100 pt-3">
            <div className="flex justify-between">
              <span className="text-stone-500">Tiền hàng</span>
              <span className="font-semibold">{formatVnd(preview?.subtotal)}</span>
            </div>
            {(preview?.voucherDiscount || 0) > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Mã {preview?.appliedVoucherCode}</span>
                <span>-{formatVnd(preview?.voucherDiscount)}</span>
              </div>
            )}
            {(preview?.pointDiscount || 0) > 0 && (
              <div className="flex justify-between text-[#9A6700] font-semibold">
                <span>Dùng {preview?.pointsApplied} Xu</span>
                <span>-{formatVnd(preview?.pointDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-500">Phí vận chuyển</span>
              <span>+{formatVnd(preview?.shippingFee)}</span>
            </div>
            {(preview?.shippingDiscount || 0) > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Freeship ({preview?.appliedShippingVoucherCode})</span>
                <span>-{formatVnd(preview?.shippingDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-stone-900 border-t border-stone-200 pt-3">
              <span>Cần thanh toán</span>
              <span className="text-[#C12B2B]">{formatVnd(preview?.grandTotal)}</span>
            </div>
          </div>

          <button
            disabled={submitting || !preview || preview.items.length === 0}
            onClick={placeOrder}
            className="w-full py-3.5 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold text-sm disabled:bg-stone-300 transition"
          >
            {submitting ? "Đang tạo đơn..." : "Đặt hàng ngay"}
          </button>
        </div>
      </div>
    </div>
  );
}
