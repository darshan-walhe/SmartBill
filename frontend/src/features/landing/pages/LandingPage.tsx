import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../../components/Icon";
import { useAuth } from "../../../context/AuthContext";

const FEATURES = [
  {
    icon: "receipt_long",
    title: "GST-Compliant Invoicing",
    description:
      "Create, confirm, and cancel invoices with automatic CGST, SGST, and IGST calculation, per-company numbering, payment tracking, and instant PDF export.",
  },
  {
    icon: "shopping_cart",
    title: "Purchases & Returns",
    description:
      "Manage supplier bills, record partial or full payments, and process validated purchase returns that automatically adjust stock and balances.",
  },
  {
    icon: "inventory_2",
    title: "Real-Time Stock Ledger",
    description:
      "Track every stock movement per product with SKU and barcode lookup, manual stock adjustments, and proactive low-stock alerts.",
  },
  {
    icon: "account_balance",
    title: "GSTR-1, GSTR-3B & HSN",
    description:
      "Generate period-filtered GSTR-1 and GSTR-3B summaries, HSN breakdowns, tax slab reports, and track financial-year filing status.",
  },
  {
    icon: "menu_book",
    title: "Double-Entry Accounting",
    description:
      "Every invoice, payment, and purchase posts automatically to your books — with Cash Book, Trial Balance, and Profit & Loss ready anytime.",
  },
  {
    icon: "admin_panel_settings",
    title: "Roles & Full Audit Trail",
    description:
      "Invite teammates as Admin, Manager, Accountant, or Staff with strict tenant isolation and searchable audit logs on every action.",
  },
];

