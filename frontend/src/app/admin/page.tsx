"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { OrderRecord, ProductDetail, Voucher } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/format";
import SlidingTabs, { TabOption } from "@/components/SlidingTabs";
import DashboardTab, { DashboardStats } from "@/components/admin/DashboardTab";
import OrdersTab from "@/components/admin/OrdersTab";
import CatalogTab from "@/components/admin/CatalogTab";
import PromotionsTab from "@/components/admin/PromotionsTab";
import AftersalesTab, { AdminReturn } from "@/components/admin/AftersalesTab";
import UsersTab from "@/components/admin/UsersTab";
import BlogTab from "@/components/admin/BlogTab";
import SupportTab, { ChatRoomItem } from "@/components/admin/SupportTab";
import EmailsTab from "@/components/admin/EmailsTab";
import SettingsTab from "@/components/admin/SettingsTab";

type AdminTabId = "dashboard" | "orders" | "catalog" | "promotions" | "aftersales" | "users" | "emails" | "settings" | "blog" | "support";

export default function AdminPage() {
  const { user } = useApp();
  const [tab, setTab] = useState<AdminTabId>("dashboard");
  const [catalogPreset, setCatalogPreset] = useState<{ search?: string; statusFilter?: "ALL" | "ACTIVE" | "HIDDEN" | "LOW_STOCK"; nonce: number } | null>(null);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [returns, setReturns] = useState<AdminReturn[]>([]);
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);

  const isStaff = user && ["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(user.role);

  useEffect(() => {
    document.title = "Quản trị cửa hàng | PokéVault Store";
  }, []);

  useEffect(() => {
    if (!user) return;
    if (user.role === "STAFF_WAREHOUSE") setTab("orders");
    if (user.role === "STAFF_CSKH") setTab("aftersales");
  }, [user]);

  const loadData = useCallback(async () => {
    if (!user || !isStaff) return;
    if (user.role === "ADMIN") {
      apiFetch<DashboardStats>("/api/v1/admin/analytics/dashboard").then((r) => setStats(r.data)).catch(() => {});
      apiFetch<Voucher[]>("/api/v1/admin/vouchers").then((r) => setVouchers(r.data || [])).catch(() => {});
    }
    if (user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE") {
      apiFetch<ProductDetail[]>("/api/v1/admin/catalog/products").then((r) => setProducts(r.data || [])).catch(() => {});
    }
    // All staff roles (ADMIN, STAFF_WAREHOUSE, STAFF_CSKH) can view orders; CSKH is read-only
    apiFetch<OrderRecord[]>("/api/v1/admin/orders").then((r) => setOrders(r.data || [])).catch(() => {});

    if (user.role === "ADMIN" || user.role === "STAFF_CSKH") {
      apiFetch<AdminReturn[]>("/api/v1/admin/returns").then((r) => setReturns(r.data || [])).catch(() => {});
      apiFetch<ChatRoomItem[]>("/api/v1/admin/support/rooms").then((r) => setRooms(r.data || [])).catch(() => {});
    }
  }, [user, isStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user || !isStaff) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-semibold text-black">Quản trị hệ thống</h1>
        <p className="text-sm text-neutral-500">Vui lòng đăng nhập bằng tài khoản quản trị, kho hoặc CSKH.</p>
        <Link href="/login?redirect=/admin" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium uppercase">
          Đăng nhập
        </Link>
      </div>
    );
  }

  const unreadTotal = rooms.reduce((acc, r) => acc + (r.unreadCount || 0), 0);

  const adminTabs: TabOption<AdminTabId>[] = [
    ...(user.role === "ADMIN" ? [{ id: "dashboard" as const, label: "Tổng quan" }] : []),
    { id: "orders" as const, label: `Đơn hàng (${orders.length})` },
    ...((user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE") ? [{ id: "catalog" as const, label: "Kho hàng" }] : []),
    ...(user.role === "ADMIN" ? [{ id: "promotions" as const, label: "Khuyến mãi" }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_CSKH") ? [{ id: "aftersales" as const, label: "Đổi trả & Đánh giá" }] : []),
    ...(user.role === "ADMIN" ? [{ id: "users" as const, label: "Người dùng" }] : []),
    ...(user.role === "ADMIN" ? [{ id: "emails" as const, label: "Nhật ký Email" }] : []),
    ...(user.role === "ADMIN" ? [{ id: "settings" as const, label: "Cấu hình & Nội dung" }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_CSKH") ? [{ id: "blog" as const, label: "Blog & Bình luận" }] : []),
    ...((user.role === "ADMIN" || user.role === "STAFF_CSKH") ? [{ id: "support" as const, label: `Hỗ trợ (${unreadTotal > 0 ? `${unreadTotal} mới` : rooms.length})` }] : [])
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-7">
      <div className="space-y-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">
            {ROLE_LABEL[user.role] || user.role} · {user.fullName}
          </div>
          <h1 className="text-2xl font-semibold text-black mt-0.5">Quản trị cửa hàng</h1>
        </div>
        <SlidingTabs tabs={adminTabs} activeId={tab} onChange={setTab} variant="underline" />
      </div>

      {tab === "dashboard" && user.role === "ADMIN" && (
        <DashboardTab
          stats={stats}
          onJumpToLowStock={(sku) => {
            setCatalogPreset({
              search: sku || "",
              statusFilter: sku ? "ALL" : "LOW_STOCK",
              nonce: Date.now()
            });
            setTab("catalog");
          }}
        />
      )}
      {tab === "orders" && (
        <OrdersTab orders={orders} onReload={loadData} readOnly={user.role === "STAFF_CSKH"} />
      )}
      {tab === "catalog" && (user.role === "ADMIN" || user.role === "STAFF_WAREHOUSE") && (
        <CatalogTab
          products={products}
          onReload={loadData}
          warehouseOnly={user.role === "STAFF_WAREHOUSE"}
          initialFilter={catalogPreset}
        />
      )}
      {tab === "promotions" && user.role === "ADMIN" && (
        <PromotionsTab vouchers={vouchers} products={products} onReloadVouchers={loadData} />
      )}
      {tab === "aftersales" && (user.role === "ADMIN" || user.role === "STAFF_CSKH") && (
        <AftersalesTab returns={returns} onReloadReturns={loadData} />
      )}
      {tab === "users" && user.role === "ADMIN" && <UsersTab />}
      {tab === "emails" && user.role === "ADMIN" && <EmailsTab />}
      {tab === "settings" && user.role === "ADMIN" && <SettingsTab />}
      {tab === "blog" && (user.role === "ADMIN" || user.role === "STAFF_CSKH") && <BlogTab />}
      {tab === "support" && (user.role === "ADMIN" || user.role === "STAFF_CSKH") && (
        <SupportTab rooms={rooms} onReloadRooms={loadData} />
      )}
    </div>
  );
}
