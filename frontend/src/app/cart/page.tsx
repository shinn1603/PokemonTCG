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
      toast("Đã xóa sản phẩm khỏi giỏ", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black">Giỏ hàng PokéVault</h1>
        <p className="text-sm text-slate-500">Vui lòng đăng nhập để đồng bộ giỏ hàng và áp dụng Voucher / PokéPoint.</p>
        <Link href="/login" className="inline-block px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm">
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black mb-6">Giỏ hàng của bạn ({cart?.totalQuantity || 0} sản phẩm)</h1>

      {cart?.preorderNotice && (
        <div className="mb-5 p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Lưu ý hàng Pre-order</div>
            <p className="mt-0.5">{cart.preorderNotice}</p>
          </div>
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <p className="text-slate-500 text-sm">Giỏ hàng hiện đang trống.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            Khám phá kho thẻ Pokémon
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {cart.items.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-4 items-center">
                <img
                  src={item.productImage || ""}
                  alt={item.productName}
                  className="w-16 h-20 object-contain rounded-lg bg-slate-50 p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.preorder && (
                      <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-bold">Pre-order</span>
                    )}
                    {item.flashSaleActive && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold flex items-center gap-0.5">
                        <Flame className="w-3 h-3" /> Flash Sale
                      </span>
                    )}
                  </div>
                  <Link href={`/products/${item.productSlug}`} className="font-bold text-sm text-slate-900 hover:text-blue-600 line-clamp-1">
                    {item.productName}
                  </Link>
                  <div className="text-xs text-slate-500">{item.variantSummary} • SKU: {item.sku}</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-extrabold text-blue-600 text-sm">{formatVnd(item.effectivePrice)}</span>
                    {item.flashSaleActive && (
                      <span className="text-xs text-slate-400 line-through">{formatVnd(item.regularPrice)}</span>
                    )}
                  </div>
                  {item.stockWarning && (
                    <div className="text-[11px] text-rose-600 font-semibold mt-1">
                      Tồn kho hiện chỉ còn {item.availableStock} sản phẩm!
                    </div>
                  )}
                </div>

                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 font-bold text-xs"
                  >
                    -
                  </button>
                  <span className="px-3 py-1.5 text-xs font-bold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 font-bold text-xs"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[95px]">
                  <div className="font-extrabold text-sm">{formatVnd(item.lineTotal)}</div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 mt-1 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-4">
            <h2 className="font-extrabold text-lg">Tóm tắt giỏ hàng</h2>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Tạm tính ({cart.totalQuantity} sản phẩm)</span>
              <span className="font-bold">{formatVnd(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-slate-500">
              Bạn có thể áp đồng thời <strong>Voucher giảm giá + Freeship + PokéPoint</strong> ở bước thanh toán tiếp theo.
            </p>
            <Link
              href="/checkout"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              Tiến hành thanh toán <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
