import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { companyApi, type CompanyOnboardRequest } from "../../../api/company";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";

const inputClass =
  "w-full px-3.5 py-2.5 bg-white border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

export function OnboardingPage() {
  const { session, login, logout } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CompanyOnboardRequest>({
    defaultValues: {
      country: "India",
      defaultCurrency: "INR",
      invoicePrefix: "INV-",
      email: session?.email ?? "",
      mobile: session?.mobile ?? "",
    },
  });

  const mutation = useMutation({
    mutationFn: companyApi.onboard,
    onSuccess: (auth) => {
      login(auth);
      show("Company workspace created!", "success");
      navigate("/", { replace: true });
    },
    onError: (err: Error) => setServerError(err.message),
  });

  if (session?.role === "SUPER_ADMIN") {
    return <Navigate to="/admin" replace />;
  }
  if (session?.companyId) {
    return <Navigate to="/" replace />;
  }

  function onSubmit(values: CompanyOnboardRequest) {
    setServerError(null);
    mutation.mutate({
      ...values,
      name: values.name.trim(),
      gstNumber: values.gstNumber?.trim() || undefined,
      panNumber: values.panNumber?.trim() || undefined,
      city: values.city?.trim() || undefined,
      state: values.state?.trim() || undefined,
      address: values.address?.trim() || undefined,
      pincode: values.pincode?.trim() || undefined,
      email: values.email?.trim() || undefined,
      mobile: values.mobile?.trim() || undefined,
      invoicePrefix: values.invoicePrefix?.trim() || "INV-",
    });
  }

  return (
    <div className="bg-background min-h-screen flex flex-col items-center justify-center p-4">
      <div className="mb-6 flex items-center gap-2">
        <Icon name="business_center" className="text-primary" size={32} />
        <h1 className="text-headline-lg text-on-surface tracking-tight">SmartBill</h1>
      </div>

      <div className="w-full max-w-xl bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-headline-md font-bold text-on-surface">
              Set up your company workspace
            </h2>
            <p className="text-body-md text-on-surface-variant mt-1">
              Welcome{session?.name ? `, ${session.name}` : ""}! Create your business profile to start issuing GST invoices and tracking inventory.
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-label-md font-bold text-on-surface-variant hover:text-error transition-colors shrink-0"
          >
            Sign out
          </button>
        </div>

        {serverError && (
          <div className="p-3.5 rounded-lg bg-error-container text-on-error-container text-body-md">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-label-md font-bold text-on-surface mb-1">
              Company / Business Name <span className="text-error">*</span>
            </label>
            <input
              className={inputClass}
              placeholder="e.g. Acme Trading Pvt. Ltd."
              {...register("name", { required: "Company name is required" })}
            />
            {errors.name && (
              <p className="text-label-md text-error mt-1">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                GSTIN (optional)
              </label>
              <input
                className={`${inputClass} uppercase font-mono`}
                placeholder="27AABCU9603R1ZM"
                maxLength={15}
                {...register("gstNumber")}
              />
            </div>
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                Invoice Prefix
              </label>
              <input
                className={`${inputClass} font-mono`}
                placeholder="INV-"
                {...register("invoicePrefix")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                City (optional)
              </label>
              <input className={inputClass} placeholder="Mumbai" {...register("city")} />
            </div>
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                State (optional)
              </label>
              <input className={inputClass} placeholder="Maharashtra" {...register("state")} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                Business Email
              </label>
              <input
                type="email"
                className={inputClass}
                placeholder="billing@company.com"
                {...register("email")}
              />
            </div>
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">
                Business Mobile
              </label>
              <input
                className={inputClass}
                placeholder="9876543210"
                {...register("mobile")}
              />
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" className="w-full py-3" isLoading={mutation.isPending}>
              Create Workspace & Continue
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
