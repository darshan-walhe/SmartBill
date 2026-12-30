import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../../../api/auth";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";
import { AuthLayout } from "../components/AuthLayout";

interface FormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const inputClass =
  "w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all";

export function ChangePasswordPage() {
  const { session, login, logout } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>();

  const newPasswordValue = watch("newPassword") ?? "";

  const mutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: (auth) => {
      login(auth);
      show("Password updated successfully", "success");
      const target =
        auth.role === "SUPER_ADMIN"
          ? "/admin"
          : !auth.companyId
            ? "/onboarding"
            : "/";
      navigate(target, { replace: true });
    },
    onError: (err: Error) => setServerError(err.message),
  });

  function onSubmit(values: FormValues) {
    setServerError(null);
    if (values.newPassword !== values.confirmPassword) {
      setServerError("New passwords do not match.");
      return;
    }
    mutation.mutate({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
  }

  return (
    <AuthLayout
      title="Change your password"
      subtitle={
        session?.mustChangePassword
          ? "For your security, please replace your temporary password before continuing."
          : "Update your account password."
      }
      footer={
        <button
          type="button"
          onClick={logout}
          className="text-label-md font-bold text-on-surface-variant hover:text-error transition-colors"
        >
          Sign out and use another account
        </button>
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

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label
            htmlFor="cp-current"
            className="block text-label-md font-bold text-on-surface-variant mb-1"
          >
            Current / Temporary Password
          </label>
          <input
            id="cp-current"
            type={showPasswords ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="next"
            className={inputClass}
            placeholder="••••••••"
            aria-invalid={Boolean(errors.currentPassword)}
            aria-describedby={errors.currentPassword ? "cp-current-err" : undefined}
            {...register("currentPassword", { required: "Current password is required" })}
          />
          {errors.currentPassword && (
            <p id="cp-current-err" className="text-label-md text-error mt-1">
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="cp-new"
              className="block text-label-md font-bold text-on-surface-variant"
            >
              New Password
            </label>
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="inline-flex items-center gap-1 text-label-md text-on-surface-variant hover:text-primary"
            >
              <Icon name={showPasswords ? "visibility_off" : "visibility"} size={16} />
              <span>{showPasswords ? "Hide" : "Show"}</span>
            </button>
          </div>
          <input
            id="cp-new"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            enterKeyHint="next"
            className={inputClass}
            placeholder="At least 8 characters"
            aria-invalid={Boolean(errors.newPassword)}
            aria-describedby={errors.newPassword ? "cp-new-err" : "cp-new-help"}
            {...register("newPassword", {
              required: "New password is required",
              minLength: { value: 8, message: "Password must be at least 8 characters" },
            })}
          />
          {errors.newPassword ? (
            <p id="cp-new-err" className="text-label-md text-error mt-1">
              {errors.newPassword.message}
            </p>
          ) : (
            <p
              id="cp-new-help"
              className={`text-label-md mt-1 ${
                newPasswordValue.length >= 8
                  ? "text-secondary font-medium"
                  : "text-on-surface-variant"
              }`}
            >
              {newPasswordValue.length >= 8
                ? "Meets minimum 8-character requirement"
                : "At least 8 characters"}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="cp-confirm"
            className="block text-label-md font-bold text-on-surface-variant mb-1"
          >
            Confirm New Password
          </label>
          <input
            id="cp-confirm"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            enterKeyHint="done"
            className={inputClass}
            placeholder="Re-enter new password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "cp-confirm-err" : undefined}
            {...register("confirmPassword", { required: "Please confirm your new password" })}
          />
          {errors.confirmPassword && (
            <p id="cp-confirm-err" className="text-label-md text-error mt-1">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full py-2.5" isLoading={mutation.isPending}>
          Update Password &amp; Continue
        </Button>
      </form>
    </AuthLayout>
  );
}
