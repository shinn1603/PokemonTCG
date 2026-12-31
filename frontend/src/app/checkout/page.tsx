"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { QrCode, CheckCircle2, XCircle, AlertCircle, X, ShieldCheck, Mail } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Address, CheckoutPreview, OrderRecord, OtpSendResult, Voucher } from "@/lib/types";
import { formatDateTime, formatNumber, formatVnd, ORDER_STATUS_META } from "@/lib/format";
import { useApp } from "@/context/AppContext";

interface DirectItem {
  variantId: number;
  quantity: number;
}

const VN_PHONE_REGEX = /^(03|05|07|08|09)[0-9]{8}$/;

export default function CheckoutPage() {
  const { user, storeConfig, refreshCart, refreshUser, toast } = useApp();
  const provinceList = (storeConfig?.shippingZones || []).map((z) => z.provinceName);
  const defaultProvince = provinceList[0] || "TP. Hồ Chí Minh";
  const codMaxAmount = storeConfig?.codMaxAmount ?? 3000000;
  const reservationMinutes = storeConfig?.reservationMinutes ?? 15;
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [directItems, setDirectItems] = useState<DirectItem[] | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState<number | "NEW">("NEW");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [province, setProvince] = useState(defaultProvince);
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [shippingMethod, setShippingMethod] = useState("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState("VIETQR");
  const [voucherCode, setVoucherCode] = useState("");
  const [manualVoucher, setManualVoucher] = useState("");
  const [shippingVoucherCode, setShippingVoucherCode] = useState("");
  const [pointsToUse, setPointsToUse] = useState<number>(0);
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Order Confirmation OTP modal state
  const [orderOtpOpen, setOrderOtpOpen] = useState(false);
  const [orderOtpCode, setOrderOtpCode] = useState("");
  const [orderOtpCooldown, setOrderOtpCooldown] = useState(0);
  const [orderOtpDevHint, setOrderOtpDevHint] = useState<string | null>(null);
  const [orderOtpMailLive, setOrderOtpMailLive] = useState(false);
  const [sendingOrderOtp, setSendingOrderOtp] = useState(false);
  const [orderOtpError, setOrderOtpError] = useState<string | null>(null);
  const [pendingAddressFull, setPendingAddressFull] = useState<string | null>(null);

  // Transfer Payment Confirmation OTP state (post-order VietQR screen)
  const [payOtpCode, setPayOtpCode] = useState("");
  const [payOtpSent, setPayOtpSent] = useState(false);
  const [payOtpCooldown, setPayOtpCooldown] = useState(0);
  const [payOtpDevHint, setPayOtpDevHint] = useState<string | null>(null);
  const [sendingPayOtp, setSendingPayOtp] = useState(false);
  const [confirmingPay, setConfirmingPay] = useState(false);

  const directItemsRef = useRef<DirectItem[] | null>(null);
  directItemsRef.current = directItems;
  const createdOrderRef = useRef<OrderRecord | null>(null);
  createdOrderRef.current = createdOrder;
  const initializedUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = "Thanh toán | PokéVault Store";
  }, []);

  useEffect(() => {
    if (orderOtpCooldown <= 0) return;
    const t = setInterval(() => setOrderOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [orderOtpCooldown]);

  useEffect(() => {
    if (payOtpCooldown <= 0) return;
    const t = setInterval(() => setPayOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [payOtpCooldown]);

  const loadPreview = useCallback(async (
    prov: string,
    shipMethod: string,
    vCode: string,
    sCode: string,
    pts: number,
    overrideDirect?: DirectItem[] | null
  ) => {
    if (createdOrderRef.current) return false;
    setPromoError(null);
    const itemsToSend = overrideDirect !== undefined ? overrideDirect : directItemsRef.current;
    try {
      const res = await apiFetch<CheckoutPreview>("/api/v1/orders/preview", {
        method: "POST",
        body: JSON.stringify({
          directItems: itemsToSend && itemsToSend.length > 0 ? itemsToSend : null,
          province: prov,
          shippingMethod: shipMethod,
          voucherCode: vCode || null,
          shippingVoucherCode: sCode || null,
          pointsToUse: pts
        })
      });
      setPreview(res.data);
      if (!res.data.codAllowed) {
        setPaymentMethod((prev) => (prev === "COD" ? "VIETQR" : prev));
      }
      return true;
    } catch (e: unknown) {
      const msg = (e as Error).message;
      setPromoError(msg);
      toast(msg, "error");
      return false;
    }
  }, [toast]);

  useEffect(() => {
    if (!user) {
      initializedUserIdRef.current = null;
      return;
    }
    if (createdOrderRef.current || initializedUserIdRef.current === user.id) return;
    initializedUserIdRef.current = user.id;

    setReceiverName(user.fullName);
    setReceiverPhone(user.phone || "");

    let initialDirect: DirectItem[] | null = null;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "selected") {
        try {
          const raw = sessionStorage.getItem("pv_checkout_direct_items");
          const parsed = raw ? (JSON.parse(raw) as DirectItem[]) : null;
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialDirect = parsed;
            setDirectItems(parsed);
          }
        } catch {}
      } else {
        sessionStorage.removeItem("pv_checkout_direct_items");
      }
    }

    Promise.all([
      apiFetch<Address[]>("/api/v1/auth/addresses"),
      apiFetch<Voucher[]>("/api/v1/vouchers/public"),
      apiFetch<Voucher[]>("/api/v1/vouchers/my").catch(() => ({ data: [] as Voucher[] }))
    ]).then(([addrRes, pubRes, myRes]) => {
      const addrs = addrRes.data || [];
      setAddresses(addrs);

      const mergedMap = new Map<string, Voucher>();
      for (const v of myRes.data || []) {
        mergedMap.set(v.code, { ...v, savedByUser: true });
      }
      for (const v of pubRes.data || []) {
        const existing = mergedMap.get(v.code);
        mergedMap.set(v.code, existing ? { ...v, savedByUser: true } : v);
      }
      setVouchers(Array.from(mergedMap.values()));

      const def = addrs.find((a) => a.isDefault) || addrs[0];
      if (def) {
        setSelectedAddressId(def.id);
        setProvince(def.province);
        loadPreview(def.province, "STANDARD", "", "", 0, initialDirect);
      } else {
        loadPreview("TP. Hồ Chí Minh", "STANDARD", "", "", 0, initialDirect);
      }
    }).catch(() => {});
  }, [user, loadPreview]);

  const activeProvince = selectedAddressId === "NEW"
    ? province
    : addresses.find((a) => a.id === selectedAddressId)?.province || province;

  const applyManualVoucher = async () => {
    const code = manualVoucher.trim().toUpperCase();
    if (!code) return;
    const ok = await loadPreview(activeProvince, shippingMethod, code, shippingVoucherCode, pointsToUse);
    if (ok) {
      setVoucherCode(code);
    }
  };

  const clearDiscountVoucher = () => {
    setVoucherCode("");
    setManualVoucher("");
    setPromoError(null);
    loadPreview(activeProvince, shippingMethod, "", shippingVoucherCode, pointsToUse);
  };

  const applyPromos = (overridePoints?: number) => {
    const nextPts = overridePoints !== undefined ? overridePoints : pointsToUse;
    setPointsToUse(nextPts);
    loadPreview(activeProvince, shippingMethod, voucherCode, shippingVoucherCode, nextPts);
  };

  const switchToFullCart = () => {
    sessionStorage.removeItem("pv_checkout_direct_items");
    setDirectItems(null);
    loadPreview(activeProvince, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse, null);
  };

  const sendOrderOtp = async () => {
    setOrderOtpError(null);
    setSendingOrderOtp(true);
    try {
      const res = await apiFetch<OtpSendResult>("/api/v1/orders/otp/send", { method: "POST" });
      setOrderOtpCooldown(res.data.cooldownSeconds || 30);
      setOrderOtpDevHint(res.data.devOtpCode || null);
      setOrderOtpMailLive(Boolean(res.data.mailEnabled));
      toast(
        res.data.mailEnabled
          ? `Đã gửi mã OTP đặt hàng tới ${res.data.email}.`
          : `Đã tạo mã OTP xác thực đặt hàng cho ${res.data.email}.`
      );
      return true;
    } catch (e: unknown) {
      const msg = (e as Error).message;
      setOrderOtpError(msg);
      toast(msg, "error");
      return false;
    } finally {
      setSendingOrderOtp(false);
    }
  };

  const initiateOrderWithOtp = async () => {
    setAddressError(null);
    let assembledAddress: string | null = null;
    if (selectedAddressId === "NEW") {
      if (!receiverName.trim()) {
        setAddressError("Vui lòng nhập họ tên người nhận.");
        return;
      }
      if (!VN_PHONE_REGEX.test(receiverPhone.trim())) {
        setAddressError("Số điện thoại nhận hàng Việt Nam không hợp lệ (10 số, đầu 03/05/07/08/09).");
        return;
      }
      if (!streetAddress.trim() || !district.trim() || !ward.trim()) {
        setAddressError("Vui lòng nhập đầy đủ Quận/Huyện, Phường/Xã và Số nhà, tên đường.");
        return;
      }
      assembledAddress = `${streetAddress.trim()}, ${ward.trim()}, ${district.trim()}, ${province}`;
    }

    setPendingAddressFull(assembledAddress);
    setOrderOtpCode("");
    setOrderOtpError(null);
    setOrderOtpOpen(true);
    if (orderOtpCooldown === 0) {
      await sendOrderOtp();
    }
  };

  const confirmPlaceOrderWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[0-9]{6}$/.test(orderOtpCode.trim())) {
      setOrderOtpError("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }
    setOrderOtpError(null);
    setSubmitting(true);
    try {
      const body = {
        directItems: directItems && directItems.length > 0 ? directItems : null,
        addressId: selectedAddressId !== "NEW" ? selectedAddressId : null,
        receiverName: selectedAddressId === "NEW" ? receiverName.trim() : null,
        receiverPhone: selectedAddressId === "NEW" ? receiverPhone.trim() : null,
        shippingProvince: selectedAddressId === "NEW" ? province : null,
        shippingAddressFull: pendingAddressFull,
        customerNote,
        paymentMethod,
        shippingMethod,
        voucherCode: preview?.appliedVoucherCode || null,
        shippingVoucherCode: preview?.appliedShippingVoucherCode || null,
        pointsToUse: preview?.pointsApplied || 0,
        otpCode: orderOtpCode.trim()
      };
      const res = await apiFetch<OrderRecord>("/api/v1/orders", {
        method: "POST",
        body: JSON.stringify(body)
      });
      sessionStorage.removeItem("pv_checkout_direct_items");
      setDirectItems(null);
      setOrderOtpOpen(false);
      setOrderOtpCode("");
      createdOrderRef.current = res.data;
      setCreatedOrder(res.data);
      await refreshCart();
      await refreshUser();
      toast("Đã tạo đơn hàng #" + res.data.orderCode + " và gửi email xác nhận.");
    } catch (e: unknown) {
      const msg = (e as Error).message;
      setOrderOtpError(msg);
      toast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const sendTransferOtp = async () => {
    if (!createdOrder) return;
    setSendingPayOtp(true);
    try {
      const res = await apiFetch<OtpSendResult>(`/api/v1/payments/${createdOrder.orderCode}/otp/send`, { method: "POST" });
      setPayOtpSent(true);
      setPayOtpCooldown(res.data.cooldownSeconds || 30);
      setPayOtpDevHint(res.data.devOtpCode || null);
      toast(
        res.data.mailEnabled
          ? `Đã gửi mã OTP xác nhận chuyển khoản tới ${res.data.email}.`
          : `Đã tạo mã OTP xác nhận chuyển khoản cho đơn #${createdOrder.orderCode}.`
      );
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSendingPayOtp(false);
    }
  };

  const simulatePayment = async (success: boolean) => {
    if (!createdOrder) return;
    if (success && !/^[0-9]{6}$/.test(payOtpCode.trim())) {
      toast("Vui lòng nhập đủ 6 chữ số OTP xác nhận chuyển khoản.", "error");
      return;
    }
    setConfirmingPay(true);
    try {
      const res = await apiFetch<OrderRecord>(`/api/v1/payments/${createdOrder.orderCode}/simulate`, {
        method: "POST",
        body: JSON.stringify({ success, otpCode: success ? payOtpCode.trim() : null })
      });
      setCreatedOrder(res.data);
      toast(res.message, success ? "success" : "error");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setConfirmingPay(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-neutral-600">Vui lòng đăng nhập để thanh toán.</p>
        <Link href="/login?redirect=/checkout" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
          Đăng nhập
        </Link>
      </div>
    );
  }

  if (createdOrder) {
    const isPaid = createdOrder.paymentStatus === "PAID";
    const isFailed = createdOrder.paymentStatus === "FAILED";
    const needQr = createdOrder.status === "PENDING_PAYMENT" && !isPaid;
    const statusLabel = ORDER_STATUS_META[createdOrder.status]?.label || createdOrder.status;

    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            {isFailed ? (
              <XCircle className="w-12 h-12 text-red-700 mx-auto" />
            ) : (
              <CheckCircle2 className="w-12 h-12 text-black mx-auto" />
            )}
            <h1 className="text-xl font-semibold text-black">
              {isPaid
                ? "Thanh toán thành công"
                : isFailed
                ? "Thanh toán không thành công"
                : createdOrder.paymentMethod === "COD"
                ? "Đặt hàng thành công"
                : "Chờ thanh toán VietQR"}
            </h1>
            <p className="text-xs text-neutral-600">
              Mã đơn: <strong className="text-black">{createdOrder.orderCode}</strong> · Trạng thái:{" "}
              <strong className="text-black">{statusLabel}</strong>
            </p>
          </div>

          {needQr && createdOrder.paymentInfo && (
            <div className="grid sm:grid-cols-2 gap-6 items-center bg-[#FAFAFA] p-5 border border-neutral-200">
              <div className="text-center">
                {createdOrder.paymentInfo.qrUrl && (
                  <img
                    src={createdOrder.paymentInfo.qrUrl}
                    alt="VietQR"
                    className="w-52 mx-auto border border-neutral-200 bg-white p-2"
                  />
                )}
                <div className="text-[11px] text-neutral-600 mt-2">
                  Giữ hàng đến: <strong className="text-black">{formatDateTime(createdOrder.paymentExpiresAt)}</strong>
                </div>
              </div>
              <div className="space-y-2 text-xs text-neutral-700">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-black">
                  <QrCode className="w-4 h-4" /> Thông tin chuyển khoản
                </div>
                <div>Ngân hàng: <strong className="text-black">{createdOrder.paymentInfo.bankId}</strong></div>
                <div>Số tài khoản: <strong className="text-black">{createdOrder.paymentInfo.accountNo}</strong></div>
                <div>Chủ tài khoản: <strong className="text-black">{createdOrder.paymentInfo.accountName}</strong></div>
                <div>Số tiền: <strong className="text-black text-sm">{formatVnd(createdOrder.grandTotal)}</strong></div>
                <div>Nội dung: <code className="bg-white border border-neutral-300 px-2 py-0.5 font-semibold text-black">{createdOrder.paymentInfo.transferContent}</code></div>

                <div className="pt-3 border-t border-neutral-200 space-y-2.5">
                  <div className="text-[11px] font-semibold text-black flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Xác thực OTP sau khi chuyển khoản:
                  </div>
                  <div className="flex gap-2">
                    <input
                      maxLength={6}
                      inputMode="numeric"
                      value={payOtpCode}
                      onChange={(e) => setPayOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Mã OTP 6 số"
                      className="flex-1 px-2.5 py-1.5 border border-neutral-300 bg-white font-mono tracking-widest text-black"
                    />
                    <button
                      type="button"
                      disabled={sendingPayOtp || payOtpCooldown > 0}
                      onClick={sendTransferOtp}
                      className="px-3 py-1.5 border border-black bg-white hover:bg-black hover:text-white text-black font-medium disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      {sendingPayOtp ? "Đang gửi..." : payOtpCooldown > 0 ? `${payOtpCooldown}s` : payOtpSent ? "Gửi lại" : "Gửi OTP"}
                    </button>
                  </div>
                  {payOtpDevHint && (
                    <div className="p-2 bg-white border border-neutral-200 text-[11px] flex items-center justify-between">
                      <span>OTP chuyển khoản: <strong className="font-mono text-black">{payOtpDevHint}</strong></span>
                      <button type="button" onClick={() => setPayOtpCode(payOtpDevHint)} className="underline text-black font-medium cursor-pointer">
                        Điền nhanh
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={confirmingPay}
                      onClick={() => simulatePayment(true)}
                      className="flex-1 py-2 bg-black hover:bg-neutral-800 text-white font-medium disabled:opacity-50 cursor-pointer"
                    >
                      {confirmingPay ? "Đang xác nhận..." : "Xác nhận đã chuyển khoản"}
                    </button>
                    <button
                      type="button"
                      disabled={confirmingPay}
                      onClick={() => simulatePayment(false)}
                      className="px-3 py-2 border border-neutral-300 bg-white hover:border-black text-black font-medium cursor-pointer"
                    >
                      Thất bại
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <Link href="/account" className="px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
              Xem đơn hàng
            </Link>
            <Link href="/products" className="px-5 py-2.5 border border-neutral-300 text-black text-xs font-medium uppercase hover:border-black">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const maxPts = preview?.maxUsablePoints ?? 0;
  const unappliedPoints = pointsToUse !== (preview?.pointsApplied ?? 0);

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8">
      <div className="text-xs text-neutral-500 mb-4">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <Link href="/cart" className="hover:text-black">Giỏ hàng</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Thanh toán</span>
      </div>

      <h1 className="text-xl font-semibold text-black mb-4">Thanh toán</h1>

      {/* Compact Mobile Top Summary Strip */}
      {preview && (
        <div className="lg:hidden mb-5 p-3.5 bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between text-xs">
          <span className="text-neutral-600">
            {preview.items.reduce((sum, it) => sum + it.quantity, 0)} sản phẩm
          </span>
          <span className="font-bold text-sm text-black">Tổng cộng: {formatVnd(preview.grandTotal)}</span>
        </div>
      )}

      {directItems && directItems.length > 0 && (
        <div className="mb-6 p-3.5 border border-neutral-300 bg-[#FAFAFA] text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            Đang thanh toán{" "}
            <strong className="text-black">
              {directItems.reduce((sum, it) => sum + it.quantity, 0)} sản phẩm đã chọn ({directItems.length} phân loại)
            </strong>{" "}
            (các món khác vẫn giữ nguyên trong giỏ).
          </span>
          <button type="button" onClick={switchToFullCart} className="text-black underline font-medium cursor-pointer">
            Thanh toán toàn bộ giỏ
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Address */}
          <div className="border border-neutral-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">1. Thông tin giao hàng</h2>
            {addresses.length > 0 && (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`flex items-start gap-3 p-3.5 border cursor-pointer ${
                      selectedAddressId === a.id ? "border-black bg-[#FAFAFA]" : "border-neutral-200"
                    }`}
                  >
                    <input
                      type="radio"
                      checked={selectedAddressId === a.id}
                      onChange={() => {
                        setSelectedAddressId(a.id);
                        setAddressError(null);
                        loadPreview(a.province, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse);
                      }}
                      className="mt-1 accent-black"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-black">
                        {a.receiverName} · {a.phone}
                        {a.isDefault && <span className="ml-2 px-1.5 py-0.5 bg-neutral-200 text-neutral-700 text-[10px] font-medium">Mặc định</span>}
                      </div>
                      <div className="text-neutral-600 mt-0.5">{a.fullAddress}</div>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-medium text-black cursor-pointer pt-1">
                  <input
                    type="radio"
                    checked={selectedAddressId === "NEW"}
                    onChange={() => setSelectedAddressId("NEW")}
                    className="accent-black"
                  />
                  Giao tới địa chỉ mới
                </label>
              </div>
            )}

            {selectedAddressId === "NEW" && (
              <div className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    value={receiverName}
                    onChange={(e) => { setReceiverName(e.target.value); setAddressError(null); }}
                    placeholder="Họ tên người nhận *"
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  />
                  <input
                    value={receiverPhone}
                    onChange={(e) => { setReceiverPhone(e.target.value); setAddressError(null); }}
                    placeholder="Số điện thoại (10 số) *"
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  />
                  <select
                    value={province}
                    onChange={(e) => {
                      setProvince(e.target.value);
                      loadPreview(e.target.value, shippingMethod, voucherCode, shippingVoucherCode, pointsToUse);
                    }}
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  >
                    {(provinceList.length > 0 ? provinceList : [province]).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <input
                    value={district}
                    onChange={(e) => { setDistrict(e.target.value); setAddressError(null); }}
                    placeholder="Quận / Huyện *"
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  />
                  <input
                    value={ward}
                    onChange={(e) => { setWard(e.target.value); setAddressError(null); }}
                    placeholder="Phường / Xã *"
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  />
                  <input
                    value={streetAddress}
                    onChange={(e) => { setStreetAddress(e.target.value); setAddressError(null); }}
                    placeholder="Số nhà, tên đường *"
                    className="px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                  />
                </div>
                {addressError && (
                  <div className="p-2.5 border border-red-200 bg-red-50 text-xs text-red-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {addressError}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Shipping */}
          <div className="border border-neutral-200 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">2. Phương thức vận chuyển</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {(preview?.availableShippingOptions || []).map((opt) => (
                <label
                  key={opt.method}
                  className={`p-4 border cursor-pointer flex items-start gap-3 ${
                    shippingMethod === opt.method ? "border-black bg-[#FAFAFA]" : "border-neutral-200"
                  }`}
                >
                  <input
                    type="radio"
                    checked={shippingMethod === opt.method}
                    onChange={() => {
                      setShippingMethod(opt.method);
                      loadPreview(activeProvince, opt.method, voucherCode, shippingVoucherCode, pointsToUse);
                    }}
                    className="mt-1 accent-black"
                  />
                  <div className="text-xs flex-1">
                    <div className="font-semibold text-black">{opt.label}</div>
                    <div className="text-neutral-500 mt-0.5">{opt.eta}</div>
                    <div className="font-bold text-black mt-1">{formatVnd(opt.fee)}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 3. Vouchers & Points */}
          <div className="border border-neutral-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">3. Mã giảm giá &amp; Điểm thưởng</h2>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-medium text-neutral-700">Mã giảm giá đơn hàng</label>
                <select
                  value={voucherCode}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setVoucherCode(nextCode);
                    setManualVoucher(nextCode);
                    loadPreview(activeProvince, shippingMethod, nextCode, shippingVoucherCode, pointsToUse);
                  }}
                  className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                >
                  <option value="">Không áp dụng</option>
                  {vouchers.filter((v) => v.voucherType !== "FREE_SHIPPING" && v.usableNow).map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.savedByUser ? "★ " : ""}{v.code} — {v.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-neutral-700">Mã miễn phí vận chuyển</label>
                <select
                  value={shippingVoucherCode}
                  onChange={(e) => {
                    const nextShipCode = e.target.value;
                    setShippingVoucherCode(nextShipCode);
                    loadPreview(activeProvince, shippingMethod, voucherCode, nextShipCode, pointsToUse);
                  }}
                  className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black"
                >
                  <option value="">Không áp dụng</option>
                  {vouchers.filter((v) => v.voucherType === "FREE_SHIPPING" && v.usableNow).map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.savedByUser ? "★ " : ""}{v.code} — {v.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Manual Voucher Input + Clear */}
            <div className="flex gap-2 text-xs">
              <div className="relative flex-1">
                <input
                  value={manualVoucher}
                  onChange={(e) => setManualVoucher(e.target.value.toUpperCase())}
                  placeholder="Nhập mã giảm giá thủ công (VD: POKE100K)..."
                  className="w-full pl-3 pr-8 py-2 border border-neutral-300 bg-white focus:border-black font-mono"
                />
                {(manualVoucher || preview?.appliedVoucherCode) && (
                  <button
                    type="button"
                    onClick={clearDiscountVoucher}
                    aria-label="Bỏ mã giảm giá"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={applyManualVoucher}
                className="px-4 py-2 border border-black bg-white hover:bg-black hover:text-white text-black font-medium cursor-pointer transition-colors duration-150"
              >
                Áp mã
              </button>
              {preview?.appliedVoucherCode && (
                <button
                  type="button"
                  onClick={clearDiscountVoucher}
                  className="px-3 py-2 border border-neutral-300 hover:border-black text-neutral-700 cursor-pointer"
                >
                  Bỏ mã
                </button>
              )}
            </div>

            {promoError && (
              <div className="p-2.5 border border-red-200 bg-red-50 text-xs text-red-700 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {promoError}
              </div>
            )}

            <div className="p-4 bg-[#FAFAFA] border border-neutral-200 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-black">Sử dụng điểm tích lũy (1 điểm = 1₫)</div>
                  <div className="text-neutral-500 mt-0.5">
                    Số dư: <strong className="text-black">{formatNumber(preview?.userPointBalance ?? user.pointBalance)}</strong> · Tối đa cho đơn này:{" "}
                    <strong className="text-black">{formatNumber(maxPts)}</strong>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={maxPts}
                    value={pointsToUse}
                    onChange={(e) => setPointsToUse(Math.min(maxPts, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-28 px-2.5 py-2 border border-neutral-300 bg-white font-medium text-black"
                  />
                  {maxPts > 0 && (
                    <button
                      type="button"
                      onClick={() => applyPromos(maxPts)}
                      className="px-3 py-2 border border-neutral-300 bg-white hover:border-black text-black font-medium cursor-pointer"
                    >
                      Dùng tối đa
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => applyPromos()}
                    className="px-4 py-2 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer"
                  >
                    Áp dụng
                  </button>
                  {(preview?.pointsApplied || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => applyPromos(0)}
                      className="px-2.5 py-2 text-neutral-500 hover:text-black underline cursor-pointer"
                    >
                      Bỏ
                    </button>
                  )}
                </div>
              </div>
              {unappliedPoints && (
                <div className="text-[11px] text-amber-800">
                  Bấm <strong>Áp dụng</strong> để cập nhật số điểm vào tổng đơn hàng.
                </div>
              )}
            </div>
          </div>

          {/* 4. Payment */}
          <div className="border border-neutral-200 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">4. Phương thức thanh toán</h2>
            <div className="space-y-2 text-xs">
              {[
                { id: "VIETQR", title: "Chuyển khoản VietQR", desc: `Giữ hàng trong ${reservationMinutes} phút để hoàn tất chuyển khoản.` },
                { id: "MOMO", title: "Ví MoMo", desc: "Thanh toán qua ứng dụng MoMo." },
                { id: "COD", title: "Thanh toán khi nhận hàng (COD)", desc: `Áp dụng cho sản phẩm có sẵn với giá trị từ ${formatVnd(codMaxAmount)} trở xuống.` }
              ].map((m) => {
                const disabled = m.id === "COD" && preview && !preview.codAllowed;
                return (
                  <label
                    key={m.id}
                    className={`flex items-start gap-3 p-3.5 border ${
                      disabled
                        ? "bg-neutral-50 border-neutral-200 opacity-60 cursor-not-allowed"
                        : paymentMethod === m.id
                        ? "border-black bg-[#FAFAFA] cursor-pointer"
                        : "border-neutral-200 cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      disabled={Boolean(disabled)}
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="mt-1 accent-black"
                    />
                    <div>
                      <div className="font-semibold text-black">{m.title}</div>
                      <div className="text-neutral-500 mt-0.5">{m.desc}</div>
                      {disabled && preview?.codDisabledReason && (
                        <div className="mt-1 text-red-700 font-medium flex items-center gap-1">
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
              placeholder="Ghi chú đơn hàng (tùy chọn)"
              className="w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black text-xs mt-2"
              rows={2}
            />
          </div>
        </div>

        {/* Summary */}
        <div className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4 lg:sticky lg:top-28">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Tóm tắt đơn hàng</h2>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {(preview?.items || []).map((item) => (
              <div key={item.variantId} className="flex gap-3 text-xs border-b border-neutral-200 pb-3">
                <img src={item.productImage || ""} alt={item.productName} className="w-11 h-11 object-contain bg-white border border-neutral-100 p-1" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium line-clamp-1 text-black">{item.productName}</div>
                  <div className="text-neutral-500">{item.variantSummary} × {item.quantity}</div>
                </div>
                <div className="font-semibold text-black">{formatVnd(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-1">
            <div className="flex justify-between">
              <span className="text-neutral-600">Tạm tính</span>
              <span className="font-medium text-black">{formatVnd(preview?.subtotal)}</span>
            </div>
            {(preview?.voucherDiscount || 0) > 0 && (
              <div className="flex justify-between text-black">
                <span>Mã {preview?.appliedVoucherCode}</span>
                <span>-{formatVnd(preview?.voucherDiscount)}</span>
              </div>
            )}
            {(preview?.pointDiscount || 0) > 0 && (
              <div className="flex justify-between text-black">
                <span>Điểm thưởng ({formatNumber(preview?.pointsApplied)})</span>
                <span>-{formatVnd(preview?.pointDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">Phí vận chuyển</span>
              <span className="text-black">+{formatVnd(preview?.shippingFee)}</span>
            </div>
            {(preview?.shippingDiscount || 0) > 0 && (
              <div className="flex justify-between text-black">
                <span>Giảm phí ship ({preview?.appliedShippingVoucherCode})</span>
                <span>-{formatVnd(preview?.shippingDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-black border-t border-neutral-300 pt-3">
              <span>Tổng cộng</span>
              <span>{formatVnd(preview?.grandTotal)}</span>
            </div>
          </div>

          <button
            disabled={submitting || !preview || preview.items.length === 0}
            onClick={initiateOrderWithOtp}
            className="w-full py-3.5 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide disabled:bg-neutral-300 cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? "Đang xử lý..." : "Đặt hàng (Xác thực OTP)"}
          </button>
        </div>
      </div>

      {/* Order Confirmation OTP Modal */}
      {orderOtpOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={confirmPlaceOrderWithOtp} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200 pb-3">
              <h3 className="font-semibold text-base text-black flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Xác thực OTP đặt hàng
              </h3>
              <button type="button" onClick={() => setOrderOtpOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Mã xác thực 6 chữ số đã được gửi tới email <strong className="text-black">{user.email}</strong> để xác nhận đơn hàng trị giá{" "}
              <strong className="text-black">{formatVnd(preview?.grandTotal)}</strong>.
            </p>

            {orderOtpError && (
              <div className="p-2.5 border border-red-200 bg-red-50 text-red-700 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {orderOtpError}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  required
                  maxLength={6}
                  inputMode="numeric"
                  autoFocus
                  value={orderOtpCode}
                  onChange={(e) => setOrderOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Nhập 6 số OTP"
                  className="flex-1 px-3 py-2.5 border border-neutral-300 bg-white focus:border-black font-mono text-sm tracking-[0.25em]"
                />
                <button
                  type="button"
                  disabled={sendingOrderOtp || orderOtpCooldown > 0}
                  onClick={sendOrderOtp}
                  className="px-3.5 py-2 border border-black bg-white hover:bg-black hover:text-white text-black font-medium disabled:opacity-45 cursor-pointer shrink-0"
                >
                  {sendingOrderOtp ? "Đang gửi..." : orderOtpCooldown > 0 ? `Gửi lại (${orderOtpCooldown}s)` : "Gửi lại OTP"}
                </button>
              </div>
              {orderOtpDevHint && !orderOtpMailLive && (
                <div className="p-2.5 bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-neutral-600">
                    <Mail className="w-3.5 h-3.5 text-black" />
                    Mã OTP cục bộ: <strong className="font-mono text-black text-xs tracking-widest">{orderOtpDevHint}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOrderOtpCode(orderOtpDevHint)}
                    className="underline text-black font-medium cursor-pointer"
                  >
                    Điền nhanh
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOrderOtpOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">
                Hủy
              </button>
              <button
                disabled={submitting}
                className="px-5 py-2 bg-black hover:bg-neutral-800 text-white font-medium uppercase disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Đang đặt hàng..." : "Xác nhận & Đặt hàng"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
