"use client";

import React from "react";
import Link from "next/link";
import { Trash2, AlertTriangle, ArrowRight, Flame } from "lucide-react";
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
      toast("Đã bỏ khỏi giỏ hàng.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-stone-900">Giỏ hàng của bạn</h1>
        <p className="text-sm text-stone-500">Đăng nhập để xem giỏ hàng và dùng mã giảm giá hoặc điểm thưởng nhé.</p>
        <Link href="/login" className="inline-block px-6 py-3 rounded-xl bg-[#C12B2B] text-white font-bold text-sm">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black text-stone-900 mb-6">Giỏ hàng ({cart?.totalQuantity || 0} sản phẩm)</h1>

      {cart?.preorderNotice && (
        <div className="mb-5 p-4 rounded-2xl bg-[#FEF9EC] border border-[#F3DFA2] text-xs text-stone-800 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-stone-900">Lưu ý về hàng đặt trước</div>
            <p className="mt-0.5">{cart.preorderNotice}</p>
          </div>
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-12 text-center space-y-4">
          <p className="text-stone-500 text-sm">Giỏ hàng chưa có sản phẩm nào.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-xs font-bold">
            Xem danh sách thẻ
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {cart.items.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#E7E2D8] p-4 flex gap-4 items-center">
                <img
                  src={item.productImage || ""}
                  alt={item.productName}
                  className="w-16 h-20 object-contain rounded-lg bg-[#F4F1EA] p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.preorder && (
                      <span className="px-2 py-0.5 rounded bg-[#1C1917] text-amber-300 text-[10px] font-bold">Đặt trước</span>
                    )}
                    {item.flashSaleActive && (
                      <span className="px-2 py-0.5 rounded bg-red-50 text-[#C12B2B] text-[10px] font-bold flex items-center gap-0.5">
                        <Flame className="w-3 h-3" /> Deal giờ vàng
                      </span>
                    )}
                  </div>
                  <Link href={`/products/${item.productSlug}`} className="font-bold text-sm text-stone-900 hover:text-[#C12B2B] line-clamp-1">
                    {item.productName}
                  </Link>
                  <div className="text-xs text-stone-500">{item.variantSummary} • {item.sku}</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-extrabold text-[#C12B2B] text-sm">{formatVnd(item.effectivePrice)}</span>
                    {item.flashSaleActive && (
                      <span className="text-xs text-stone-400 line-through">{formatVnd(item.regularPrice)}</span>
                    )}
                  </div>
                  {item.stockWarning && (
                    <div className="text-[11px] text-[#C12B2B] font-semibold mt-1">
                      Kho hiện chỉ còn {item.availableStock} cái.
                    </div>
                  )}
                </div>

                <div className="flex items-center border border-[#E5DFD5] rounded-xl overflow-hidden">
                  <button
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="px-2.5 py-1.5 bg-[#FAF9F6] hover:bg-stone-100 font-bold text-xs"
                  >
                    -
                  </button>
                  <span className="px-3 py-1.5 text-xs font-bold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="px-2.5 py-1.5 bg-[#FAF9F6] hover:bg-stone-100 font-bold text-xs"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[95px]">
                  <div className="font-extrabold text-sm text-stone-900">{formatVnd(item.lineTotal)}</div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-stone-400 hover:text-[#C12B2B] mt-1 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 h-fit space-y-4">
            <h2 className="font-extrabold text-lg text-stone-900">Tạm tính</h2>
            <div className="flex justify-between text-sm">
              <span className="text-stone-500">Tiền hàng ({cart.totalQuantity} món)</span>
              <span className="font-bold text-stone-900">{formatVnd(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-stone-500">
              Mã giảm giá, freeship và điểm Xu sẽ được chọn ở bước tiếp theo.
            </p>
            <Link
              href="/checkout"
              className="w-full py-3 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              Đặt hàng <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
