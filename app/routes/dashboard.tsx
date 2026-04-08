import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/Card";
import { Wallet, ArrowDownRight, ArrowUpRight, Landmark, TrendingUp, TrendingDown, Clock, Loader2 } from "lucide-react";
import { APIFETCH } from "../lib/api/axios";

export function meta() {
  return [
    { title: "Dashboard — MamaTracker" },
    { name: "description", content: "Overview of your finances" },
  ];
}

interface WalletItem {
  id: number;
  name: string;
  balance: number;
  currency: string;
}

interface Transaction {
  id: number;
  type: "income" | "expense";
  label: string;
  category: string;
  amount: number;
  date: string;
  wallet: { name: string };
}

interface Loan {
  id: number;
  type: "lent" | "borrowed";
  person: string;
  amount: number;
  status: "pending" | "partial" | "settled";
  deadline: string | null;
}

function isOverdue(deadline: string | null) {
  if (!deadline) return false;
  return new Date(deadline) < new Date();
}

function StatCard({
  title, value, sub, icon, valueClass = "",
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-[var(--color-muted)]">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${valueClass}`}>{value}</div>
        <p className="text-xs text-[var(--color-muted)] mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [wallets,      setWallets]      = useState<WalletItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loans,        setLoans]        = useState<Loan[]>([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    Promise.all([
      APIFETCH.get<WalletItem[]>("/wallets"),
      APIFETCH.get<Transaction[]>("/transactions"),
      APIFETCH.get<Loan[]>("/loans"),
    ])
      .then(([wRes, tRes, lRes]) => {
        setWallets(wRes.data);
        setTransactions(tRes.data);
        setLoans(lRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalBalance  = wallets.reduce((s, w) => s + w.balance, 0);

  // This month
  const now       = new Date();
  const monthStr  = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const thisMonth = transactions.filter(t => t.date.startsWith(monthStr));
  const income    = thisMonth.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense   = thisMonth.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  const activeLoans   = loans.filter(l => l.status !== "settled");
  const owedToMe      = activeLoans.filter(l => l.type === "lent").reduce((s, l) => s + l.amount, 0);
  const iOwe          = activeLoans.filter(l => l.type === "borrowed").reduce((s, l) => s + l.amount, 0);
  const overdueLoans  = activeLoans.filter(l => isOverdue(l.deadline));

  // Recent 5 transactions
  const recent = transactions.slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--color-muted)]">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
        <p className="text-[var(--color-muted)]">Your financial summary at a glance.</p>
      </div>

      {/* Top stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={`₱${totalBalance.toLocaleString()}`}
          sub={`across ${wallets.length} wallet${wallets.length !== 1 ? "s" : ""}`}
          icon={<Wallet className="h-4 w-4 text-[var(--color-muted)]" />}
        />
        <StatCard
          title="Income This Month"
          value={`₱${income.toLocaleString()}`}
          sub={`${thisMonth.filter(t => t.type === "income").length} transactions`}
          icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
          valueClass="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          title="Expenses This Month"
          value={`₱${expense.toLocaleString()}`}
          sub={`${thisMonth.filter(t => t.type === "expense").length} transactions`}
          icon={<TrendingDown className="h-4 w-4 text-red-500" />}
          valueClass="text-red-600 dark:text-red-400"
        />
        <StatCard
          title="Active Loans"
          value={String(activeLoans.length)}
          sub={`₱${owedToMe.toLocaleString()} owed to you · ₱${iOwe.toLocaleString()} you owe`}
          icon={<Landmark className="h-4 w-4 text-blue-500" />}
        />
      </div>

      {/* Second row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Net flow */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Net Flow This Month</CardTitle>
          </CardHeader>
          <CardContent>
            {income === 0 && expense === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">No transactions this month.</p>
            ) : (
              <>
                <div className={`text-3xl font-bold ${income - expense >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                  {income - expense >= 0 ? "+" : ""}₱{Math.abs(income - expense).toLocaleString()}
                </div>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-muted)]">Income</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">+₱{income.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-muted)]">Expenses</span>
                    <span className="font-medium text-red-600 dark:text-red-400">-₱{expense.toLocaleString()}</span>
                  </div>
                  {income > 0 && (
                    <div className="flex justify-between pt-1 border-t border-[var(--color-border)]">
                      <span className="text-[var(--color-muted)]">Savings rate</span>
                      <span className="font-medium">{Math.round(((income - expense) / income) * 100)}%</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Wallets */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Wallets</CardTitle>
          </CardHeader>
          <CardContent>
            {wallets.length === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">No wallets yet.</p>
            ) : (
              <div className="space-y-2.5">
                {wallets.slice(0, 4).map(w => (
                  <div key={w.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                      <span className="truncate text-[var(--color-ink)]">{w.name}</span>
                    </div>
                    <span className="font-medium flex-shrink-0 ml-2">{w.currency} {w.balance.toLocaleString()}</span>
                  </div>
                ))}
                {wallets.length > 4 && (
                  <p className="text-xs text-[var(--color-muted)]">+{wallets.length - 4} more wallets</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Loan alerts */}
        <Card className={overdueLoans.length > 0 ? "border-orange-300 dark:border-orange-800" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Loan Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {overdueLoans.length === 0 && activeLoans.length === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">No active loans.</p>
            ) : overdueLoans.length === 0 ? (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">All loans are on track.</p>
            ) : (
              <div className="space-y-2.5">
                {overdueLoans.slice(0, 4).map(l => (
                  <div key={l.id} className="flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--color-ink)] truncate">{l.person}</p>
                      <p className="text-xs text-red-500">
                        {l.type === "lent" ? "Owes you" : "You owe"} · Overdue
                      </p>
                    </div>
                    <span className="font-semibold text-red-600 dark:text-red-400 flex-shrink-0 ml-2">
                      ₱{l.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
                {overdueLoans.length > 4 && (
                  <p className="text-xs text-[var(--color-muted)]">+{overdueLoans.length - 4} more overdue</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>
            {transactions.length === 0
              ? "No transactions yet."
              : `${thisMonth.length} transaction${thisMonth.length !== 1 ? "s" : ""} this month.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)] py-4 text-center">No transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {recent.map(t => (
                <div key={t.id} className="flex items-center gap-3 py-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--color-subtle)] flex-shrink-0">
                    {t.type === "income"
                      ? <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                      : <ArrowDownRight className="h-4 w-4 text-red-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.label}</p>
                    <p className="text-xs text-[var(--color-muted)]">
                      {t.wallet.name} · {new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <p className={`font-semibold text-sm flex-shrink-0 ${t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--color-ink)]"}`}>
                    {t.type === "income" ? "+" : "-"}₱{t.amount.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
