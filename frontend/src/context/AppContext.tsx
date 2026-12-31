"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { apiFetch, clearAuthTokens, getAccessToken, setAuthTokens } from "@/lib/api";
import { CartData, StorefrontConfig, UserProfile } from "@/lib/types";

interface ToastAction {
  label: string;
  href: string;
}

interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
  action?: ToastAction;
}

interface AppContextValue {
  user: UserProfile | null;
  cart: CartData | null;
  storeConfig: StorefrontConfig | null;
  compareIds: number[];
  loadingAuth: boolean;
  toast: (text: string, type?: "success" | "error" | "info", action?: ToastAction) => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshStoreConfig: () => Promise<void>;
  loginWithTokens: (accessToken: string, refreshToken: string, profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (variantId: number, quantity?: number) => Promise<boolean>;
  toggleCompare: (productId: number) => void;
  clearCompare: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [storeConfig, setStoreConfig] = useState<StorefrontConfig | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const compareIdsRef = useRef<number[]>([]);
  compareIdsRef.current = compareIds;

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, type: "success" | "error" | "info" = "success", action?: ToastAction) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, type, text, action }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshStoreConfig = useCallback(async () => {
    try {
      const res = await apiFetch<StorefrontConfig>("/api/v1/storefront/config");
      setStoreConfig(res.data);
    } catch {}
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getAccessToken()) {
      setCart(null);
      return;
    }
    try {
      const res = await apiFetch<CartData>("/api/v1/cart");
      setCart(res.data);
    } catch {
      setCart(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null);
      setLoadingAuth(false);
      return;
    }
    try {
      const res = await apiFetch<UserProfile>("/api/v1/auth/me");
      setUser(res.data);
      await refreshCart();
    } catch {
      clearAuthTokens();
      setUser(null);
      setCart(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [refreshCart]);

  useEffect(() => {
    refreshStoreConfig();
    refreshUser();
    try {
      const saved = localStorage.getItem("pv_compare_ids");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCompareIds(parsed);
          compareIdsRef.current = parsed;
        }
      }
    } catch {}
  }, [refreshStoreConfig, refreshUser]);

  const loginWithTokens = async (accessToken: string, refreshToken: string, profile: UserProfile) => {
    setAuthTokens(accessToken, refreshToken);
    setUser(profile);
    await refreshCart();
  };

  const logout = async () => {
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
    } catch {}
    clearAuthTokens();
    setUser(null);
    setCart(null);
    toast("Đã đăng xuất.", "info");
  };

  const addToCart = async (variantId: number, quantity = 1): Promise<boolean> => {
    if (!user) {
      const currentPath =
        typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : "/";
      toast(
        "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.",
        "error",
        { label: "Đăng nhập", href: `/login?redirect=${encodeURIComponent(currentPath)}` }
      );
      return false;
    }
    try {
      const res = await apiFetch<CartData>("/api/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({ variantId, quantity })
      });
      setCart(res.data);
      toast("Đã thêm vào giỏ hàng.", "success", { label: "Xem giỏ", href: "/cart" });
      return true;
    } catch (e: unknown) {
      toast((e as Error).message, "error");
      return false;
    }
  };

  const toggleCompare = useCallback((productId: number) => {
    const prev = compareIdsRef.current;
    let next: number[];
    if (prev.includes(productId)) {
      next = prev.filter((id) => id !== productId);
      compareIdsRef.current = next;
      setCompareIds(next);
      localStorage.setItem("pv_compare_ids", JSON.stringify(next));
      toast("Đã bỏ khỏi danh sách so sánh.", "info");
      return;
    }
    if (prev.length >= 4) {
      toast("Chỉ so sánh tối đa 4 sản phẩm.", "error");
      return;
    }
    next = [...prev, productId];
    compareIdsRef.current = next;
    setCompareIds(next);
    localStorage.setItem("pv_compare_ids", JSON.stringify(next));
    toast(`Đã thêm vào so sánh (${next.length}/4).`, "info", { label: "So sánh", href: "/compare" });
  }, [toast]);

  const clearCompare = useCallback(() => {
    compareIdsRef.current = [];
    setCompareIds([]);
    localStorage.removeItem("pv_compare_ids");
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        cart,
        storeConfig,
        compareIds,
        loadingAuth,
        toast,
        refreshUser,
        refreshCart,
        refreshStoreConfig,
        loginWithTokens,
        logout,
        addToCart,
        toggleCompare,
        clearCompare
      }}
    >
      {children}
      <div className="fixed top-4 right-4 z-[999] flex flex-col gap-2 max-w-[92vw] sm:max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-toast-in px-4 py-3 text-xs font-medium border shadow-md backdrop-blur-sm flex items-center justify-between gap-3 ${
              t.type === "error"
                ? "bg-white/95 text-red-700 border-red-300"
                : "bg-black/95 text-white border-black"
            }`}
          >
            <span>{t.text}</span>
            {t.action && (
              <Link
                href={t.action.href}
                className={`shrink-0 underline underline-offset-2 font-semibold ${
                  t.type === "error" ? "text-black" : "text-white"
                }`}
              >
                {t.action.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
