"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { UserProfile } from "@/lib/types";
import { useApp } from "@/context/AppContext";

interface AuthRes {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export default function LoginPage() {
  const router = useRouter();
  const { loginWithTokens, toast } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("trainer@pokevault.vn");
  const [password, setPassword] = useState("Trainer123!");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const path = mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const body = mode === "login" ? { email, password } : { email, password, fullName, phone };
      const res = await apiFetch<AuthRes>(path, { method: "POST", body: JSON.stringify(body) });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast(mode === "login" ? "Chào mừng trở lại PokéVault!" : "Đăng ký tài khoản thành công!");
      if (["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(res.data.user.role)) {
        router.push("/admin");
      } else {
        router.push("/");
      }
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  const quickOAuth = async (provider: "GOOGLE" | "FACEBOOK") => {
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/oauth/callback", {
        method: "POST",
        body: JSON.stringify({
          provider,
          email: provider === "GOOGLE" ? "google.collector@pokevault.vn" : "fb.collector@pokevault.vn",
          fullName: provider === "GOOGLE" ? "Google Collector" : "Facebook Collector",
          oauthId: provider.toLowerCase() + "-demo-001"
        })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast(`Đăng nhập bằng ${provider} thành công!`);
      router.push("/");
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (e: string, p: string) => {
    setMode("login");
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-start">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm">
        <div className="flex gap-2 p-1 rounded-xl bg-slate-100 mb-6 text-xs font-bold">
          <button
            onClick={() => setMode("login")}
            className={`flex-1 py-2 rounded-lg ${mode === "login" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"}`}
          >
            Đăng nhập
          </button>
          <button
            onClick={() => setMode("register")}
            className={`flex-1 py-2 rounded-lg ${mode === "register" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"}`}
          >
            Đăng ký tài khoản
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-bold text-slate-700">Họ và tên</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Số điện thoại VN (10 số)</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909123456"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-bold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
          >
            {loading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="flex-1 h-px bg-slate-200" />
          <span>Hoặc Social Login (OAuth2)</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => quickOAuth("GOOGLE")}
            className="py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-bold text-xs hover:bg-rose-100"
          >
            Google OAuth
          </button>
          <button
            type="button"
            onClick={() => quickOAuth("FACEBOOK")}
            className="py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 font-bold text-xs hover:bg-blue-100"
          >
            Facebook OAuth
          </button>
        </div>
      </div>

      {/* Quick Demo Accounts Panel */}
      <div className="bg-slate-900 text-white rounded-3xl p-7 space-y-4">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <ShieldCheck className="w-5 h-5" /> Tài khoản Demo (Phân quyền RBAC)
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Nhấn chọn nhanh 1 vai trò bên dưới để điền sẵn thông tin đăng nhập và trải nghiệm đầy đủ các phân hệ của đồ án:
        </p>
        <div className="space-y-2.5 text-xs">
          {[
            { role: "Khách hàng (50.000 PokéPoint)", email: "trainer@pokevault.vn", pass: "Trainer123!" },
            { role: "Quản trị viên (ADMIN)", email: "admin@pokevault.vn", pass: "Admin123!" },
            { role: "Nhân viên Kho (STAFF_WAREHOUSE)", email: "warehouse@pokevault.vn", pass: "Staff123!" },
            { role: "Nhân viên CSKH (STAFF_CSKH)", email: "cskh@pokevault.vn", pass: "Staff123!" }
          ].map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc.email, acc.pass)}
              className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition"
            >
              <div className="font-bold text-amber-300">{acc.role}</div>
              <div className="text-slate-300 mt-0.5">{acc.email} / {acc.pass}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
