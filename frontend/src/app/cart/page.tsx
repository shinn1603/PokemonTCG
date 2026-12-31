"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { CartData } from "@/lib/types";
import { formatVnd } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { user, cart, refreshCart, toast } = useApp();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    document.title = "Giỏ hàng | PokéVault Store";
  }, []);

  useEffect(() => {
    const items = cart?.items || [];
    setSelectedIds((prev) => {
      if (items.length === 0) return [];
      const validIds = new Set(items.map((i) => i.id));
      const kept = prev.filter((id) => validIds.has(id));
      return kept.length > 0 ? kept : items.map((i) => i.id);
    });
  }, [cart?.items]);

  const selectedItems = useMemo(
    () => (cart?.items || []).filter((i) => selectedIds.includes(i.id)),
    [cart?.items, selectedIds]
  );

  const selectedQty = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const selectedSubtotal = selectedItems.reduce((sum, i) => sum + Number(i.lineTotal || 0), 0);
  const hasInvalidSelected = selectedItems.some((i) => i.stockWarning);
  const allSelected = Boolean(cart && cart.items.length > 0 && selectedIds.length === cart.items.length);

  const toggleAll = () => {
    if (!cart) return;
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cart.items.map((i) => i.id));
    }
  };

  const toggleItem = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectInStockOnly = () => {
    if (!cart) return;
    setSelectedIds(cart.items.filter((i) => !i.preorder).map((i) => i.id));
  };

  const updateQty = async (itemId: number, qty: number, maxStock: number) => {
    if (qty < 1 || qty > maxStock) return;
    try {
      await apiFetch<CartData>(`/api/v1/cart/items/${itemId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity: qty })
      });
      await refreshCart();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const removeItem = async (itemId: number) => {
    try {
      await apiFetch<CartData>(`/api/v1/cart/items/${itemId}`, { method: "DELETE" });
      await refreshCart();
      toast("Đã xóa khỏi giỏ hàng.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const clearAllCart = async () => {
    if (!confirm("Xóa toàn bộ sản phẩm trong giỏ hàng?")) return;
    try {
      await apiFetch<CartData>("/api/v1/cart", { method: "DELETE" });
      await refreshCart();
      toast("Đã xóa toàn bộ giỏ hàng.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const proceedToCheckout = () => {
    if (selectedItems.length === 0) return;
    if (allSelected) {
      sessionStorage.removeItem("pv_checkout_direct_items");
      router.push("/checkout");
    } else {
      const payload = selectedItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity }));
      sessionStorage.setItem("pv_checkout_direct_items", JSON.stringify(payload));
      router.push("/checkout?mode=selected");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-semibold text-black">Giỏ hàng</h1>
        <p className="text-sm text-neutral-500">Vui lòng đăng nhập để xem giỏ hàng và tiến hành đặt mua.</p>
        <Link href="/login?redirect=/cart" className="inline-block px-6 py-2.5 bg-black text-white text-xs font-medium uppercase tracking-wide">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8">
      <div className="text-xs text-neutral-500 mb-4">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Giỏ hàng</span>
      </div>

      <h1 className="text-xl font-semibold text-black mb-6">Giỏ hàng ({cart?.totalQuantity || 0})</h1>

      {cart?.preorderNotice && (
        <div className="mb-6 p-4 border border-neutral-300 bg-[#FAFAFA] text-xs text-neutral-700 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-black shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-black">Lưu ý sản phẩm đặt trước</div>
              <p className="mt-0.5">{cart.preorderNotice}</p>
            </div>
          </div>
          {cart.hasMixedPreorderAndInStock && (
            <button
              type="button"
              onClick={selectInStockOnly}
              className="px-3 py-1.5 bg-black text-white text-xs font-medium cursor-pointer shrink-0"
            >
              Chỉ chọn hàng có sẵn
            </button>
          )}
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-12 text-center space-y-4">
          <p className="text-sm text-neutral-500">Giỏ hàng hiện đang trống.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase tracking-wide">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            {/* Selection Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-black">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="accent-black"
                  />
                  Chọn tất cả ({selectedIds.length}/{cart.items.length})
                </label>
              </div>
              <button
                type="button"
                onClick={clearAllCart}
                className="text-neutral-500 hover:text-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
              </button>
            </div>

            <div className="divide-y divide-neutral-200 border-b border-neutral-200">
              {cart.items.map((item) => {
                const checked = selectedIds.includes(item.id);
                const maxQty = item.maxAllowedQty ?? item.availableStock;
                const atMin = item.quantity <= 1;
                const atMax = item.quantity >= maxQty;
                return (
                  <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                    {/* Top/Left: Checkbox + Thumbnail + Product Info */}
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(item.id)}
                        aria-label={`Chọn ${item.productName}`}
                        className="accent-black shrink-0 mt-1 sm:mt-0 cursor-pointer"
                      />
                      <div className="w-20 h-20 bg-[#FAFAFA] border border-neutral-100 flex items-center justify-center p-2 shrink-0">
                        <img
                          src={item.productImage || ""}
                          alt={item.productName}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          {item.preorder && (
                            <span className="px-1.5 py-0.5 bg-black text-white text-[10px] font-medium">Sắp về</span>
                          )}
                          {item.flashSaleActive && (
                            <span className="px-1.5 py-0.5 border border-black text-black text-[10px] font-medium">
                              Flash Sale{item.flashSaleMaxPerUser ? ` · tối đa ${item.flashSaleMaxPerUser}/khách` : ""}
                            </span>
                          )}
                        </div>
                        <Link href={`/products/${item.productSlug}`} className="text-sm font-medium text-black hover:text-[#5C5C5C] line-clamp-2 sm:line-clamp-1">
                          {item.productName}
                        </Link>
                        <div className="text-xs text-neutral-500 mt-0.5">{item.variantSummary} · Còn {item.availableStock}</div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-sm font-bold text-black">{formatVnd(item.effectivePrice)}</span>
                          {item.flashSaleActive && (
                            <span className="text-xs text-neutral-400 line-through">{formatVnd(item.regularPrice)}</span>
                          )}
                        </div>
                        {item.stockWarning && (
                          <div className="text-[11px] text-red-700 mt-1">
                            {item.flashSaleActive && maxQty < item.availableStock
                              ? `Vượt giới hạn suất Flash Sale (tối đa ${maxQty} suất/tài khoản). Vui lòng giảm số lượng.`
                              : `Kho hiện chỉ còn ${maxQty} sản phẩm khả dụng.`}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom/Right: Qty Stepper + Line Total + Delete (stacks neatly on mobile) */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 pl-7 sm:pl-0 shrink-0">
                      <div className="flex items-center border border-neutral-300 bg-white">
                        <button
                          type="button"
                          disabled={atMin}
                          onClick={() => updateQty(item.id, item.quantity - 1, maxQty)}
                          className="w-8 h-8 hover:bg-neutral-100 text-xs cursor-pointer disabled:text-neutral-300 disabled:hover:bg-white disabled:cursor-not-allowed"
                          aria-label="Giảm số lượng"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-medium text-black">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={atMax}
                          onClick={() => updateQty(item.id, item.quantity + 1, maxQty)}
                          className="w-8 h-8 hover:bg-neutral-100 text-xs cursor-pointer disabled:text-neutral-300 disabled:hover:bg-white disabled:cursor-not-allowed"
                          aria-label="Tăng số lượng"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right min-w-[92px]">
                        <div className="text-sm font-bold text-black">{formatVnd(item.lineTotal)}</div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="text-xs text-neutral-400 hover:text-black mt-1 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Tổng đơn hàng</h2>
            <div className="flex justify-between text-sm border-t border-neutral-200 pt-4">
              <span className="text-neutral-600">Tạm tính ({selectedQty} sản phẩm đã chọn)</span>
              <span className="font-bold text-black">{formatVnd(selectedSubtotal)}</span>
            </div>
            <p className="text-xs text-neutral-500">
              Phí vận chuyển, mã giảm giá và điểm thưởng được tính ở bước thanh toán.
            </p>
            <button
              type="button"
              disabled={selectedItems.length === 0 || hasInvalidSelected}
              onClick={proceedToCheckout}
              className="w-full py-3 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 disabled:bg-neutral-300 cursor-pointer disabled:cursor-not-allowed"
            >
              {allSelected ? "Thanh toán" : `Thanh toán (${selectedQty} sản phẩm)`} <ArrowRight className="w-4 h-4" />
            </button>
            <Link href="/products" className="block text-center text-xs text-neutral-600 hover:text-black underline underline-offset-4">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
