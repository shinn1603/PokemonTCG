"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { RoleName } from "@/lib/types";
import { formatDateTime, formatNumber, ROLE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";

interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  role: RoleName;
  pointBalance: number;
  active: boolean;
  createdAt: string;
}

export default function UsersTab() {
  const { user: currentUser, toast } = useApp();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "LOCKED">("ALL");

  const [pointModalUser, setPointModalUser] = useState<AdminUser | null>(null);
  const [delta, setDelta] = useState(10000);
  const [note, setNote] = useState("Điều chỉnh điểm thưởng");

  const loadUsers = useCallback(() => {
    apiFetch<AdminUser[]>("/api/v1/admin/users").then((r) => setUsers(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPointModalUser(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredUsers = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && !u.active) return false;
      if (statusFilter === "LOCKED" && u.active) return false;
      if (!kw) return true;
      return (
        u.fullName.toLowerCase().includes(kw) ||
        u.email.toLowerCase().includes(kw) ||
        (u.phone || "").toLowerCase().includes(kw)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const changeRole = async (u: AdminUser, role: RoleName) => {
    if (!confirm(`Đổi vai trò của "${u.email}" sang "${ROLE_LABEL[role] || role}"?`)) return;
    try {
      await apiFetch(`/api/v1/admin/users/${u.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role })
      });
      toast(`Đã đổi vai trò của ${u.email} sang ${ROLE_LABEL[role] || role}.`);
      loadUsers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleActive = async (u: AdminUser) => {
    const actionLabel = u.active ? "khóa" : "mở khóa";
    if (!confirm(`Xác nhận ${actionLabel} tài khoản "${u.email}"?`)) return;
    try {
      const res = await apiFetch(`/api/v1/admin/users/${u.id}/toggle-active`, { method: "PATCH" });
      toast(res.message);
      loadUsers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const submitPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointModalUser) return;
    try {
      await apiFetch(`/api/v1/admin/users/${pointModalUser.id}/points`, {
        method: "POST",
        body: JSON.stringify({ delta: Number(delta), note: note.trim() })
      });
      toast(`Đã điều chỉnh ${delta > 0 ? "+" : ""}${formatNumber(delta)} điểm cho ${pointModalUser.email}.`);
      setPointModalUser(null);
      loadUsers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-4 animate-tab-panel">
      {/* Search & Filter Bar */}
      <div className="border border-neutral-200 bg-[#FAFAFA] p-4 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, email, SĐT..."
            className="w-full pl-3 pr-9 py-2 border border-neutral-300 bg-white focus:border-black"
          />
          <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-2.5 py-2 border border-neutral-300 bg-white">
          <option value="ALL">Mọi vai trò ({users.length})</option>
          <option value="CUSTOMER">Khách hàng</option>
          <option value="STAFF_WAREHOUSE">Nhân viên kho</option>
          <option value="STAFF_CSKH">Nhân viên CSKH</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="px-2.5 py-2 border border-neutral-300 bg-white">
          <option value="ALL">Mọi trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </select>
      </div>

      <div className="border border-neutral-200 bg-white overflow-x-auto">
        <table className="w-full min-w-[700px] text-xs text-left">
          <thead>
            <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-neutral-500">
              <th className="py-2.5 px-3 font-medium">Người dùng</th>
              <th className="py-2.5 px-3 font-medium">Vai trò</th>
              <th className="py-2.5 px-3 font-medium text-right">Điểm thưởng</th>
              <th className="py-2.5 px-3 font-medium">Trạng thái</th>
              <th className="py-2.5 px-3 font-medium">Ngày tạo</th>
              <th className="py-2.5 px-3 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {filteredUsers.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-neutral-500">Không tìm thấy người dùng phù hợp.</td></tr>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr key={u.id} className={u.active ? "" : "bg-neutral-50 opacity-70"}>
                    <td className="py-3 px-3">
                      <div className="font-medium text-black">{u.fullName} {isSelf && <span className="text-[10px] text-neutral-500">(Bạn)</span>}</div>
                      <div className="text-neutral-500">{u.email}{u.phone ? ` · ${u.phone}` : ""}</div>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value as RoleName)}
                        className="px-2 py-1 border border-neutral-300 bg-white disabled:opacity-50 text-xs"
                      >
                        <option value="CUSTOMER">Khách hàng</option>
                        <option value="STAFF_WAREHOUSE">Nhân viên kho</option>
                        <option value="STAFF_CSKH">Nhân viên CSKH</option>
                        <option value="ADMIN">Quản trị viên</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-black whitespace-nowrap">{formatNumber(u.pointBalance)}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 border text-[10px] font-medium whitespace-nowrap ${u.active ? "border-black text-black bg-white" : "border-red-300 text-red-700 bg-red-50"}`}>
                        {u.active ? "Hoạt động" : "Đã khóa"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-neutral-500 whitespace-nowrap">{formatDateTime(u.createdAt)}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setPointModalUser(u); setDelta(10000); setNote("Cộng điểm chăm sóc khách hàng"); }}
                          className="px-2.5 py-1 border border-neutral-300 hover:border-black text-black cursor-pointer"
                        >
                          Điểm
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => toggleActive(u)}
                          className="px-2.5 py-1 border border-neutral-300 hover:border-black disabled:opacity-40 disabled:cursor-not-allowed text-black cursor-pointer"
                        >
                          {u.active ? "Khóa" : "Mở khóa"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pointModalUser && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitPoints} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Điều chỉnh điểm — {pointModalUser.fullName}</h3>
              <button type="button" onClick={() => setPointModalUser(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-neutral-500">Số dư hiện tại: <strong className="text-black">{formatNumber(pointModalUser.pointBalance)}</strong> điểm. Nhập số âm để trừ.</p>
            <input type="number" required value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="w-full px-3 py-2 border border-neutral-300" />
            <input required placeholder="Lý do điều chỉnh *" value={note} onChange={(e) => setNote(e.target.value)} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPointModalUser(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Xác nhận</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
