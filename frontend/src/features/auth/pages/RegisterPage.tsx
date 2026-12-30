import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { authApi, type RegisterRequest } from "../../../api/auth";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { useToast } from "../../../components/ui/Toast";
import { GoogleLoginButton } from "../components/GoogleLoginButton";
import { AuthLayout } from "../components/AuthLayout";

export function RegisterPage() {
  const { isAuthenticated, session, login } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterRequest>();

  const mobileValue = watch("mobile") ?? "";
  const passwordValue = watch("password") ?? "";

  function onAuthSuccess(auth: Awaited<ReturnType<typeof authApi.register>>) {
    login(auth);
    show("Account created — welcome to SmartBill", "success");
    const target =
      auth.role === "SUPER_ADMIN"
        ? "/admin"
        : !auth.companyId
          ? "/onboarding"
          : "/";
    navigate(target, { replace: true });
  }

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: onAuthSuccess,
    onError: (err: Error) => setServerError(err.message),
  });

  const googleMutation = useMutation({
    mutationFn: authApi.googleLogin,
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

  return (
    <AuthLayout
      title="Create your SmartBill account"
      subtitle="Start issuing GST-compliant invoices and managing your books in minutes."
      footer={
        <p className="text-body-md text-on-surface-variant">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-bold hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form
        noValidate
        onSubmit={handleSubmit((data) => {
          setServerError(null);
          mutation.mutate({
            ...data,
            name: data.name.trim(),
            email: data.email.trim(),
            mobile: data.mobile.trim(),
            companyName: data.companyName?.trim() || undefined,
          });
        })}
        className="space-y-4"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="reg-name" className="text-label-md font-bold text-on-surface-variant">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            enterKeyHint="next"
            placeholder="Enter your legal name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "reg-name-err" : undefined}
            className="w-full h-11 px-4 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            {...register("name", { required: "Full name is required" })}
          />
          {errors.name && (
            <span id="reg-name-err" className="text-label-md text-error">
              {errors.name.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-email" className="text-label-md font-bold text-on-surface-variant">
            Email Address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            placeholder="name@company.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "reg-email-err" : undefined}
            className="w-full h-11 px-4 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            {...register("email", { required: "Email is required" })}
          />
          {errors.email && (
            <span id="reg-email-err" className="text-label-md text-error">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-mobile" className="text-label-md font-bold text-on-surface-variant">
            Mobile Number
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-numeric-table text-on-surface-variant font-medium">
              +91
            </span>
            <input
              id="reg-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              enterKeyHint="next"
              placeholder="9876543210"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? "reg-mobile-err" : "reg-mobile-help"}
              className={`w-full h-11 pl-[52px] pr-4 tabular-nums bg-surface border rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                mobileValue.length === 10 ? "border-secondary" : "border-outline-variant"
              }`}
              {...register("mobile", {
                required: "Mobile number is required",
                pattern: {
                  value: /^[6-9]\d{9}$/,
                  message: "Enter a valid 10-digit Indian mobile number",
                },
              })}
            />
          </div>
          {errors.mobile ? (
            <span id="reg-mobile-err" className="text-label-md text-error">
              {errors.mobile.message}
            </span>
          ) : (
            <span
              id="reg-mobile-help"
              className={`text-label-md ${
                mobileValue.length === 10 ? "text-secondary font-medium" : "text-on-surface-variant"
              }`}
            >
              {mobileValue.length === 10
                ? "10-digit mobile number ready"
                : "10-digit Indian mobile number"}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-password" className="text-label-md font-bold text-on-surface-variant">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="next"
              placeholder="••••••••"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "reg-password-err" : "reg-password-help"}
              className="w-full h-11 pl-4 pr-11 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              {...register("password", {
                required: "Password is required",
                minLength: { value: 8, message: "Password must be at least 8 characters" },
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
          {errors.password ? (
            <span id="reg-password-err" className="text-label-md text-error">
              {errors.password.message}
            </span>
          ) : (
            <span
              id="reg-password-help"
              className={`text-label-md ${
                passwordValue.length >= 8 ? "text-secondary font-medium" : "text-on-surface-variant"
              }`}
            >
              {passwordValue.length >= 8
                ? "Meets minimum 8-character requirement"
                : "At least 8 characters"}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-company" className="text-label-md font-bold text-on-surface-variant leading-tight">
            Company Name <span className="font-normal text-on-surface-variant">(optional)</span>
          </label>
          <input
            id="reg-company"
            type="text"
            autoComplete="organization"
            enterKeyHint="done"
            placeholder="e.g. Acme Trading Pvt. Ltd."
            className="w-full h-11 px-4 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            {...register("companyName")}
          />
        </div>

        {serverError && (
          <p
            role="alert"
            className="rounded-lg bg-error-container px-3.5 py-2.5 text-body-md text-on-error-container"
          >
            {serverError}
          </p>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full h-11 bg-primary text-on-primary font-bold text-body-lg rounded-lg shadow-sm hover:shadow-md active:scale-[0.98] transition-all disabled:opacity-60"
        >
          {mutation.isPending ? "Creating Account…" : "Create Account"}
        </button>

        <div className="flex items-center gap-4 my-3">
          <div className="h-px bg-outline-variant flex-1" />
          <span className="text-label-md text-on-surface-variant">or</span>
          <div className="h-px bg-outline-variant flex-1" />
        </div>

        <GoogleLoginButton
          onCredential={(idToken) => {
            setServerError(null);
            googleMutation.mutate({ idToken });
          }}
        />
      </form>
    </AuthLayout>
  );
}
