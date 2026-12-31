"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Mail, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { AuthConfig, OtpSendResult, UserProfile } from "@/lib/types";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

interface AuthRes {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: { client_id: string; callback: (res: { credential?: string }) => void }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const { loginWithTokens, toast } = useApp();

  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // OTP states (shared cleanly for Register & Forgot Password)
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Google Demo modal (only shown when real GOOGLE_CLIENT_ID is not configured yet)
  const [googleDemoOpen, setGoogleDemoOpen] = useState(false);
  const [googleDemoEmail, setGoogleDemoEmail] = useState("");
  const [googleDemoName, setGoogleDemoName] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const navigateAfterAuth = useCallback((user: UserProfile) => {
    if (redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")) {
      router.push(redirectTarget);
      return;
    }
    if (["ADMIN", "STAFF_WAREHOUSE", "STAFF_CSKH"].includes(user.role)) {
      router.push("/admin");
    } else {
      router.push("/");
    }
  }, [redirectTarget, router]);

  useEffect(() => {
    document.title =
      mode === "login"
        ? "Đăng nhập | PokéVault Store"
        : mode === "register"
        ? "Đăng ký | PokéVault Store"
        : "Quên mật khẩu | PokéVault Store";
  }, [mode]);

  useEffect(() => {
    apiFetch<AuthConfig>("/api/v1/auth/config")
      .then((r) => setAuthConfig(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => setOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/google", {
        method: "POST",
        body: JSON.stringify({ idToken: credential })
      });
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast("Đăng nhập Google thành công.");
      navigateAfterAuth(res.data.user);
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [loginWithTokens, navigateAfterAuth, toast]);

  // Load official Google Identity Services button when clientId is configured
  const effectiveGoogleClientId =
    authConfig?.googleConfigured && authConfig.googleClientId
      ? authConfig.googleClientId
      : process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  useEffect(() => {
    if (!effectiveGoogleClientId || mode === "forgot") return;

    const initButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: effectiveGoogleClientId,
        callback: (response) => {
          if (response.credential) {
            handleGoogleCredential(response.credential);
          }
        }
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 340,
        locale: "vi"
      });
    };

    if (window.google?.accounts?.id) {
      initButton();
      return;
    }

