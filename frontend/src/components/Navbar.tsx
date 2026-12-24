"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, User, Scale, LogOut, LayoutDashboard } from "lucide-react";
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
    <header className="sticky top-0 z-50 bg-white border-b border-neutral-200">
      {/* Top Bar — monochrome black like TGB Store */}
      <div className="bg-black text-white text-[12px] py-1.5">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-4">
          <div className="truncate text-neutral-300">
            Hotline: 0901 234 567 &nbsp;|&nbsp; TP. Hồ Chí Minh
          </div>
          <div className="flex items-center gap-4 shrink-0 text-neutral-200">
            <Link href="/vouchers" className="hover:text-white transition">Mã giảm giá</Link>
            <Link href="/account/points" className="hover:text-white transition">Tích điểm</Link>
            {user ? (
              <Link href="/account" className="hover:text-white transition">{user.fullName}</Link>
            ) : (
              <Link href="/login" className="hover:text-white transition">Đăng nhập / Đăng ký</Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-[1280px] mx-auto px-4 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="text-xl font-black tracking-tight text-black shrink-0 uppercase">
          POKÉVAULT
        </Link>

        {/* Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-neutral-800">
          <Link href="/" className="hover:text-black transition">Trang chủ</Link>
          <Link href="/products" className="hover:text-black transition">Tất cả sản phẩm</Link>
          <Link href="/products?productType=SINGLE" className="hover:text-black transition">Thẻ lẻ</Link>
          <Link href="/products?productType=SEALED" className="hover:text-black transition">Sealed</Link>
          <Link href="/products?productType=GRADED" className="hover:text-black transition">PSA / CGC</Link>
          <Link href="/products?productType=ACCESSORY" className="hover:text-black transition">Phụ kiện</Link>
          <Link href="/products?preorder=true" className="hover:text-black transition">Sắp về</Link>
          <Link href="/flash-sale" className="hover:text-black transition">Khuyến mãi</Link>
          <Link href="/blog" className="hover:text-black transition">Tin tức</Link>
        </nav>

        {/* Search & Utility Icons */}
        <div className="flex items-center gap-3">
          <div ref={boxRef} className="relative hidden md:block w-60">
            <form onSubmit={submitSearch} className="relative">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => suggestions.length > 0 && setOpenDrop(true)}
                placeholder="Tìm kiếm sản phẩm..."
                className="w-full pl-3 pr-9 py-1.5 rounded border border-neutral-300 bg-[#FAFAFA] focus:bg-white focus:border-black focus:outline-none text-[13px]"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-black"
                aria-label="Tìm kiếm"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {openDrop && suggestions.length > 0 && (
              <div className="absolute right-0 mt-1 w-80 bg-white border border-neutral-200 shadow-lg z-50">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={() => setOpenDrop(false)}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-neutral-50 border-b last:border-b-0 border-neutral-100"
                  >
                    <img
                      src={item.imageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
                      alt={item.name}
                      className="w-10 h-10 object-contain bg-[#FAFAFA]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-black truncate">{item.name}</div>
                      <div className="text-[11px] text-neutral-500">{item.setName || item.productType}</div>
                    </div>
                    <div className="text-xs font-semibold text-black shrink-0">{formatVnd(item.minPrice)}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {compareIds.length > 0 && (
            <Link href="/compare" className="relative p-1.5 text-neutral-800 hover:text-black" title="So sánh">
              <Scale className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 bg-black text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                {compareIds.length}
              </span>
            </Link>
          )}

          <Link href="/cart" className="relative p-1.5 text-neutral-800 hover:text-black" title="Giỏ hàng">
            <ShoppingBag className="w-5 h-5" />
            {(cart?.totalQuantity || 0) > 0 && (
              <span className="absolute -top-1 -right-1 bg-black text-white text-[10px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {cart?.totalQuantity}
              </span>
            )}
          </Link>

          {isStaff && (
            <Link href="/admin" className="p-1.5 text-neutral-800 hover:text-black" title="Quản trị">
              <LayoutDashboard className="w-5 h-5" />
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link href="/account" className="p-1.5 text-neutral-800 hover:text-black" title="Tài khoản">
                <User className="w-5 h-5" />
              </Link>
              <button onClick={logout} className="p-1.5 text-neutral-500 hover:text-black" title="Đăng xuất">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link href="/login" className="p-1.5 text-neutral-800 hover:text-black" title="Đăng nhập">
              <User className="w-5 h-5" />
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="lg:hidden border-t border-neutral-100 px-4 py-2 flex gap-4 overflow-x-auto text-xs font-medium text-neutral-700">
        <Link href="/products" className="whitespace-nowrap">Tất cả sản phẩm</Link>
        <Link href="/products?productType=SINGLE" className="whitespace-nowrap">Thẻ lẻ</Link>
        <Link href="/products?productType=SEALED" className="whitespace-nowrap">Sealed</Link>
        <Link href="/products?productType=GRADED" className="whitespace-nowrap">PSA / CGC</Link>
        <Link href="/products?productType=ACCESSORY" className="whitespace-nowrap">Phụ kiện</Link>
        <Link href="/products?preorder=true" className="whitespace-nowrap">Sắp về</Link>
        <Link href="/flash-sale" className="whitespace-nowrap">Khuyến mãi</Link>
        <Link href="/blog" className="whitespace-nowrap">Tin tức</Link>
      </div>
    </header>
  );
}
