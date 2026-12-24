"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound } from "lucide-react";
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPass: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast("Đăng nhập thành công!");
      if (["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(res.data.user.role)) {
        router.push("/admin");
      } else {
        router.push("/");
      }
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await performLogin(email, password);
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, fullName, phone })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast("Tạo tài khoản thành công!");
      router.push("/");
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const quickOAuth = async (provider: "GOOGLE" | "FACEBOOK") => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/oauth/callback", {
        method: "POST",
        body: JSON.stringify({
          provider,
          email: provider === "GOOGLE" ? "google.member@pokevault.vn" : "fb.member@pokevault.vn",
          fullName: provider === "GOOGLE" ? "Minh Anh (Google)" : "Quốc Bảo (Facebook)",
          oauthId: provider.toLowerCase() + "-demo-001"
        })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast(`Đã đăng nhập bằng ${provider === "GOOGLE" ? "Google" : "Facebook"}!`);
      router.push("/");
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-start">
      <div className="bg-white rounded-3xl border border-[#E7E2D8] p-7 shadow-sm">
        <div className="flex gap-2 p-1 rounded-xl bg-[#F7F5F0] mb-6 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode("login"); setErrorMsg(null); }}
            className={`flex-1 py-2 rounded-lg transition ${mode === "login" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500"}`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setErrorMsg(null); }}
            className={`flex-1 py-2 rounded-lg transition ${mode === "register" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500"}`}
          >
            Tạo tài khoản mới
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#C12B2B] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-semibold text-stone-700">Họ và tên</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Hoàng Minh"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] focus:bg-white focus:border-[#C12B2B] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700">Số điện thoại</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909123456"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] focus:bg-white focus:border-[#C12B2B] focus:outline-none text-sm"
                />
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-semibold text-stone-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] focus:bg-white focus:border-[#C12B2B] focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] focus:bg-white focus:border-[#C12B2B] focus:outline-none text-sm"
            />
          </div>
          <button
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold text-sm transition disabled:opacity-60"
          >
            {loading ? "Đang đăng nhập..." : mode === "login" ? "Đăng nhập" : "Đăng ký"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
          <div className="flex-1 h-px bg-[#E7E2D8]" />
          <span>Hoặc đăng nhập nhanh bằng</span>
          <div className="flex-1 h-px bg-[#E7E2D8]" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => quickOAuth("GOOGLE")}
            className="py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] text-stone-800 font-semibold text-xs hover:bg-stone-100 transition"
          >
            Google
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => quickOAuth("FACEBOOK")}
            className="py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] text-stone-800 font-semibold text-xs hover:bg-stone-100 transition"
          >
            Facebook
          </button>
        </div>
      </div>

      {/* Quick Test Accounts */}
      <div className="bg-[#1C1917] text-stone-100 rounded-3xl p-7 space-y-4">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
          <KeyRound className="w-4 h-4" /> Tài khoản dùng thử nhanh
        </div>
        <p className="text-xs text-stone-400 leading-relaxed">
          Bấm trực tiếp vào một tài khoản bên dưới để đăng nhập ngay:
        </p>
        <div className="space-y-2.5 text-xs">
          {[
            { label: "Khách hàng (có sẵn 50.000 Xu)", email: "trainer@pokevault.vn", pass: "Trainer123!" },
            { label: "Quản lý cửa hàng (Admin)", email: "admin@pokevault.vn", pass: "Admin123!" },
            { label: "Nhân viên kho & đóng gói", email: "warehouse@pokevault.vn", pass: "Staff123!" },
            { label: "Nhân viên CSKH", email: "cskh@pokevault.vn", pass: "Staff123!" }
          ].map((acc) => (
            <button
              key={acc.email}
              type="button"
              disabled={loading}
              onClick={() => {
                setMode("login");
                setEmail(acc.email);
                setPassword(acc.pass);
                performLogin(acc.email, acc.pass);
              }}
              className="w-full text-left p-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/10 transition flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-bold text-amber-300">{acc.label}</div>
                <div className="text-stone-300 mt-0.5">{acc.email} • {acc.pass}</div>
              </div>
              <span className="text-[11px] font-semibold text-stone-300 shrink-0">Vào ngay →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
