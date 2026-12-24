"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { RoleName } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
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
  const [pointModalUser, setPointModalUser] = useState<AdminUser | null>(null);
  const [delta, setDelta] = useState(10000);
  const [note, setNote] = useState("Điều chỉnh điểm thưởng");

  const loadUsers = useCallback(() => {
    apiFetch<AdminUser[]>("/api/v1/admin/users").then((r) => setUsers(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const changeRole = async (u: AdminUser, role: RoleName) => {
    try {
      await apiFetch(`/api/v1/admin/users/${u.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role })
      });
      toast(`Đã đổi vai trò của ${u.email} sang ${role}.`);
      loadUsers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleActive = async (u: AdminUser) => {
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
      toast(`Đã điều chỉnh ${delta > 0 ? "+" : ""}${delta} điểm cho ${pointModalUser.email}.`);
      setPointModalUser(null);
      loadUsers();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-4 animate-tab-panel">
      <div className="border border-neutral-200 bg-white overflow-x-auto">
        <table className="w-full text-xs text-left">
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
            {users.map((u) => {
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
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="STAFF_WAREHOUSE">STAFF_WAREHOUSE</option>
                      <option value="STAFF_CSKH">STAFF_CSKH</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-black">{u.pointBalance.toLocaleString()}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 border text-[10px] font-medium ${u.active ? "border-black text-black bg-white" : "border-red-300 text-red-700 bg-red-50"}`}>
                      {u.active ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-neutral-500 whitespace-nowrap">{formatDateTime(u.createdAt)}</td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => { setPointModalUser(u); setDelta(10000); setNote("Cộng điểm chăm sóc khách hàng"); }}
                        className="px-2.5 py-1 border border-neutral-300 hover:border-black text-black cursor-pointer"
                      >
                        Điểm
                      </button>
                      <button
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
            })}
          </tbody>
        </table>
      </div>

      {pointModalUser && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitPoints} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-semibold text-base text-black">Điều chỉnh điểm — {pointModalUser.fullName}</h3>
            <p className="text-neutral-500">Số dư hiện tại: <strong className="text-black">{pointModalUser.pointBalance.toLocaleString()}</strong> điểm. Nhập số âm để trừ.</p>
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
