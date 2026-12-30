import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../../components/Icon";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: "md" | "lg";
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  maxWidth = "md",
}: AuthLayoutProps) {
  const widthClass = maxWidth === "lg" ? "max-w-[920px]" : "max-w-md";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6">
      <div className={`w-full ${widthClass} flex flex-col items-center`}>
        <Link
          to="/welcome"
          className="mb-6 flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-2 py-1"
        >
          <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm group-hover:shadow transition-shadow">
            <Icon name="receipt_long" size={20} />
          </div>
          <span className="text-headline-lg font-bold text-primary tracking-tight">SmartBill</span>
        </Link>

        <main className="w-full bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant p-6 sm:p-8">
          <header className="mb-6">
            <h1 className="text-headline-md font-bold text-on-surface">{title}</h1>
            {subtitle && (
              <p className="text-body-md text-on-surface-variant mt-1">{subtitle}</p>
            )}
          </header>
          {children}
        </main>

        {footer && <footer className="mt-6 text-center">{footer}</footer>}
      </div>
    </div>
  );
}