    const existingScript = document.getElementById("google-gsi-script");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initButton;
      document.head.appendChild(script);
    } else {
      existingScript.addEventListener("load", initButton);
      return () => existingScript.removeEventListener("load", initButton);
    }
  }, [effectiveGoogleClientId, handleGoogleCredential, mode]);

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

  const requestOtp = async (purpose: "REGISTER" | "RESET_PASSWORD") => {
    if (!email.trim()) {
      setErrorMsg("Vui lòng nhập email trước khi gửi mã OTP.");
      return;
    }
    setErrorMsg(null);
    setSendingOtp(true);
    try {
      const endpoint = purpose === "REGISTER" ? "/api/v1/auth/otp/register" : "/api/v1/auth/forgot-password";
      const res = await apiFetch<OtpSendResult>(endpoint, {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), fullName: fullName.trim() || null })
      });
      setOtpSent(true);
      setOtpCooldown(res.data.cooldownSeconds || 30);
      setDevOtpHint(res.data.devOtpCode || null);
      toast(
        res.data.mailEnabled
          ? `Đã gửi mã OTP 6 số tới ${res.data.email}.`
          : `Đã tạo mã OTP xác thực cho ${res.data.email}.`
      );
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setSendingOtp(false);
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
    if (!/^[0-9]{6}$/.test(otpCode.trim())) {
      setErrorMsg("Vui lòng nhập đúng mã OTP 6 chữ số đã gửi về email.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      if (mode === "register") {
        const res = await apiFetch<AuthRes>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            password,
            fullName: fullName.trim(),
            phone: phone.trim(),
            otpCode: otpCode.trim()
          })
        });
        await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
        toast("Xác thực email & đăng ký tài khoản thành công.");
        navigateAfterAuth(res.data.user);
      } else {
        await apiFetch("/api/v1/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            otpCode: otpCode.trim(),
            newPassword: password
          })
        });
        toast("Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setOtpCode("");
        setOtpSent(false);
        setDevOtpHint(null);
      }
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const submitDemoGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch<AuthRes>("/api/v1/auth/oauth/callback", {
        method: "POST",
        body: JSON.stringify({
          provider: "GOOGLE",
          email: googleDemoEmail.trim(),
          fullName: googleDemoName.trim() || "Thành viên Google",
          oauthId: "google-demo-" + googleDemoEmail.trim().toLowerCase()
        })
      });
      setGoogleDemoOpen(false);
      await loginWithTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
      toast("Đăng nhập bằng Google thành công.");
      navigateAfterAuth(res.data.user);
    } catch (err: unknown) {
      const msg = (err as Error).message;
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (next: "login" | "register" | "forgot") => {
    setMode(next);
    setErrorMsg(null);
    setOtpCode("");
    setOtpSent(false);
    setDevOtpHint(null);
    setConfirmPassword("");
    if (next === "register") {
      setEmail("");
      setPassword("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-10 items-start">
      <div className="bg-white/95 backdrop-blur-sm border border-neutral-200 p-7">
        <div className="mb-6">
          <SlidingTabs
            tabs={[
              { id: "login" as const, label: "Đăng nhập" },
              { id: "register" as const, label: "Đăng ký (OTP)" },
              { id: "forgot" as const, label: "Quên mật khẩu" }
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
            <div className="mt-1 flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="flex-1 px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm"
              />
              {mode !== "login" && (
                <button
                  type="button"
                  disabled={sendingOtp || otpCooldown > 0}
                  onClick={() => requestOtp(mode === "register" ? "REGISTER" : "RESET_PASSWORD")}
                  className="px-3.5 py-2 border border-black bg-white hover:bg-black hover:text-white text-black text-xs font-medium shrink-0 disabled:opacity-45 cursor-pointer transition-colors"
                >
                  {sendingOtp ? "Đang gửi..." : otpCooldown > 0 ? `Gửi lại (${otpCooldown}s)` : otpSent ? "Gửi lại OTP" : "Gửi mã OTP"}
                </button>
              )}
            </div>
          </div>

          {mode !== "login" && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-neutral-700 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Mã OTP xác thực Email (6 số) *
              </label>
              <input
                required
                maxLength={6}
                inputMode="numeric"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Nhập 6 chữ số OTP"
                className="w-full px-3 py-2.5 border border-neutral-300 bg-white focus:border-black focus:outline-none text-sm font-mono tracking-[0.25em]"
              />
              {otpSent && (
                <div className="p-2.5 bg-[#FAFAFA] border border-neutral-200 text-[11px] text-neutral-600 space-y-1">
                  <div className="flex items-center gap-1 text-black font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {authConfig?.mailEnabled
                      ? `Mã OTP đã được gửi tới hộp thư ${email}.`
                      : `Email OTP đã được lưu trong hệ thống (chế độ SMTP cục bộ).`}
                  </div>
                  {devOtpHint && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span>
                        Mã OTP thử nghiệm: <strong className="font-mono text-black text-xs tracking-widest">{devOtpHint}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpCode(devOtpHint)}
                        className="underline text-black font-medium cursor-pointer"
                      >
                        Điền nhanh
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-neutral-700">
                {mode === "forgot" ? "Mật khẩu mới *" : "Mật khẩu *"}
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => handleModeChange("forgot")}
                  className="text-[11px] text-neutral-500 hover:text-black underline cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              )}
            </div>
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

          {mode !== "login" && (
            <div>
              <label className="text-xs font-medium text-neutral-700">
                {mode === "forgot" ? "Xác nhận mật khẩu mới *" : "Xác nhận mật khẩu *"}
              </label>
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
            {loading
              ? "Đang xử lý..."
              : mode === "login"
              ? "Đăng nhập"
              : mode === "register"
              ? "Xác thực OTP & Tạo tài khoản"
              : "Xác thực OTP & Đặt lại mật khẩu"}
          </button>
        </form>

        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
              <div className="flex-1 h-px bg-neutral-200" />
              <span>Hoặc tiếp tục với Google</span>
              <div className="flex-1 h-px bg-neutral-200" />
            </div>

            {effectiveGoogleClientId ? (
              <div className="flex flex-col items-center gap-2">
                <div ref={googleBtnRef} className="w-full flex justify-center min-h-[42px]" />
              </div>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => setGoogleDemoOpen(true)}
                className="w-full py-2.5 px-4 border border-neutral-300 bg-white hover:border-black text-black text-xs font-medium flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                </svg>
                <span>Tiếp tục với Google</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Demo Accounts & Security Status */}
      <div className="space-y-5">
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

        <div className="bg-white border border-neutral-200 p-5 text-xs text-neutral-600 space-y-2">
          <div className="font-semibold text-black flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" /> Trạng thái bảo mật &amp; tích hợp
          </div>
          <div className="flex justify-between">
            <span>Gửi Email SMTP:</span>
            <strong className="text-black">
              {authConfig?.mailEnabled ? "Đang gửi SMTP thật" : "Lưu hộp thư hệ thống (Local)"}
            </strong>
          </div>
          <div className="flex justify-between">
            <span>Google OAuth 2.0:</span>
            <strong className="text-black">
              {effectiveGoogleClientId ? "Đã cấu hình Google Client ID" : "Chế độ mô phỏng (chưa gắn Client ID)"}
            </strong>
          </div>
          <div className="flex justify-between">
            <span>Xác thực OTP:</span>
            <strong className="text-black">Đăng ký · Quên MK · Đặt hàng · Chuyển khoản</strong>
          </div>
        </div>
      </div>

      {/* Google OAuth Demo Modal when GOOGLE_CLIENT_ID not yet configured */}
      {googleDemoOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={submitDemoGoogle} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Đăng nhập Google (Chế độ cục bộ)</h3>
              <button type="button" onClick={() => setGoogleDemoOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Server chưa gắn <code className="bg-[#FAFAFA] border border-neutral-200 px-1">app.google.client-id</code> nên đang dùng luồng Google mô phỏng. Khi bạn điền Google Client ID vào <code className="bg-[#FAFAFA] border border-neutral-200 px-1">application-mysql-local.yml</code>, nút Google chính thức sẽ tự bật và xác thực ID Token trực tiếp với Google.
            </p>
            <div>
              <label className="font-medium text-neutral-700">Email Google *</label>
              <input
                type="email"
                required
                placeholder="yourname@gmail.com"
                value={googleDemoEmail}
                onChange={(e) => setGoogleDemoEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black"
              />
            </div>
            <div>
              <label className="font-medium text-neutral-700">Tên hiển thị *</label>
              <input
                required
                placeholder="Nguyễn Văn A"
                value={googleDemoName}
                onChange={(e) => setGoogleDemoName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-neutral-300 bg-white focus:border-black"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setGoogleDemoOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button disabled={loading} className="px-4 py-2 bg-black text-white font-medium cursor-pointer">
                {loading ? "Đang đăng nhập..." : "Tiếp tục với tài khoản này"}
              </button>
            </div>
          </form>
        </div>
      )}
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
