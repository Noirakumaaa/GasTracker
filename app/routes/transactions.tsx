import { useEffect, useState } from "react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Plus, Filter, ArrowUpRight, ArrowDownRight, Search, TrendingUp, TrendingDown, Activity, Wallet, Loader2, Trash2 } from "lucide-react";
import { APIFETCH } from "../lib/api/axios";

export function meta() {
  return [{ title: "Transactions — MamaTracker" }];
}

type TxType = "income" | "expense";

interface WalletOption {
  id: number;
  name: string;
  currency: string;
}

interface Transaction {
  id: number;
  type: TxType;
  label: string;
  category: string;
  amount: number;
  date: string;
  note?: string;
  walletId: number;
  wallet: WalletOption;
}

const CATEGORIES = ["Food", "Bills", "Transport", "Freelance", "Employment", "Health", "Subscriptions", "Investment", "Shopping", "Travel", "Other"];

const CATEGORY_COLORS: Record<string, string> = {
  Food: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  Bills: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  Transport: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Freelance: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  Employment: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Health: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  Subscriptions: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Investment: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
  Shopping: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  Travel: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  Other: "bg-[var(--color-subtle)] text-[var(--color-muted)]",
};

function buildEmptyForm(wallets: WalletOption[]) {
  return {
    type: "expense" as TxType,
    label: "",
    category: CATEGORIES[0],
    walletId: wallets[0]?.id ?? 0,
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  };
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [isFetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [search, setSearch] = useState("");
  const [modalOpen, setModal] = useState(false);
  const [form, setForm] = useState(() => buildEmptyForm([]));
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ── Fetch on mount ────────────────────────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      APIFETCH.get<Transaction[]>("/transactions"),
      APIFETCH.get<WalletOption[]>("/wallets"),
    ])
      .then(([txRes, wRes]) => {
        setTransactions(txRes.data);
        setWallets(wRes.data);
        setForm(buildEmptyForm(wRes.data));
      })
      .catch(() => setFetchError("Failed to load transactions."))
      .finally(() => setFetching(false));
  }, []);

  // ── Derived stats ─────────────────────────────────────────────────────────────
  const totalIncome = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const netFlow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netFlow / totalIncome) * 100) : 0;

  const byCategory: Record<string, number> = {};
  transactions.filter(t => t.type === "expense").forEach(t => {
    byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amount;
  });
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  const filtered = transactions.filter(t =>
    t.label.toLowerCase().includes(search.toLowerCase()) ||
    t.category.toLowerCase().includes(search.toLowerCase()) ||
    t.wallet.name.toLowerCase().includes(search.toLowerCase())
  );

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.value }));
  }

  function handleClose() {
    setModal(false);
    setForm(buildEmptyForm(wallets));
    setError("");
  }

  // ── Create ────────────────────────────────────────────────────────────────────
  async function handleSubmit(e: { preventDefault: () => void }) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.post<Transaction>("/transactions", {
        type: form.type,
        label: form.label,
        category: form.category,
        amount: parseFloat(form.amount),
        date: form.date,
        walletId: Number(form.walletId),
        note: form.note || undefined,
      });
      setTransactions(prev => [res.data, ...prev]);
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to save transaction.");
    } finally {
      setLoading(false);
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────────
  async function handleDelete(tx: Transaction) {
    if (!confirm(`Delete "${tx.label}"?`)) return;
    try {
      await APIFETCH.delete(`/transactions/${tx.id}`);
      setTransactions(prev => prev.filter(t => t.id !== tx.id));
    } catch {
      alert("Failed to delete transaction.");
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* New Transaction Modal */}
      <Modal open={modalOpen} onClose={handleClose} title="New Transaction" description="Record an income or expense.">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type toggle */}
          <div className="flex gap-1 p-1 rounded-lg bg-[var(--color-subtle)]">
            {(["expense", "income"] as TxType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm(p => ({ ...p, type: t }))}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors capitalize ${form.type === t
                  ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                  }`}
              >
                {t === "income" ? "Income" : "Expense"}
              </button>
            ))}
          </div>

          <Input
            label="Description"
            placeholder="e.g. Grocery run"
            value={form.label}
            onChange={set("label")}
            required
          />

          <Input
            label="Amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={set("amount")}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-ink)]">Category <span className="text-red-500">*</span></label>
              <select
                value={form.category}
                onChange={set("category")}
                required
                className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-ink)]">Wallet <span className="text-red-500">*</span></label>
              <select
                value={form.walletId}
                onChange={set("walletId")}
                required
                className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
              >
                {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>

          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={set("date")}
            required
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-ink)]">Note (optional)</label>
            <textarea
              value={form.note}
              onChange={set("note")}
              placeholder="Any extra details..."
              rows={2}
              className="flex w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-placeholder)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 resize-none transition-colors"
            />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="flex-1" isLoading={isLoading}>
              {!isLoading && "Save"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
          <p className="text-[var(--color-muted)]">View and manage your income and expenses.</p>
        </div>
        <Button className="gap-2 self-start sm:self-auto" onClick={() => setModal(true)}>
          <Plus className="w-4 h-4" /> Add Transaction
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Total Income</CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">+₱{totalIncome.toLocaleString()}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">{transactions.filter(t => t.type === "income").length} transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Total Expenses</CardTitle>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">-₱{totalExpense.toLocaleString()}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">{transactions.filter(t => t.type === "expense").length} transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Net Flow</CardTitle>
            <Activity className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netFlow >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
              {netFlow >= 0 ? "+" : ""}₱{Math.abs(netFlow).toLocaleString()}
            </div>
            <p className="text-xs text-[var(--color-muted)] mt-1">Savings rate: {savingsRate}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Top Spending</CardTitle>
            <Wallet className="w-4 h-4 text-[var(--color-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{topCategory?.[0] ?? "—"}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">₱{(topCategory?.[1] ?? 0).toLocaleString()} spent</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--color-muted)]" />
          <Input
            placeholder="Search by name, category, or wallet..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="gap-2 shrink-0">
          <Filter className="w-4 h-4" /> Filter
        </Button>
      </div>

      {/* List */}
      {isFetching ? (
        <div className="flex items-center justify-center py-24 text-[var(--color-muted)]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading transactions...
        </div>
      ) : fetchError ? (
        <div className="text-center py-16 text-red-500 text-sm">{fetchError}</div>
      ) : (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--color-muted)]">No transactions found.</div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {filtered.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-4 py-3.5 hover:bg-[var(--color-subtle)]/50 transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--color-bg)] border border-[var(--color-border)] flex-shrink-0">
                      {t.type === "income"
                        ? <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                        : <ArrowDownRight className="h-4 w-4 text-red-500" />
                      }
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{t.label}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[t.category] ?? CATEGORY_COLORS.Other}`}>
                          {t.category}
                        </span>
                        <span className="text-xs text-[var(--color-muted)]">{t.wallet.name}</span>
                        <span className="text-xs text-[var(--color-muted)]">
                          {new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <p className={`font-semibold text-sm ${t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--color-ink)]"}`}>
                      {t.type === "income" ? "+" : "-"}₱{t.amount.toLocaleString()}
                    </p>
                    <button
                      onClick={() => handleDelete(t)}
                      className="opacity-100 group-hover:opacity-100 transition-opacity p-1 rounded text-[var(--color-muted)] hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!isFetching && !fetchError && (
        <p className="text-xs text-center text-[var(--color-muted)]">{filtered.length} of {transactions.length} transactions</p>
      )}
    </div>
  );
}
