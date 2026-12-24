"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiFetch, clearAuthTokens, getAccessToken, setAuthTokens } from "@/lib/api";
import { CartData, UserProfile } from "@/lib/types";

interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

interface AppContextValue {
  user: UserProfile | null;
  cart: CartData | null;
  compareIds: number[];
  loadingAuth: boolean;
  toast: (text: string, type?: "success" | "error" | "info") => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  loginWithTokens: (accessToken: string, refreshToken: string, profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (variantId: number, quantity?: number) => Promise<void>;
  toggleCompare: (productId: number) => void;
  clearCompare: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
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
    refreshUser();
    try {
      const saved = localStorage.getItem("pv_compare_ids");
      if (saved) setCompareIds(JSON.parse(saved));
    } catch {}
  }, [refreshUser]);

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
    toast("Đã đăng xuất tài khoản", "info");
  };

  const addToCart = async (variantId: number, quantity = 1) => {
    if (!user) {
      toast("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng", "error");
      return;
    }
    const res = await apiFetch<CartData>("/api/v1/cart/items", {
      method: "POST",
      body: JSON.stringify({ variantId, quantity })
    });
    setCart(res.data);
    toast("Đã thêm sản phẩm vào giỏ hàng!");
  };

  const toggleCompare = (productId: number) => {
    setCompareIds((prev) => {
      let next: number[];
      if (prev.includes(productId)) {
        next = prev.filter((id) => id !== productId);
      } else if (prev.length >= 4) {
        toast("Chỉ so sánh tối đa 4 sản phẩm cùng lúc", "error");
        return prev;
      } else {
        next = [...prev, productId];
        toast("Đã thêm vào danh sách so sánh", "info");
      }
      localStorage.setItem("pv_compare_ids", JSON.stringify(next));
      return next;
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    localStorage.removeItem("pv_compare_ids");
  };

  return (
    <AppContext.Provider
      value={{
        user,
        cart,
        compareIds,
        loadingAuth,
        toast,
        refreshUser,
        refreshCart,
        loginWithTokens,
        logout,
        addToCart,
        toggleCompare,
        clearCompare
      }}
    >
      {children}
      {/* Floating Toast Container */}
      <div className="fixed top-4 right-4 z-[999] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium border transition-all ${
              t.type === "error"
                ? "bg-rose-600 text-white border-rose-700"
                : t.type === "info"
                ? "bg-slate-900 text-white border-slate-700"
                : "bg-emerald-600 text-white border-emerald-700"
            }`}
          >
            {t.text}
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
