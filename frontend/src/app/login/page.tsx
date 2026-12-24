"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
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
      toast("Đăng nhập thành công.");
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
      toast("Đăng ký tài khoản thành công.");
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
          fullName: provider === "GOOGLE" ? "Minh Anh" : "Quốc Bảo",
          oauthId: provider.toLowerCase() + "-demo-001"
        })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast(`Đăng nhập bằng ${provider === "GOOGLE" ? "Google" : "Facebook"} thành công.`);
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
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-10 items-start">
      <div className="bg-white border border-neutral-200 p-7">
        <div className="flex border-b border-neutral-200 mb-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => { setMode("login"); setErrorMsg(null); }}
            className={`flex-1 pb-3 border-b-2 transition-colors ${
              mode === "login" ? "border-black text-black" : "border-transparent text-neutral-400 hover:text-black"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setErrorMsg(null); }}
            className={`flex-1 pb-3 border-b-2 transition-colors ${
              mode === "register" ? "border-black text-black" : "border-transparent text-neutral-400 hover:text-black"
            }`}
          >
            Đăng ký
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 border border-red-200 bg-red-50 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-medium text-neutral-700">Họ và tên</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-700">Số điện thoại</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909123456"
                  className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
                />
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-medium text-neutral-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
            />
          </div>
          <button
            disabled={loading}
            className="w-full py-3 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide disabled:opacity-50"
          >
            {loading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
          <div className="flex-1 h-px bg-neutral-200" />
          <span>Hoặc</span>
          <div className="flex-1 h-px bg-neutral-200" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => quickOAuth("GOOGLE")}
            className="py-2.5 border border-neutral-300 bg-white text-black text-xs font-medium hover:border-black"
          >
            Google
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => quickOAuth("FACEBOOK")}
            className="py-2.5 border border-neutral-300 bg-white text-black text-xs font-medium hover:border-black"
          >
            Facebook
          </button>
        </div>
      </div>

      {/* Demo Accounts */}
      <div className="bg-[#FAFAFA] border border-neutral-200 p-7 space-y-4">
        <div className="text-sm font-semibold text-black uppercase tracking-wide">Tài khoản dùng thử</div>
        <p className="text-xs text-neutral-500">Chọn một tài khoản để đăng nhập nhanh:</p>
        <div className="space-y-2 text-xs">
          {[
            { label: "Khách hàng (50.000 điểm)", email: "trainer@pokevault.vn", pass: "Trainer123!" },
            { label: "Quản trị viên (Admin)", email: "admin@pokevault.vn", pass: "Admin123!" },
            { label: "Nhân viên kho", email: "warehouse@pokevault.vn", pass: "Staff123!" },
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
              className="w-full text-left p-3 bg-white border border-neutral-200 hover:border-black flex items-center justify-between gap-2 transition-colors"
            >
              <div>
                <div className="font-medium text-black">{acc.label}</div>
                <div className="text-neutral-500 mt-0.5">{acc.email} · {acc.pass}</div>
              </div>
              <span className="text-[11px] font-medium text-black shrink-0">Đăng nhập</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
