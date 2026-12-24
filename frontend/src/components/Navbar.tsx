"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  User,
  ShieldCheck,
  Sparkles,
  Scale,
  LogOut,
  Ticket,
  Coins,
  LayoutDashboard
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
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      {/* Top Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-1.5">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-amber-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Thẻ Pokémon TCG Chính Hãng
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline">Đóng gói 4 lớp chống cong (Sleeve + Toploader + Bìa cứng + Xốp hơi)</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/vouchers" className="hover:text-amber-300 flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5" /> Kho Voucher
            </Link>
            <Link href="/account/points" className="hover:text-amber-300 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> Điểm danh PokéPoint
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-black shadow">
            PV
          </div>
          <div>
            <div className="font-extrabold text-lg leading-none tracking-tight text-slate-900">
              Poké<span className="text-blue-600">Vault</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
              TCG Collector Store
            </div>
          </div>
        </Link>

        {/* Search Autocomplete */}
        <div ref={boxRef} className="relative flex-1 max-w-xl hidden md:block">
          <form onSubmit={submitSearch} className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => suggestions.length > 0 && setOpenDrop(true)}
              placeholder="Tìm tên Pokémon, mã thẻ (VD: 199/165), Set 151, PSA 10..."
              className="w-full pl-4 pr-11 py-2.5 rounded-xl bg-slate-100 border border-slate-200 focus:bg-white focus:border-blue-500 focus:outline-none text-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              aria-label="Tìm kiếm"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {openDrop && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
              {suggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  onClick={() => setOpenDrop(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-blue-50/70 transition border-b last:border-b-0 border-slate-100"
                >
                  <img
                    src={item.imageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
                    alt={item.name}
                    className="w-10 h-12 object-contain rounded bg-slate-50 p-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{item.setName || item.productType}</span>
                      {item.rarity && <span className="text-amber-600 font-medium">• {item.rarity}</span>}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-blue-600 shrink-0">{formatVnd(item.minPrice)}</div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {compareIds.length > 0 && (
            <Link
              href="/compare"
              className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
              title="So sánh thẻ"
            >
              <Scale className="w-5 h-5" />
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {compareIds.length}
              </span>
            </Link>
          )}

          <Link
            href="/cart"
            className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Giỏ hàng"
          >
            <ShoppingCart className="w-5 h-5" />
            {(cart?.totalQuantity || 0) > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {cart?.totalQuantity}
              </span>
            )}
          </Link>

          {isStaff && (
            <Link
              href="/admin"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <LayoutDashboard className="w-4 h-4" /> Quản trị
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100 hover:bg-blue-100/70"
              >
                <User className="w-4 h-4 text-blue-600" />
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 max-w-[110px] truncate">{user.fullName}</div>
                  <div className="text-[10px] text-amber-600 font-semibold">{user.pointBalance.toLocaleString()} Xu</div>
                </div>
              </Link>
              <button
                onClick={logout}
                className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-500"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Category Strip */}
      <nav className="border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 sm:gap-5 overflow-x-auto py-2 text-sm font-medium text-slate-700">
          <Link href="/products" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Tất cả sản phẩm
          </Link>
          <Link href="/products?productType=SINGLE" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Thẻ lẻ (Singles)
          </Link>
          <Link href="/products?productType=SEALED" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Hộp nguyên Seal
          </Link>
          <Link href="/products?productType=GRADED" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Thẻ Graded (PSA/CGC)
          </Link>
          <Link href="/products?productType=ACCESSORY" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Phụ kiện bảo vệ
          </Link>
          <Link href="/products?preorder=true" className="px-2 py-1 rounded-lg text-indigo-600 hover:bg-indigo-50 whitespace-nowrap font-semibold">
            Pre-order Set mới
          </Link>
          <Link href="/flash-sale" className="px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 whitespace-nowrap font-semibold flex items-center gap-1">
            <Sparkles className="w-4 h-4" /> Flash Sale
          </Link>
          <Link href="/blog" className="px-2 py-1 rounded-lg hover:text-blue-600 whitespace-nowrap">
            Blog & Kiểm định
          </Link>
        </div>
      </nav>
    </header>
  );
}
