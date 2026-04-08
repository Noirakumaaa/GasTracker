import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Wallet, PieChart, Landmark, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuthStore } from "../lib/store/authStore";
import { useEffect } from "react";
import { Database } from "lucide-react";

export function meta() {
  return [
    { title: "Sign In — MamaTracker" },
    { name: "description", content: "Sign in to your MamaTracker account" },
  ];
}

export default function Login() {
  const IsAuth = useAuthStore((state) => state.isAuthenticated)
  const CheckAuth = useAuthStore((state) => state.checkAuth)
  const IsChecking = useAuthStore((state) => state.isChecking)
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [formData, setFormDat] = useState({
    email: "",
    password: ""
  })
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);


  useEffect(() => {
    CheckAuth()
  }, [])

  useEffect(() => {
    if (!IsChecking && IsAuth) {
      navigate("/dashboard")
    }
  }, [IsAuth, IsChecking])

  if (IsChecking || IsAuth) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormDat({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  async function handleSubmit(e?: React.MouseEvent<HTMLButtonElement>) {
    e?.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await login(formData.email, formData.password);
      navigate("/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(typeof msg === "string" ? msg : Array.isArray(msg) ? msg[0] : "Invalid email or password.");
    } finally {
      setIsLoading(false);
    }
  }

  if (IsChecking) {
    return (
      <div className="absolute inset-0 bg-gray-50 flex items-center justify-center z-50">
        <div className="text-center">
          <div className="animate-spin text-blue-600 mb-4">
            <Database className="w-12 h-12 mx-auto" />
          </div>
          <p className="text-gray-600 text-lg font-medium">Loading...</p>
        </div>
      </div>
    )
  }


  return (
    <div className="min-h-screen flex">

      {/* ── Left panel — branding ── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-700 flex-col justify-between p-12 text-white relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-900/30 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-2 relative z-10">
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-xl tracking-tight">Gastracker</span>
        </div>

        {/* Feature highlights */}
        <div className="space-y-8 relative z-10">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight">
              Your finances,<br />finally under control.
            </h2>
            <p className="mt-3 text-indigo-200 leading-relaxed">
              Track wallets, expenses, and loans from one beautifully designed dashboard.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: Wallet, text: "Multi-wallet tracking across accounts" },
              { icon: Landmark, text: "Loan management — who owes who" },
              { icon: PieChart, text: "Visual analytics for smarter spending" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-indigo-100">
                <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                {text}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-indigo-300 relative z-10">© {new Date().getFullYear()} MamaTracker</p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-[var(--color-bg)]">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-2 rounded-xl shadow-md">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-[var(--color-ink)]">MamaTracker</span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[var(--color-ink)]">Welcome back</h1>
            <p className="text-sm text-[var(--color-muted)] mt-1">Sign in to continue to your dashboard</p>
          </div>

          <div className="space-y-4">
            <Input
              label="Email address"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="off"
            />
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-[var(--color-ink)]">Password</label>
                <Link to="/forgot-password" className="text-xs text-blue-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete="off"
              />
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2.5">
                {error}
              </div>
            )}

            <Button
              type="button"
              className="w-full gap-2 mt-2"
              isLoading={isLoading}
              onClick={handleSubmit}
            >
              {!isLoading && "Sign In"} {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>

          <div className="mt-6 pt-6 border-t border-[var(--color-border)] text-center text-sm text-[var(--color-muted)]">
            Don't have an account?{" "}
            <Link to="/register" className="text-blue-600 hover:underline font-semibold">
              Create one free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
