"use client";

import React from "react";
import Link from "next/link";
import { Trash2, AlertTriangle, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { CartData } from "@/lib/types";
import { formatVnd } from "@/lib/format";

export default function CartPage() {
  const { user, cart, refreshCart, toast } = useApp();

  const updateQty = async (itemId: number, qty: number) => {
    if (qty < 1) return;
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

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-semibold text-black">Giỏ hàng</h1>
        <p className="text-sm text-neutral-500">Vui lòng đăng nhập để xem giỏ hàng và tiến hành đặt mua.</p>
        <Link href="/login" className="inline-block px-6 py-2.5 bg-black text-white text-xs font-medium uppercase tracking-wide">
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
        <div className="mb-6 p-4 border border-neutral-300 bg-[#FAFAFA] text-xs text-neutral-700 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-black shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-black">Lưu ý sản phẩm đặt trước</div>
            <p className="mt-0.5">{cart.preorderNotice}</p>
          </div>
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        <div className="border border-neutral-200 p-12 text-center space-y-4">
          <p className="text-sm text-neutral-500">Giỏ hàng hiện đang trống.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase tracking-wide">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 divide-y divide-neutral-200 border-t border-b border-neutral-200">
            {cart.items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4 items-center">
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
                        Khuyến mãi
                      </span>
                    )}
                  </div>
                  <Link href={`/products/${item.productSlug}`} className="text-sm font-medium text-black hover:text-[#5C5C5C] line-clamp-1">
                    {item.productName}
                  </Link>
                  <div className="text-xs text-neutral-500 mt-0.5">{item.variantSummary} · {item.sku}</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-black">{formatVnd(item.effectivePrice)}</span>
                    {item.flashSaleActive && (
                      <span className="text-xs text-neutral-400 line-through">{formatVnd(item.regularPrice)}</span>
                    )}
                  </div>
                  {item.stockWarning && (
                    <div className="text-[11px] text-red-700 mt-1">
                      Kho hiện chỉ còn {item.availableStock} sản phẩm.
                    </div>
                  )}
                </div>

                <div className="flex items-center border border-neutral-300">
                  <button
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="w-8 h-8 hover:bg-neutral-100 text-xs"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="w-8 h-8 hover:bg-neutral-100 text-xs"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[96px]">
                  <div className="text-sm font-bold text-black">{formatVnd(item.lineTotal)}</div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-neutral-400 hover:text-black mt-1 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black">Tổng đơn hàng</h2>
            <div className="flex justify-between text-sm border-t border-neutral-200 pt-4">
              <span className="text-neutral-600">Tạm tính ({cart.totalQuantity} sản phẩm)</span>
              <span className="font-bold text-black">{formatVnd(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-neutral-500">
              Phí vận chuyển, mã giảm giá và điểm thưởng được tính ở bước thanh toán.
            </p>
            <Link
              href="/checkout"
              className="w-full py-3 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2"
            >
              Thanh toán <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
