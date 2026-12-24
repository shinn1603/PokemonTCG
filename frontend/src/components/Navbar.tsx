"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, ShoppingBag, User, Scale, LogOut, LayoutDashboard } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { AutocompleteItem } from "@/lib/types";
import { formatVnd } from "@/lib/format";

interface NavItem {
  id: string;
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Trang chủ", href: "/" },
  { id: "all", label: "Tất cả sản phẩm", href: "/products" },
  { id: "single", label: "Thẻ lẻ", href: "/products?productType=SINGLE" },
  { id: "sealed", label: "Sealed", href: "/products?productType=SEALED" },
  { id: "graded", label: "PSA / CGC", href: "/products?productType=GRADED" },
  { id: "accessory", label: "Phụ kiện", href: "/products?productType=ACCESSORY" },
  { id: "preorder", label: "Sắp về", href: "/products?preorder=true" },
  { id: "sale", label: "Khuyến mãi", href: "/flash-sale" },
  { id: "blog", label: "Tin tức", href: "/blog" }
];

function CategoryNavStrip() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const productType = searchParams?.get("productType") || "";
  const preorder = searchParams?.get("preorder") || "";

  const activeId = (() => {
    if (pathname === "/") return "home";
    if (pathname === "/flash-sale") return "sale";
    if (pathname.startsWith("/blog")) return "blog";
    if (pathname === "/products") {
      if (preorder === "true") return "preorder";
      if (productType === "SINGLE") return "single";
      if (productType === "SEALED") return "sealed";
      if (productType === "GRADED") return "graded";
      if (productType === "ACCESSORY") return "accessory";
      return "all";
    }
    if (pathname.startsWith("/products/")) return "all";
    return "";
  })();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const targetId = hoveredId || activeId;

  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false
  });

  const updateIndicator = (id: string) => {
    const el = linkRefs.current[id];
    if (!el) {
      setIndicator((prev) => ({ ...prev, visible: false }));
      return;
    }
    setIndicator({
      left: el.offsetLeft,
      width: el.offsetWidth,
      visible: true
    });
  };

  useLayoutEffect(() => {
    if (targetId) {
      updateIndicator(targetId);
    } else {
      setIndicator((prev) => ({ ...prev, visible: false }));
    }
  }, [targetId, pathname, productType, preorder]);

  useEffect(() => {
    const onResize = () => {
      if (targetId) updateIndicator(targetId);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [targetId]);

  return (
    <div className="border-t border-neutral-100 bg-white/80">
      <div className="max-w-[1280px] mx-auto px-4">
        <nav
          ref={navRef}
          aria-label="Danh mục chính"
          onMouseLeave={() => setHoveredId(null)}
          className="relative flex items-center gap-6 lg:gap-7 overflow-x-auto no-scrollbar h-11"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <Link
                key={item.id}
                ref={(el) => { linkRefs.current[item.id] = el; }}
                href={item.href}
                onMouseEnter={() => setHoveredId(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 ${
                  isActive ? "text-black font-semibold" : "text-neutral-600 hover:text-black"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Sliding active/hover underline bar */}
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] bg-black pointer-events-none transition-[transform,width,opacity] duration-[220ms] ease-out"
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left}px)`,
              opacity: indicator.visible ? 1 : 0
            }}
          />
        </nav>
      </div>
    </div>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { user, cart, compareIds, logout } = useApp();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [openDrop, setOpenDrop] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
    <>
      {/* Top Utility Bar — scrolls away cleanly so sticky header stays sleek */}
      <div className="bg-black text-white text-[12px] py-1.5">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-4">
          <div className="truncate text-neutral-300">
            Hotline: 0901 234 567 &nbsp;|&nbsp; TP. Hồ Chí Minh
          </div>
          <div className="flex items-center gap-4 shrink-0 text-neutral-300">
            <Link href="/vouchers" className="hover:text-white transition-colors duration-200 whitespace-nowrap">
              Mã giảm giá
            </Link>
            <Link href="/account/points" className="hover:text-white transition-colors duration-200 whitespace-nowrap">
              Tích điểm
            </Link>
            {user ? (
              <Link href="/account" className="hover:text-white transition-colors duration-200 whitespace-nowrap">
                {user.fullName}
              </Link>
            ) : (
              <Link href="/login" className="hover:text-white transition-colors duration-200 whitespace-nowrap">
                Đăng nhập / Đăng ký
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Sticky Frosted Header + Single-Line Category Strip */}
      <header
        className={`sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-neutral-200 transition-shadow duration-200 ${
          scrolled ? "shadow-[0_4px_20px_rgba(0,0,0,0.06)]" : ""
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-lg sm:text-xl font-black tracking-tight text-black shrink-0 uppercase whitespace-nowrap"
          >
            POKÉVAULT
          </Link>

          {/* Centered Search */}
          <div ref={boxRef} className="relative flex-1 max-w-md">
            <form onSubmit={submitSearch} className="relative">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => suggestions.length > 0 && setOpenDrop(true)}
                placeholder="Tìm kiếm thẻ bài, Booster Box, PSA..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full pl-3.5 pr-9 py-1.5 border border-neutral-300 bg-[#FAFAFA] focus:bg-white focus:border-black text-[13px] transition-colors duration-200"
              />
              <button
                type="submit"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black cursor-pointer transition-colors duration-200"
                aria-label="Tìm kiếm"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {openDrop && suggestions.length > 0 && (
              <div className="animate-dropdown-in absolute left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-lg z-50">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={() => setOpenDrop(false)}
                    className="flex items-center gap-3 px-3 py-2.5 hover:bg-[#FAFAFA] border-b last:border-b-0 border-neutral-100 transition-colors duration-150"
                  >
                    <img
                      src={item.imageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
                      alt={item.name}
                      className="w-10 h-10 object-contain bg-[#FAFAFA] border border-neutral-100 p-0.5 shrink-0"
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

          {/* Utility Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {compareIds.length > 0 && (
              <Link
                href="/compare"
                className="relative p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
                title="So sánh"
              >
                <Scale className="w-[18px] h-[18px]" />
                <span className="absolute top-0.5 right-0.5 bg-black text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {compareIds.length}
                </span>
              </Link>
            )}

            <Link
              href="/cart"
              className="relative p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
              title="Giỏ hàng"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {(cart?.totalQuantity || 0) > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-black text-white text-[10px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                  {cart?.totalQuantity}
                </span>
              )}
            </Link>

            {isStaff && (
              <Link
                href="/admin"
                className="p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
                title="Quản trị cửa hàng"
              >
                <LayoutDashboard className="w-[18px] h-[18px]" />
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-1">
                <Link
                  href="/account"
                  className="p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
                  title="Tài khoản"
                >
                  <User className="w-[18px] h-[18px]" />
                </Link>
                <button
                  onClick={logout}
                  className="p-2 text-neutral-500 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 transition-colors duration-200 cursor-pointer"
                title="Đăng nhập"
              >
                <User className="w-[18px] h-[18px]" />
              </Link>
            )}
          </div>
        </div>

        {/* Dedicated Single-Line Category Bar with Animated Sliding Indicator */}
        <React.Suspense
          fallback={
            <div className="border-t border-neutral-100 h-11 max-w-[1280px] mx-auto px-4 flex items-center gap-6 text-[13px] text-neutral-500 overflow-x-auto no-scrollbar">
              {NAV_ITEMS.map((i) => (
                <span key={i.id} className="whitespace-nowrap shrink-0">{i.label}</span>
              ))}
            </div>
          }
        >
          <CategoryNavStrip />
        </React.Suspense>
      </header>
    </>
  );
}
