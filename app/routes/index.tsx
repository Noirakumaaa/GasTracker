import { Link } from "react-router";
import { ArrowRight, PieChart, Landmark, Wallet, ShieldCheck, Zap, Star } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useAuthStore } from "~/lib/store/authStore";
import { useEffect } from "react";
import { useNavigate } from "react-router";
export function meta() {
  return [
    { title: "GasTracker | Master Your Finances" },
    { name: "description", content: "The ultimate platform for tracking your wallets, expenses, and loans — all in one place." },
  ];
}

const features = [
  {
    icon: Wallet,
    color: "blue",
    title: "Multi-Wallet Tracking",
    description: "Manage cash, bank accounts, and mobile money side by side with full transaction history.",
  },
  {
    icon: Landmark,
    color: "indigo",
    title: "Loan Management",
    description: "Never forget who owes you. Track incoming and outgoing loans so your ledger always balances.",
    featured: true,
  },
  {
    icon: PieChart,
    color: "emerald",
    title: "Advanced Analytics",
    description: "Visualize cash flow with dynamic charts and understand your spending patterns at a glance.",
  },
];

const colorMap: Record<string, string> = {
  blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
  indigo: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400",
  emerald: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
};

const stats = [
  { value: "10k+", label: "Active users" },
  { value: "$2M+", label: "Tracked monthly" },
  { value: "99.9%", label: "Uptime" },
  { value: "4.9★", label: "User rating" },
];

const testimonials = [
  {
    name: "Sarah M.",
    role: "Freelancer",
    quote: "MamaTracker finally made me confident about where my money goes every month.",
  },
  {
    name: "James L.",
    role: "Small Business Owner",
    quote: "The loan tracker alone saved me from so many awkward conversations with friends.",
  },
  {
    name: "Ana P.",
    role: "Teacher",
    quote: "Beautifully simple. I set it up in 10 minutes and haven't looked back.",
  },
];

export default function Index() {
  const IsAuth = useAuthStore((state) => state.isAuthenticated)
  const CheckAuth = useAuthStore((state) => state.checkAuth)
  const IsChecking = useAuthStore((state) => state.isChecking)
  const navigate = useNavigate()

  useEffect(() => {
    CheckAuth()
  }, [])

  useEffect(() => {
    if (!IsChecking && IsAuth) {
      navigate("/dashboard")
    }
  }, [IsAuth, IsChecking])

  if (IsChecking || IsAuth) return null

  return (
    <div className="min-h-screen bg-[var(--color-bg)] flex flex-col font-sans">

      {/* ── Navigation ── */}
      <header className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-2 rounded-xl shadow-md">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-[var(--color-ink)]">Gastracker</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors">
            Sign In
          </Link>
          <Link to="/register">
            <Button className="rounded-full px-5 shadow-md shadow-blue-500/20">Get Started</Button>
          </Link>
        </nav>
      </header>

      <main className="flex-1">

        {/* ── Hero ── */}
        <section className="relative px-6 py-28 md:py-40 flex flex-col items-center text-center overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-500/15 rounded-full blur-[120px] -z-10 pointer-events-none" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-indigo-500/15 rounded-full blur-[120px] -z-10 pointer-events-none" />

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-subtle)] border border-[var(--color-border)] mb-8 text-sm font-medium text-blue-600 dark:text-blue-400">
            <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            Now in Early Access — Free to try
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-[var(--color-ink)] max-w-4xl leading-[1.1]">
            Take Control of Your{" "}
            <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">
              Financial Future
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-[var(--color-muted)] max-w-2xl leading-relaxed">
            MamaTracker lets you effortlessly monitor cash flow, manage multiple wallets, and keep tabs on personal loans — all in one beautifully designed platform.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center gap-3">
            <Link to="/register">
              <Button size="lg" className="rounded-full px-8 gap-2 text-base font-semibold shadow-xl shadow-blue-500/25 hover:scale-105 transition-transform">
                Start for free <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="ghost" className="rounded-full px-8 text-base">
                Sign in
              </Button>
            </Link>
          </div>

          <p className="mt-4 text-xs text-[var(--color-muted)]">No credit card required · Takes 2 minutes</p>
        </section>

        {/* ── Stats ── */}
        <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 px-6">
          <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="text-3xl font-extrabold text-[var(--color-ink)]">{s.value}</div>
                <div className="text-sm text-[var(--color-muted)] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Features ── */}
        <section className="px-6 py-24">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--color-ink)]">Everything you need</h2>
              <p className="mt-3 text-[var(--color-muted)] max-w-xl mx-auto">
                Purpose-built tools for people who want clarity over their money without the complexity.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {features.map((f) => (
                <div
                  key={f.title}
                  className={`p-8 rounded-2xl border transition-all hover:shadow-md ${f.featured
                    ? "bg-gradient-to-br from-indigo-600 to-blue-600 border-transparent text-white shadow-xl shadow-indigo-500/20 md:-translate-y-4"
                    : "bg-[var(--color-surface)] border-[var(--color-border)]"
                    }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${f.featured ? "bg-white/20" : colorMap[f.color]}`}>
                    <f.icon className="w-6 h-6" />
                  </div>
                  <h3 className={`text-xl font-bold mb-3 ${f.featured ? "text-white" : "text-[var(--color-ink)]"}`}>{f.title}</h3>
                  <p className={f.featured ? "text-indigo-100 leading-relaxed" : "text-[var(--color-muted)] leading-relaxed"}>{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Trust bar ── */}
        <section className="px-6 py-12 bg-[var(--color-surface)] border-y border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-8 text-sm text-[var(--color-muted)]">
            <div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-500" /> Bank-grade encryption</div>
            <div className="flex items-center gap-2"><Zap className="w-5 h-5 text-yellow-500" /> Real-time sync</div>
            <div className="flex items-center gap-2"><Star className="w-5 h-5 text-blue-500" /> 4.9 star rated</div>
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="px-6 py-24">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--color-ink)]">Loved by users</h2>
              <p className="mt-3 text-[var(--color-muted)]">Real people, real results.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <div key={t.name} className="p-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col gap-4">
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-[var(--color-ink)] leading-relaxed flex-1">"{t.quote}"</p>
                  <div>
                    <p className="font-semibold text-sm text-[var(--color-ink)]">{t.name}</p>
                    <p className="text-xs text-[var(--color-muted)]">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="px-6 py-24 bg-gradient-to-br from-blue-600 to-indigo-600">
          <div className="max-w-2xl mx-auto text-center text-white">
            <h2 className="text-3xl md:text-5xl font-extrabold">Ready to take control?</h2>
            <p className="mt-4 text-indigo-100 text-lg">Join thousands of people who use MamaTracker every day.</p>
            <Link to="/register" className="inline-block mt-8">
              <Button size="lg" variant="secondary" className="rounded-full px-10 font-semibold text-blue-700 hover:scale-105 transition-transform">
                Create free account
              </Button>
            </Link>
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="py-8 text-center text-[var(--color-muted)] text-sm border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        © {new Date().getFullYear()} MamaTracker. All rights reserved.
      </footer>
    </div>
  );
}
