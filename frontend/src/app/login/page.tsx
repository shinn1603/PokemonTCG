"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { UserProfile } from "@/lib/types";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

interface AuthRes {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const { loginWithTokens, toast } = useApp();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = mode === "login" ? "Đăng nhập | PokéVault Store" : "Đăng ký | PokéVault Store";
  }, [mode]);

  const navigateAfterAuth = (user: UserProfile) => {
    if (redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")) {
      router.push(redirectTarget);
      return;
    }
    if (["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(user.role)) {
      router.push("/admin");
    } else {
      router.push("/");
    }
  };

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
      navigateAfterAuth(res.data.user);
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
    if (password.length < 6) {
      setErrorMsg("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Xác nhận mật khẩu không khớp.");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password, fullName: fullName.trim(), phone: phone.trim() })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast("Đăng ký tài khoản thành công.");
      navigateAfterAuth(res.data.user);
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
      navigateAfterAuth(res.data.user);
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (next: "login" | "register") => {
    setMode(next);
    setErrorMsg(null);
    if (next === "register") {
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-10 items-start">
      <div className="bg-white/95 backdrop-blur-sm border border-neutral-200 p-7">
        <div className="mb-6">
          <SlidingTabs
            tabs={[
              { id: "login", label: "Đăng nhập" },
              { id: "register", label: "Đăng ký" }
            ]}
            activeId={mode}
            onChange={handleModeChange}
            variant="underline"
          />
        </div>

        {errorMsg && (
          <div className="animate-fade-in mb-4 p-3 border border-red-200 bg-red-50 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form key={mode} onSubmit={submit} className="space-y-4 animate-tab-panel">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-medium text-neutral-700">Họ và tên *</label>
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
            <label className="text-xs font-medium text-neutral-700">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700">Mật khẩu *</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full pl-3 pr-10 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          {mode === "register" && (
            <div>
              <label className="text-xs font-medium text-neutral-700">Xác nhận mật khẩu *</label>
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                className="mt-1 w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
              />
            </div>
          )}
          <button
            disabled={loading}
            className="w-full py-3 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide disabled:opacity-50 cursor-pointer"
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
            className="py-2.5 border border-neutral-300 bg-white text-black text-xs font-medium hover:border-black cursor-pointer"
          >
            Google
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => quickOAuth("FACEBOOK")}
            className="py-2.5 border border-neutral-300 bg-white text-black text-xs font-medium hover:border-black cursor-pointer"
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
            { label: "Khách hàng thành viên", email: "trainer@pokevault.vn", pass: "Trainer123!" },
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
              className="w-full text-left p-3 bg-white border border-neutral-200 hover:border-black flex items-center justify-between gap-2 transition-colors cursor-pointer"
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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto p-12 text-center text-xs text-neutral-500">Đang tải...</div>}>
      <LoginContent />
    </Suspense>
  );
}
