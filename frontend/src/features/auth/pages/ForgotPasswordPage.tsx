import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../../../api/auth";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";
import { AuthLayout } from "../components/AuthLayout";

interface ResetFormValues {
  code: string;
  newPassword: string;
  confirmPassword: string;
}

const RESEND_COOLDOWN_SECONDS = 30;

const inputClass =
  "w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all";

export function ForgotPasswordPage() {
  const { isAuthenticated, session } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const emailForm = useForm<{ email: string }>();
  const resetForm = useForm<ResetFormValues>();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const forgotMutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: (_, vars) => {
      setEmail(vars.email);
      setStep("reset");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      show("If an account exists, a 6-digit reset code was sent.", "success");
    },
    onError: (err: Error) => setServerError(err.message),
  });

  const resetMutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => {
      show("Password reset successfully. Please sign in.", "success");
      navigate("/login", { replace: true });
    },
    onError: (err: Error) => setServerError(err.message),
  });

  if (isAuthenticated && session) {
    return <Navigate to={session.role === "SUPER_ADMIN" ? "/admin" : "/"} replace />;
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle={
        step === "email"
          ? "Enter your account email to receive a 6-digit reset code."
          : `Enter the 6-digit code sent to ${email} and choose a new password.`
      }
      footer={
        <Link to="/login" className="text-label-md font-bold text-primary hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {serverError && (
        <p
          role="alert"
          className="mb-4 p-3.5 rounded-lg bg-error-container text-on-error-container text-body-md"
        >
          {serverError}
        </p>
      )}

      {step === "email" ? (
        <form
          noValidate
          onSubmit={emailForm.handleSubmit((data) => {
            setServerError(null);
            forgotMutation.mutate({ email: data.email.trim() });
          })}
          className="space-y-4"
        >
          <div>
            <label htmlFor="forgot-email" className="block text-label-md font-bold text-on-surface-variant mb-1">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="send"
              className={inputClass}
              placeholder="name@company.com"
              aria-invalid={Boolean(emailForm.formState.errors.email)}
              aria-describedby={emailForm.formState.errors.email ? "forgot-email-err" : undefined}
              {...emailForm.register("email", { required: "Email is required" })}
            />
            {emailForm.formState.errors.email && (
              <p id="forgot-email-err" className="text-label-md text-error mt-1">
                {emailForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full py-2.5" isLoading={forgotMutation.isPending}>
            Send Reset Code
          </Button>
        </form>
      ) : (
        <form
          noValidate
          onSubmit={resetForm.handleSubmit((data) => {
            setServerError(null);
            if (data.newPassword !== data.confirmPassword) {
              setServerError("Passwords do not match.");
              return;
            }
            resetMutation.mutate({
              email,
              code: data.code.trim(),
              newPassword: data.newPassword,
            });
          })}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reset-code" className="block text-label-md font-bold text-on-surface-variant mb-1">
              6-Digit Reset Code
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              enterKeyHint="next"
              className={`${inputClass} font-mono tracking-widest`}
              placeholder="123456"
              aria-invalid={Boolean(resetForm.formState.errors.code)}
              aria-describedby={resetForm.formState.errors.code ? "reset-code-err" : undefined}
              {...resetForm.register("code", {
                required: "Reset code is required",
                pattern: { value: /^\d{6}$/, message: "Enter the 6-digit code" },
              })}
            />
            {resetForm.formState.errors.code && (
              <p id="reset-code-err" className="text-label-md text-error mt-1">
                {resetForm.formState.errors.code.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reset-new-pw" className="block text-label-md font-bold text-on-surface-variant mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                id="reset-new-pw"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                enterKeyHint="next"
                className={`${inputClass} pr-11`}
                placeholder="At least 8 characters"
                aria-invalid={Boolean(resetForm.formState.errors.newPassword)}
                aria-describedby={resetForm.formState.errors.newPassword ? "reset-pw-err" : undefined}
                {...resetForm.register("newPassword", {
                  required: "New password is required",
                  minLength: { value: 8, message: "At least 8 characters" },
                })}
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
            {resetForm.formState.errors.newPassword && (
              <p id="reset-pw-err" className="text-label-md text-error mt-1">
                {resetForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm-pw" className="block text-label-md font-bold text-on-surface-variant mb-1">
              Confirm New Password
            </label>
            <input
              id="reset-confirm-pw"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="done"
              className={inputClass}
              placeholder="Re-enter new password"
              aria-invalid={Boolean(resetForm.formState.errors.confirmPassword)}
              aria-describedby={resetForm.formState.errors.confirmPassword ? "reset-confirm-err" : undefined}
              {...resetForm.register("confirmPassword", {
                required: "Please confirm your password",
              })}
            />
            {resetForm.formState.errors.confirmPassword && (
              <p id="reset-confirm-err" className="text-label-md text-error mt-1">
                {resetForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full py-2.5" isLoading={resetMutation.isPending}>
            Reset Password
          </Button>

          <div className="flex items-center justify-between text-label-md pt-1">
            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setStep("email");
              }}
              className="text-on-surface-variant hover:text-primary hover:underline"
            >
              Use different email
            </button>
            <button
              type="button"
              disabled={resendCooldown > 0 || forgotMutation.isPending}
              onClick={() => {
                setServerError(null);
                forgotMutation.mutate({ email });
              }}
              className="font-bold text-primary hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
