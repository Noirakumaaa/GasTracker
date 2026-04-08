import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Wallet, PieChart, Landmark, ArrowRight, Check, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuthStore } from "../lib/store/authStore";

export function meta() {
  return [
    { title: "Create Account — MamaTracker" },
    { name: "description", content: "Create your free MamaTracker account" },
  ];
}

const perks = [
  "Free forever — no credit card needed",
  "Unlimited wallets and transactions",
  "Loan tracking & personal ledger",
  "Analytics and spending insights",
];

export default function Register() {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Partial<typeof form>>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: "" }));
    };
  }

  function validate() {
    const next: Partial<typeof form> = {};
    if (!form.name.trim()) next.name = "Full name is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) next.email = "Enter a valid email address.";
    if (!form.password) next.password = "Password is required.";
    else if (form.password.length < 8) next.password = "Password must be at least 8 characters.";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setIsLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setServerError(typeof msg === "string" ? msg : Array.isArray(msg) ? msg[0] : "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">

      {/* ── Left panel — branding ── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-700 via-blue-600 to-blue-500 flex-col justify-between p-12 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-900/30 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-2 relative z-10">
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-xl tracking-tight">Gastracker</span>
        </div>

        {/* Pitch */}
        <div className="space-y-8 relative z-10">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight">
              Start tracking<br />in under 2 minutes.
            </h2>
            <p className="mt-3 text-blue-100 leading-relaxed">
              No spreadsheets. No confusion. Just a clear view of your money, every day.
            </p>
          </div>

          <ul className="space-y-3">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3 text-sm text-blue-50">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3" />
                </div>
                {perk}
              </li>
            ))}
          </ul>

          {/* Mini feature icons */}
          <div className="flex gap-4 pt-2">
            {[Wallet, Landmark, PieChart].map((Icon, i) => (
              <div key={i} className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <Icon className="w-5 h-5 text-white" />
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-blue-300 relative z-10">© {new Date().getFullYear()} MamaTracker</p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-[var(--color-bg)] overflow-y-auto">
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
            <h1 className="text-2xl font-bold text-[var(--color-ink)]">Create your account</h1>
            <p className="text-sm text-[var(--color-muted)] mt-1">Free forever. No credit card required.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Full name"
              type="text"
              placeholder="Jane Doe"
              value={form.name}
              onChange={set("name")}
              error={errors.name}
              required
              autoComplete="name"
            />
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={set("email")}
              error={errors.email}
              required
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={set("password")}
              error={errors.password}
              required
              autoComplete="new-password"
            />
            <Input
              label="Confirm password"
              type="password"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              error={errors.confirmPassword}
              required
              autoComplete="new-password"
            />

            {serverError && (
              <div className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2.5">
                {serverError}
              </div>
            )}

            <Button type="submit" className="w-full gap-2 mt-2" isLoading={isLoading}>
              {!isLoading && "Create Account"} {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--color-muted)]">
            By creating an account you agree to our{" "}
            <span className="text-blue-600 hover:underline cursor-pointer">Terms of Service</span>{" "}
            and{" "}
            <span className="text-blue-600 hover:underline cursor-pointer">Privacy Policy</span>.
          </p>

          <div className="mt-6 pt-6 border-t border-[var(--color-border)] text-center text-sm text-[var(--color-muted)]">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-600 hover:underline font-semibold">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
