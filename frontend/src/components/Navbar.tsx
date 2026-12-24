"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Scale,
  LogOut,
  Ticket,
  Coins,
  LayoutDashboard,
  Flame
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { AutocompleteItem } from "@/lib/types";
import { formatVnd } from "@/lib/format";

export default function Navbar() {
  const router = useRouter();
  const { user, cart, compareIds, logout } = useApp();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [openDrop, setOpenDrop] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await apiFetch<AutocompleteItem[]>(`/api/v1/catalog/autocomplete?q=${encodeURIComponent(query.trim())}`);
        setSuggestions(res.data || []);
        setOpenDrop(true);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpenDrop(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setOpenDrop(false);
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
  };

  const isStaff = user && ["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(user.role);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E7E2D8]">
      {/* Subtle Top Announcement */}
      <div className="bg-[#1C1917] text-stone-300 text-xs py-1.5">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-amber-300 font-medium">Thẻ Pokémon chính hãng Anh / Nhật</span>
            <span className="hidden sm:inline text-stone-600">•</span>
            <span className="hidden sm:inline text-stone-400">Bọc sleeve + toploader kỹ từng đơn • Hỏa tốc 2–4h TP.HCM & Hà Nội</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/vouchers" className="hover:text-white flex items-center gap-1 transition">
              <Ticket className="w-3.5 h-3.5 text-amber-400" /> Mã giảm giá
            </Link>
            <Link href="/account/points" className="hover:text-white flex items-center gap-1 transition">
              <Coins className="w-3.5 h-3.5 text-amber-400" /> Điểm danh nhận Xu
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#C83232] via-[#C83232] to-[#1C1917] p-[2px] flex items-center justify-center shadow-sm">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
              <span className="w-3 h-3 rounded-full border-2 border-[#1C1917] bg-[#C83232]" />
            </div>
          </div>
          <div>
            <div className="font-black text-lg leading-none tracking-tight text-stone-900">
              Poké<span className="text-[#C12B2B]">Vault</span>
            </div>
            <div className="text-[10px] text-stone-500 font-medium mt-0.5">
              Shop Thẻ Bài Pokémon
            </div>
          </div>
        </Link>

        {/* Search Bar */}
        <div ref={boxRef} className="relative flex-1 max-w-xl hidden md:block">
          <form onSubmit={submitSearch} className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => suggestions.length > 0 && setOpenDrop(true)}
              placeholder="Tìm tên Pokémon, số thẻ (199/165), Set 151, ETB..."
              className="w-full pl-4 pr-11 py-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5DFD5] focus:bg-white focus:border-[#C12B2B] focus:outline-none text-sm text-stone-900 placeholder:text-stone-400"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 p-1.5 bg-[#1C1917] text-white rounded-lg hover:bg-[#C12B2B] transition"
              aria-label="Tìm kiếm"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {openDrop && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E5DFD5] rounded-xl shadow-xl overflow-hidden z-50">
              {suggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  onClick={() => setOpenDrop(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#F7F5F0] transition border-b last:border-b-0 border-stone-100"
                >
                  <img
                    src={item.imageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
                    alt={item.name}
                    className="w-10 h-12 object-contain rounded bg-[#F7F5F0] p-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-stone-900 truncate">{item.name}</div>
                    <div className="text-xs text-stone-500 flex items-center gap-1.5">
                      <span>{item.setName || item.productType}</span>
                      {item.rarity && <span className="text-amber-700 font-medium">• {item.rarity}</span>}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#C12B2B] shrink-0">{formatVnd(item.minPrice)}</div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {compareIds.length > 0 && (
            <Link
              href="/compare"
              className="relative p-2.5 rounded-xl border border-[#E5DFD5] hover:bg-[#F7F5F0] text-stone-700"
              title="So sánh thẻ"
            >
              <Scale className="w-4 h-4" />
              <span className="absolute -top-1.5 -right-1.5 bg-amber-600 text-white text-[10px] font-bold w-4.5 h-4.5 px-1 rounded-full flex items-center justify-center">
                {compareIds.length}
              </span>
            </Link>
          )}

          <Link
            href="/cart"
            className="relative p-2.5 rounded-xl border border-[#E5DFD5] hover:bg-[#F7F5F0] text-stone-700"
            title="Giỏ hàng"
          >
            <ShoppingBag className="w-4 h-4" />
            {(cart?.totalQuantity || 0) > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#C12B2B] text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                {cart?.totalQuantity}
              </span>
            )}
          </Link>

          {isStaff && (
            <Link
              href="/admin"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
            >
              <LayoutDashboard className="w-4 h-4" /> Quản lý
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-[#E5DFD5] hover:border-stone-300"
              >
                <User className="w-4 h-4 text-stone-700" />
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-stone-900 max-w-[110px] truncate">{user.fullName}</div>
                  <div className="text-[10px] text-amber-700 font-semibold">{user.pointBalance.toLocaleString()} Xu</div>
                </div>
              </Link>
              <button
                onClick={logout}
                className="p-2.5 rounded-xl border border-[#E5DFD5] hover:bg-red-50 hover:text-[#C12B2B] text-stone-500"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-xl bg-[#C12B2B] text-white text-sm font-semibold hover:bg-[#9E1F1F] transition"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Category Nav */}
      <nav className="border-t border-stone-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 sm:gap-5 overflow-x-auto py-2 text-sm font-medium text-stone-700">
          <Link href="/products" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Tất cả thẻ
          </Link>
          <Link href="/products?productType=SINGLE" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Thẻ lẻ (Singles)
          </Link>
          <Link href="/products?productType=SEALED" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Hộp nguyên seal
          </Link>
          <Link href="/products?productType=GRADED" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Thẻ PSA / CGC
          </Link>
          <Link href="/products?productType=ACCESSORY" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Sleeve & Phụ kiện
          </Link>
          <Link href="/products?preorder=true" className="px-2 py-1 rounded-lg text-stone-900 hover:text-[#C12B2B] whitespace-nowrap font-semibold">
            Đặt trước (Pre-order)
          </Link>
          <Link href="/flash-sale" className="px-2.5 py-1 rounded-lg text-[#C12B2B] bg-red-50/80 hover:bg-red-100/70 whitespace-nowrap font-semibold flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> Deal giờ vàng
          </Link>
          <Link href="/blog" className="px-2 py-1 rounded-lg hover:text-[#C12B2B] whitespace-nowrap">
            Góc chia sẻ
          </Link>
        </div>
      </nav>
    </header>
  );
}
