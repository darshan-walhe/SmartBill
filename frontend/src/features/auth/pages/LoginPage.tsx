import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { authApi, type LoginRequest } from "../../../api/auth";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { useToast } from "../../../components/ui/Toast";
import { GoogleLoginButton } from "../components/GoogleLoginButton";

type Tab = "password" | "otp";

const MOBILE_PATTERN = /^[6-9]\d{9}$/;
const RESEND_COOLDOWN_SECONDS = 30;

export function LoginPage() {
  const { isAuthenticated, session, login } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const [tab, setTab] = useState<Tab>("password");
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState<"mobile" | "code">("mobile");
  const [otpMobile, setOtpMobile] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const passwordForm = useForm<LoginRequest>();
  const otpMobileForm = useForm<{ mobile: string }>();
  const otpCodeForm = useForm<{ otp: string }>();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  function onAuthSuccess(auth: Awaited<ReturnType<typeof authApi.login>>) {
    login(auth);
    show(`Welcome back, ${auth.name.split(" ")[0]}`, "success");
    const target = auth.mustChangePassword
      ? "/change-password"
      : auth.role === "SUPER_ADMIN"
        ? "/admin"
        : !auth.companyId
          ? "/onboarding"
          : "/";
    navigate(target, { replace: true });
  }

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: onAuthSuccess,
    onError: (err: Error) => setServerError(err.message),
  });

  const googleMutation = useMutation({
    mutationFn: authApi.googleLogin,
    onSuccess: onAuthSuccess,
    onError: (err: Error) => setServerError(err.message),
  });

  const sendOtpMutation = useMutation({
    mutationFn: authApi.sendOtp,
    onSuccess: (_, variables) => {
      setOtpMobile(variables.mobile);
      setOtpStep("code");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      show("OTP sent to your mobile", "success");
    },
    onError: (err: Error) => setServerError(err.message),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: authApi.verifyOtp,
    onSuccess: onAuthSuccess,
    onError: (err: Error) => setServerError(err.message),
  });

  if (isAuthenticated && session && !session.mustChangePassword) {
    const dest =
      session.role === "SUPER_ADMIN"
        ? "/admin"
        : !session.companyId
          ? "/onboarding"
          : "/";
    return <Navigate to={dest} replace />;
  }

  function switchTab(next: Tab) {
    setServerError(null);
    setTab(next);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-[920px] flex flex-col items-center">
        {/* Wordmark */}
        <Link
          to="/welcome"
          className="mb-7 flex flex-col items-center gap-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-3 py-1"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <Icon name="receipt_long" size={20} />
            </div>
            <span className="text-headline-lg font-bold text-primary tracking-tight">SmartBill</span>
          </div>
          <p className="text-body-md text-on-surface-variant">GST-Compliant Cloud Accounting</p>
        </Link>

        {/* Card */}
        <main className="bg-surface-container-lowest rounded-2xl w-full flex overflow-hidden min-h-[520px] border border-outline-variant shadow-sm">
          {/* Left panel — desktop only */}
          <div className="hidden md:flex w-5/12 bg-primary-container p-8 flex-col justify-between relative overflow-hidden">
            <div className="z-10">
              <span className="inline-block px-2.5 py-1 rounded-full bg-white/15 text-on-primary-container text-[11px] font-bold uppercase tracking-wider mb-4">
                Secure Portal
              </span>
              <h1 className="text-headline-md text-on-primary-container mb-2 font-bold">
                Welcome back to your workspace
              </h1>
              <p className="text-body-md text-on-primary-container opacity-90 leading-relaxed">
                Access GST invoicing, real-time stock ledgers, GSTR-1 &amp; 3B reports, and
                automated double-entry accounting in one place.
              </p>
            </div>
            <div className="z-10 mt-auto space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Icon name="verified_user" size={18} className="text-on-primary-container opacity-85" />
                <span className="text-label-md text-on-primary-container">
                  Role-Based Tenant Isolation
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Icon name="encrypted" size={18} className="text-on-primary-container opacity-85" />
                <span className="text-label-md text-on-primary-container">
                  JWT + Rotating Refresh Tokens
                </span>
              </div>
            </div>
            <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-primary opacity-20 rounded-full blur-3xl" />
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-on-primary-container opacity-10 rounded-full blur-2xl" />
          </div>

          {/* Right panel — form */}
          <div className="w-full md:w-7/12 p-6 sm:p-8 flex flex-col">
            <div role="tablist" aria-label="Sign in method" className="flex border-b border-outline-variant mb-6">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "password"}
                onClick={() => switchTab("password")}
                className={`flex-1 py-3.5 text-center text-label-md transition-colors hover:bg-surface-container-low ${
                  tab === "password"
                    ? "border-b-2 border-primary text-primary font-bold"
                    : "border-b-2 border-transparent text-on-surface-variant"
                }`}
              >
                Email &amp; Password
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "otp"}
                onClick={() => switchTab("otp")}
                className={`flex-1 py-3.5 text-center text-label-md transition-colors hover:bg-surface-container-low ${
                  tab === "otp"
                    ? "border-b-2 border-primary text-primary font-bold"
                    : "border-b-2 border-transparent text-on-surface-variant"
                }`}
              >
                Mobile OTP
              </button>
            </div>

            {serverError && (
              <p
                role="alert"
                className="mb-4 rounded-lg bg-error-container px-3.5 py-2.5 text-body-md text-on-error-container"
              >
                {serverError}
              </p>
            )}

            {tab === "password" ? (
              <form
                className="flex-1 flex flex-col"
                noValidate
                onSubmit={passwordForm.handleSubmit((data) => {
                  setServerError(null);
                  loginMutation.mutate({ ...data, email: data.email.trim() });
                })}
              >
                <div className="space-y-4 mb-6">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="login-email" className="text-label-md font-bold text-on-surface-variant">
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="next"
                      placeholder="name@company.com"
                      aria-invalid={Boolean(passwordForm.formState.errors.email)}
                      aria-describedby={passwordForm.formState.errors.email ? "login-email-err" : undefined}
                      className="w-full px-4 py-2.5 rounded-lg border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-body-md text-on-surface"
                      {...passwordForm.register("email", { required: "Email is required" })}
                    />
                    {passwordForm.formState.errors.email && (
                      <span id="login-email-err" className="text-label-md text-error">
                        {passwordForm.formState.errors.email.message}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor="login-password" className="text-label-md font-bold text-on-surface-variant">
                        Password
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-label-md font-bold text-primary hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        placeholder="••••••••"
                        aria-invalid={Boolean(passwordForm.formState.errors.password)}
                        aria-describedby={passwordForm.formState.errors.password ? "login-password-err" : undefined}
                        className="w-full pl-4 pr-11 py-2.5 rounded-lg border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-body-md text-on-surface"
                        {...passwordForm.register("password", { required: "Password is required" })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-1"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        <Icon name={showPassword ? "visibility_off" : "visibility"} size={20} />
                      </button>
                    </div>
                    {passwordForm.formState.errors.password && (
                      <span id="login-password-err" className="text-label-md text-error">
                        {passwordForm.formState.errors.password.message}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="w-full bg-primary text-on-primary py-3 px-8 rounded-lg font-bold text-body-lg active:scale-[0.98] transition-all shadow-sm hover:shadow-md disabled:opacity-60"
                >
                  {loginMutation.isPending ? "Signing in…" : "Sign In"}
                </button>

                <div className="flex items-center gap-4 my-5">
                  <div className="flex-1 h-px bg-outline-variant" />
                  <span className="text-label-md text-on-surface-variant">or</span>
                  <div className="flex-1 h-px bg-outline-variant" />
                </div>

                <GoogleLoginButton
                  onCredential={(idToken) => {
                    setServerError(null);
                    googleMutation.mutate({ idToken });
                  }}
                />
              </form>
            ) : (
              <div className="flex-1 flex flex-col">
                {otpStep === "mobile" ? (
                  <form
                    noValidate
                    onSubmit={otpMobileForm.handleSubmit((data) => {
                      setServerError(null);
                      sendOtpMutation.mutate({ mobile: data.mobile.trim() });
                    })}
                  >
                    <div className="mb-6 flex flex-col gap-1">
                      <label htmlFor="otp-mobile" className="text-label-md font-bold text-on-surface-variant">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-body-md font-medium">
                          +91
                        </span>
                        <input
                          id="otp-mobile"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={10}
                          enterKeyHint="send"
                          placeholder="9999999999"
                          aria-invalid={Boolean(otpMobileForm.formState.errors.mobile)}
                          aria-describedby={otpMobileForm.formState.errors.mobile ? "otp-mobile-err" : "otp-mobile-help"}
                          className="w-full pl-[52px] pr-4 py-2.5 rounded-lg border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-body-md text-on-surface tabular-nums"
                          {...otpMobileForm.register("mobile", {
                            required: "Mobile number is required",
                            pattern: {
                              value: MOBILE_PATTERN,
                              message: "Enter a valid 10-digit Indian mobile number",
                            },
                          })}
                        />
                      </div>
                      {otpMobileForm.formState.errors.mobile ? (
                        <span id="otp-mobile-err" className="text-label-md text-error">
                          {otpMobileForm.formState.errors.mobile.message}
                        </span>
                      ) : (
                        <span id="otp-mobile-help" className="text-label-md text-on-surface-variant">
                          We'll send a 6-digit verification code to this number.
                        </span>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={sendOtpMutation.isPending}
                      className="w-full bg-primary text-on-primary py-3 px-8 rounded-lg font-bold text-body-lg active:scale-[0.98] transition-all shadow-sm mb-4 disabled:opacity-60"
                    >
                      {sendOtpMutation.isPending ? "Sending OTP…" : "Send OTP"}
                    </button>
                  </form>
                ) : (
                  <form
                    noValidate
                    onSubmit={otpCodeForm.handleSubmit((data) => {
                      setServerError(null);
                      verifyOtpMutation.mutate({ mobile: otpMobile, otp: data.otp.trim() });
                    })}
                  >
                    <div className="mb-6 flex flex-col gap-1">
                      <label htmlFor="otp-code" className="text-label-md font-bold text-on-surface-variant">
                        6-digit code sent to +91 {otpMobile}
                      </label>
                      <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        enterKeyHint="done"
                        placeholder="123456"
                        aria-invalid={Boolean(otpCodeForm.formState.errors.otp)}
                        aria-describedby={otpCodeForm.formState.errors.otp ? "otp-code-err" : undefined}
                        className="w-full px-4 py-2.5 rounded-lg border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-body-md text-on-surface font-mono tracking-widest"
                        {...otpCodeForm.register("otp", {
                          required: "OTP is required",
                          pattern: { value: /^\d{6}$/, message: "Enter the 6-digit code" },
                        })}
                      />
                      {otpCodeForm.formState.errors.otp && (
                        <span id="otp-code-err" className="text-label-md text-error">
                          {otpCodeForm.formState.errors.otp.message}
                        </span>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={verifyOtpMutation.isPending}
                      className="w-full bg-primary text-on-primary py-3 px-8 rounded-lg font-bold text-body-lg active:scale-[0.98] transition-all shadow-sm mb-3 disabled:opacity-60"
                    >
                      {verifyOtpMutation.isPending ? "Verifying…" : "Verify & Sign In"}
                    </button>
                    <div className="flex items-center justify-between text-label-md">
                      <button
                        type="button"
                        onClick={() => {
                          setServerError(null);
                          setOtpStep("mobile");
                        }}
                        className="text-on-surface-variant hover:text-primary hover:underline"
                      >
                        Change number
                      </button>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || sendOtpMutation.isPending}
                        onClick={() => {
                          setServerError(null);
                          sendOtpMutation.mutate({ mobile: otpMobile });
                        }}
                        className="font-bold text-primary hover:underline disabled:opacity-50 disabled:no-underline"
                      >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="mt-auto pt-6 border-t border-outline-variant flex justify-between items-center">
              <p className="text-body-md text-on-surface-variant">New to SmartBill?</p>
              <Link
                to="/register"
                className="text-label-md font-bold text-primary border border-primary px-5 py-2 rounded-lg hover:bg-surface-container-low transition-all"
              >
                Create Account
              </Link>
            </div>
          </div>
        </main>

        <footer className="mt-6 flex flex-wrap items-center justify-center gap-6 text-label-md text-on-surface-variant">
          <Link to="/welcome" className="hover:text-primary">
            Product Overview
          </Link>
          <span>·</span>
          <span>Support: 1800-TAX-HELP</span>
        </footer>
      </div>
    </div>
  );
}