const PLANS = [
  {
    name: "Free",
    price: "₹0",
    period: "/month",
    description: "Everything a solo business needs to start billing.",
    features: [
      "GST invoicing & PDF export",
      "Customers, suppliers & products",
      "Stock ledger & low-stock alerts",
      "Email & mobile OTP sign-in",
    ],
    highlighted: false,
  },
  {
    name: "Basic",
    price: "₹499",
    period: "/month",
    description: "For growing shops managing purchases and expenses.",
    features: [
      "Everything in Free",
      "Purchase orders & returns",
      "Expense tracking & cash book",
      "Up to 5 team members",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: "₹1,299",
    period: "/month",
    description: "Complete GST filing & double-entry accounting.",
    features: [
      "Everything in Basic",
      "GSTR-1, GSTR-3B & HSN reports",
      "Trial Balance & Profit & Loss",
      "Full audit logs & priority support",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "Dedicated onboarding & multi-team scale.",
    features: [
      "Everything in Pro",
      "Unlimited team seats",
      "Dedicated support SLA",
      "Custom integrations",
    ],
    highlighted: false,
  },
];

const FAQS = [
  {
    q: "Is SmartBill compliant with Indian GST rules?",
    a: "Yes. SmartBill calculates intra-state (CGST + SGST) and inter-state (IGST) taxes automatically, tracks HSN codes, and generates GSTR-1, GSTR-3B, and HSN summary reports.",
  },
  {
    q: "How does automatic double-entry accounting work?",
    a: "Whenever you confirm an invoice, record a customer/supplier payment, or post a purchase, SmartBill automatically creates balanced debit and credit journal entries in your ledger.",
  },
  {
    q: "Can I invite my accountant and staff with limited permissions?",
    a: "Yes. You can invite teammates as Admin, Manager, Accountant, or Staff. Access to GST reports, journal entries, expenses, and team settings is automatically gated by role.",
  },
  {
    q: "Can I sign in with Google or mobile OTP?",
    a: "Yes. SmartBill supports email/password, Google OAuth2 sign-in, and mobile OTP login, with guided company workspace setup right after signup.",
  },
];

export function LandingPage() {
  const { isAuthenticated, session } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const dashboardPath = session?.role === "SUPER_ADMIN" ? "/admin" : "/";

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      {/* Sticky Header & Navigation */}
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur border-b border-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/welcome" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <Icon name="receipt_long" size={20} />
            </div>
            <span className="text-headline-md font-bold text-primary tracking-tight">
              SmartBill
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-body-md font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              Features
            </a>
            <a
              href="#accounting"
              className="text-body-md font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              GST &amp; Accounting
            </a>
            <a
              href="#pricing"
              className="text-body-md font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="text-body-md font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-body-md font-bold hover:shadow-md transition-all"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-body-md font-bold hover:shadow-md transition-all active:scale-95"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-low"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-landing-nav"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <Icon name={mobileMenuOpen ? "close" : "menu"} />
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav
            id="mobile-landing-nav"
            aria-label="Mobile"
            className="md:hidden border-t border-outline-variant/50 bg-surface px-4 py-4 space-y-3"
          >
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-body-md font-medium text-on-surface"
            >
              Features
            </a>
            <a
              href="#accounting"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-body-md font-medium text-on-surface"
            >
              GST &amp; Accounting
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-body-md font-medium text-on-surface"
            >
              Pricing
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-body-md font-medium text-on-surface"
            >
              FAQ
            </a>
            <div className="pt-3 border-t border-outline-variant/40 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="w-full py-2.5 text-center rounded-lg bg-primary text-on-primary text-body-md font-bold"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="w-full py-2.5 text-center rounded-lg border border-outline text-primary text-body-md font-bold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="w-full py-2.5 text-center rounded-lg bg-primary text-on-primary text-body-md font-bold"
                  >
                    Start Free
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-surface-container-low/80 to-background pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-label-md font-bold">
                <Icon name="verified" size={16} />
                <span>Built for Indian SMEs &amp; CA Teams</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold text-on-surface tracking-tight leading-[1.12]">
                GST Billing, Inventory &amp; Accounting in{" "}
                <span className="text-primary">One Unified Workspace</span>
              </h1>

              <p className="text-body-lg text-on-surface-variant max-w-xl leading-relaxed">
                Issue GST-compliant invoices, manage purchases and stock ledgers, and generate
                GSTR-1 &amp; GSTR-3B reports — with automatic double-entry bookkeeping under the
                hood.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={isAuthenticated ? dashboardPath : "/register"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-on-primary text-body-lg font-bold shadow-md hover:shadow-lg transition-all active:scale-95"
                >
                  <span>{isAuthenticated ? "Open Workspace" : "Create Free Account"}</span>
                  <Icon name="arrow_forward" size={20} />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-body-lg font-bold hover:bg-surface-container-low transition-colors"
                  >
                    Sign In
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-label-md text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check_circle" size={16} className="text-secondary" />
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check_circle" size={16} className="text-secondary" />
                  Google &amp; Mobile OTP login
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check_circle" size={16} className="text-secondary" />
                  Multi-tenant isolation
                </span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-6">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-outline-variant/60 pb-4">
                  <div>
                    <p className="text-label-md text-on-surface-variant uppercase tracking-wider font-bold">
                      Live Workspace Snapshot
                    </p>
                    <p className="text-headline-md font-bold text-on-surface">
                      FY 2026–27 Overview
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-label-md font-bold">
                    Books Balanced
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-surface-container-low p-4 border border-outline-variant/40">
                    <p className="text-label-md text-on-surface-variant">Monthly Sales</p>
                    <p className="text-2xl font-extrabold text-on-surface mt-1">₹8,42,500</p>
                    <p className="text-label-md text-secondary font-bold mt-1">
                      +18.4% vs last month
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-container-low p-4 border border-outline-variant/40">
                    <p className="text-label-md text-on-surface-variant">Net GST Payable</p>
                    <p className="text-2xl font-extrabold text-on-surface mt-1">₹64,120</p>
                    <p className="text-label-md text-primary font-bold mt-1">
                      GSTR-3B Ready
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-outline-variant/60 divide-y divide-outline-variant/50">
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <Icon name="receipt_long" size={18} />
                      </div>
                      <div>
                        <p className="text-body-md font-bold text-on-surface">INV-2026-0142</p>
                        <p className="text-label-md text-on-surface-variant">
                          Auto-posted to Sales &amp; Output GST
                        </p>
                      </div>
                    </div>
                    <span className="text-body-md font-bold text-secondary">₹47,200</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                        <Icon name="inventory_2" size={18} />
                      </div>
                      <div>
                        <p className="text-body-md font-bold text-on-surface">
                          Low Stock Alert · SKU-104
                        </p>
                        <p className="text-label-md text-on-surface-variant">
                          4 units left (Reorder threshold: 10)
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-bold uppercase">
                      Alert
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Strip */}
        <section className="border-y border-outline-variant/50 bg-surface-container-lowest py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-headline-md font-extrabold text-primary">GSTR-1 &amp; 3B</p>
              <p className="text-label-md text-on-surface-variant mt-0.5">
                Instant GST &amp; HSN reports
              </p>
            </div>
            <div>
              <p className="text-headline-md font-extrabold text-primary">Double-Entry</p>
              <p className="text-label-md text-on-surface-variant mt-0.5">
                Automatic journal postings
              </p>
            </div>
            <div>
              <p className="text-headline-md font-extrabold text-primary">5 Roles</p>
              <p className="text-label-md text-on-surface-variant mt-0.5">
                Granular team access control
              </p>
            </div>
            <div>
              <p className="text-headline-md font-extrabold text-primary">Multi-Tenant</p>
              <p className="text-label-md text-on-surface-variant mt-0.5">
                Isolated company ledgers
              </p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-label-md font-bold uppercase tracking-wider text-primary mb-2">
              Everything You Need
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Built for daily billing and month-end closing
            </h2>
            <p className="text-body-lg text-on-surface-variant mt-3">
              Stop stitching together spreadsheets and separate GST tools. SmartBill connects
              sales, purchases, inventory, and accounting in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                  <Icon name={f.icon} size={22} />
                </div>
                <h3 className="text-headline-md font-bold text-on-surface mb-2">{f.title}</h3>
                <p className="text-body-md text-on-surface-variant leading-relaxed">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Accounting Workflow Section */}
        <section
          id="accounting"
          className="py-20 bg-surface-container-low/70 border-y border-outline-variant/50"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-label-md font-bold uppercase tracking-wider text-secondary mb-2">
                Automated Bookkeeping
              </p>
              <h2 className="text-3xl font-extrabold text-on-surface tracking-tight">
                How every transaction stays audit-ready
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Issue Invoice or Purchase",
                  body: "Select customer or supplier, add products, and SmartBill applies GST slabs and round-offs automatically.",
                },
                {
                  step: "02",
                  title: "Stock & Balances Update",
                  body: "Confirming an invoice or purchase updates product stock ledgers and customer/supplier outstanding balances.",
                },
                {
                  step: "03",
                  title: "Ledger & GST Reports Sync",
                  body: "Balanced journal entries post to Cash Book, Trial Balance, P&L, GSTR-1, and GSTR-3B immediately.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 space-y-3"
                >
                  <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-label-md font-extrabold">
                    Step {item.step}
                  </span>
                  <h3 className="text-headline-md font-bold text-on-surface">{item.title}</h3>
                  <p className="text-body-md text-on-surface-variant leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-label-md font-bold uppercase tracking-wider text-primary mb-2">
              Simple Plans
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Start free, upgrade as your business grows
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
                  plan.highlighted
                    ? "bg-primary text-on-primary border-primary shadow-xl"
                    : "bg-surface-container-lowest text-on-surface border-outline-variant shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-headline-md font-bold">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold uppercase">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-3xl font-extrabold">{plan.price}</span>
                    {plan.period && (
                      <span
                        className={`text-label-md ${
                          plan.highlighted ? "text-on-primary/80" : "text-on-surface-variant"
                        }`}
                      >
                        {plan.period}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-body-md mb-6 ${
                      plan.highlighted ? "text-on-primary/85" : "text-on-surface-variant"
                    }`}
                  >
                    {plan.description}
                  </p>
                  <ul className="space-y-2.5 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-body-md">
                        <Icon
                          name="check"
                          size={18}
                          className={plan.highlighted ? "text-secondary-container" : "text-secondary"}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/register"
                  className={`w-full py-2.5 rounded-lg text-center text-body-md font-bold transition-all ${
                    plan.highlighted
                      ? "bg-white text-primary hover:bg-surface-container-low"
                      : "bg-primary text-on-primary hover:shadow-md"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-on-surface text-center mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-body-lg text-on-surface hover:bg-surface-container-low/50 transition-colors"
                  >
                    <span>{item.q}</span>
                    <Icon name={isOpen ? "expand_less" : "expand_more"} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-body-md text-on-surface-variant leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto rounded-2xl bg-primary text-on-primary p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Ready to simplify your GST billing and books?
              </h2>
              <p className="text-body-lg text-on-primary/85">
                Create your company workspace in under a minute.
              </p>
            </div>
            <Link
              to={isAuthenticated ? dashboardPath : "/register"}
              className="px-6 py-3.5 rounded-xl bg-white text-primary font-bold text-body-lg hover:bg-surface-container-low transition-colors shrink-0"
            >
              {isAuthenticated ? "Open Dashboard" : "Start Free Now"}
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-variant/60 bg-surface-container-lowest py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-label-md text-on-surface-variant">
          <div className="flex items-center gap-2 font-bold text-on-surface">
            <Icon name="receipt_long" size={18} className="text-primary" />
            <span>SmartBill</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-primary">
              Features
            </a>
            <a href="#pricing" className="hover:text-primary">
              Pricing
            </a>
            <Link to="/login" className="hover:text-primary">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-primary">
              Register
            </Link>
          </div>
          <p>© {new Date().getFullYear()} BCS Smart Billing. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
