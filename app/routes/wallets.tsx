import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Plus, Minus, MoreHorizontal, TrendingUp, TrendingDown, DollarSign, Pencil, Loader2, Trash2 } from "lucide-react";
import { APIFETCH } from "../lib/api/axios";

export function meta() {
  return [{ title: "Wallets — MamaTracker" }];
}

interface WalletItem {
  id: number;
  name: string;
  type: "bank" | "cash" | "savings" | "mobile" | "credit";
  balance: number;
  currency: string;
  limit?: number;
}

const TYPE_LABELS: Record<WalletItem["type"], string> = {
  bank: "Bank Account",
  cash: "Cash",
  savings: "Savings",
  mobile: "E-Wallet",
  credit: "Credit",
};

const TYPE_COLORS: Record<WalletItem["type"], string> = {
  bank: "from-blue-600 to-indigo-600",
  cash: "from-emerald-500 to-teal-600",
  savings: "from-violet-600 to-purple-700",
  mobile: "from-orange-500 to-amber-600",
  credit: "from-red-600 to-rose-700",
};

type ModalMode = "add-wallet" | "add-funds" | "reduce-funds" | "rename" | "credit-limit" | null;

const INITIAL_FORM_DATA = {
  name: "",
  type: "cash" as WalletItem["type"],
  balance: "",
  currency: "PHP",
  creditLimit: "",
  amount: "",
  note: "",
  renameValue: "",
  creditLimitValue: "",
};

export default function Wallets() {
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [isFetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [mode, setMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<WalletItem | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState<number | null>(null);

  // ── Fetch wallets on mount ──────────────────────────────────────────────────
  useEffect(() => {
    APIFETCH.get<WalletItem[]>("/wallets")
      .then(res => setWallets(res.data))
      .catch(() => setFetchError("Failed to load wallets."))
      .finally(() => setFetching(false));
  }, []);

  const totalBalance = wallets.reduce((s, w) => s + w.balance, 0);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setFormData(p => ({ ...p, [name]: value }));
  }

  function openTx(wallet: WalletItem, m: "add-funds" | "reduce-funds") {
    setSelected(wallet);
    setFormData(p => ({ ...p, amount: "", note: "" }));
    setError("");
    setMode(m);
    setMenuOpen(null);
  }

  function openRename(wallet: WalletItem) {
    setSelected(wallet);
    setFormData(p => ({ ...p, renameValue: wallet.name }));
    setError("");
    setMode("rename");
    setMenuOpen(null);
  }

  function openCreditLimit(wallet: WalletItem) {
    setSelected(wallet);
    setFormData(p => ({ ...p, creditLimitValue: wallet.limit != null ? String(wallet.limit) : "" }));
    setError("");
    setMode("credit-limit");
    setMenuOpen(null);
  }

  function handleClose() {
    setMode(null);
    setSelected(null);
    setFormData(INITIAL_FORM_DATA);
    setError("");
  }

  // ── Create wallet ────────────────────────────────────────────────────────────
  async function handleAddWallet(e: { preventDefault: () => void }) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.post<WalletItem>("/wallets", {
        name: formData.name,
        type: formData.type,
        balance: parseFloat(formData.balance) || 0,
        currency: formData.currency,
        limit: formData.creditLimit,
      });
      setWallets(p => [...p, res.data]);
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to create wallet.");
    } finally {
      setLoading(false);
    }
  }

  // ── Adjust balance ───────────────────────────────────────────────────────────
  async function handleTransaction(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (!selected) return;
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) return;
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.patch<WalletItem>(`/wallets/${selected.id}/balance`, {
        direction: mode === "add-funds" ? "add" : "reduce",
        amount,
        note: formData.note || undefined,
      });
      setWallets(p => p.map(w => w.id === selected.id ? res.data : w));
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to update balance.");
    } finally {
      setLoading(false);
    }
  }

  // ── Rename wallet ────────────────────────────────────────────────────────────
  async function handleRename(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (!selected || !formData.renameValue.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.patch<WalletItem>(`/wallets/${selected.id}`, { name: formData.renameValue.trim() });
      setWallets(p => p.map(w => w.id === selected.id ? res.data : w));
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to rename wallet.");
    } finally {
      setLoading(false);
    }
  }

  // ── Set credit limit ─────────────────────────────────────────────────────────
  async function handleCreditLimit(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (!selected) return;
    const limit = parseFloat(formData.creditLimitValue);
    if (isNaN(limit) || limit < 0) return;
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.patch<WalletItem>(`/wallets/${selected.id}`, { creditLimit: limit });
      setWallets(p => p.map(w => w.id === selected.id ? res.data : w));
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to update credit limit.");
    } finally {
      setLoading(false);
    }
  }

  // ── Delete wallet ────────────────────────────────────────────────────────────
  async function handleDelete(wallet: WalletItem) {
    setMenuOpen(null);
    if (!confirm(`Delete "${wallet.name}"? This cannot be undone.`)) return;
    try {
      await APIFETCH.delete(`/wallets/${wallet.id}`);
      setWallets(p => p.filter(w => w.id !== wallet.id));
    } catch {
      alert("Failed to delete wallet.");
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Add Wallet Modal */}
      <Modal open={mode === "add-wallet"} onClose={handleClose} title="Add Wallet" description="Create a new wallet to track your money.">
        <form onSubmit={handleAddWallet} className="space-y-4">
          <Input label="Wallet name" name="name" placeholder="e.g. GCash, BDO Savings" value={formData.name} onChange={handleChange} required />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-ink)]">Type <span className="text-red-500">*</span></label>
            <select name="type" value={formData.type} onChange={handleChange} className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors">
              {(Object.keys(TYPE_LABELS) as WalletItem["type"][]).map(t => (
                <option key={t} value={t}>{TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Starting balance" name="balance" type="number" min="0" step="0.01" placeholder="0.00" value={formData.balance} onChange={handleChange} />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-ink)]">Currency</label>
              <select name="currency" value={formData.currency} onChange={handleChange} className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors">
                {["PHP", "USD", "EUR", "GBP", "JPY"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          {formData.type === "credit" && (
            <Input label="Credit limit" name="creditLimit" type="number" min="0" step="0.01" placeholder="0.00" value={formData.creditLimit} onChange={handleChange} />
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="flex-1" isLoading={isLoading}>{!isLoading && "Create Wallet"}</Button>
          </div>
        </form>
      </Modal>

      {/* Add / Reduce Funds Modal */}
      <Modal
        open={mode === "add-funds" || mode === "reduce-funds"}
        onClose={handleClose}
        title={mode === "add-funds" ? "Add Funds" : "Reduce Funds"}
        description={selected ? `${mode === "add-funds" ? "Deposit into" : "Withdraw from"} ${selected.name} · Balance: ${selected.currency} ${selected.balance.toLocaleString()}` : undefined}
      >
        <form onSubmit={handleTransaction} className="space-y-4">
          <Input label="Amount" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" value={formData.amount} onChange={handleChange} required />
          <Input label="Note (optional)" name="note" placeholder={mode === "add-funds" ? "e.g. Salary deposit" : "e.g. ATM withdrawal"} value={formData.note} onChange={handleChange} />
          {formData.amount && selected && (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm">
              <span className="text-[var(--color-muted)]">New balance: </span>
              <span className="font-bold text-[var(--color-ink)]">
                {selected.currency} {Math.max(0, selected.balance + (mode === "add-funds" ? 1 : -1) * (parseFloat(formData.amount) || 0)).toLocaleString()}
              </span>
            </div>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className={`flex-1 ${mode === "reduce-funds" ? "bg-red-600 hover:bg-red-700 border-transparent" : ""}`} isLoading={isLoading}>
              {!isLoading && (mode === "add-funds" ? "Add Funds" : "Reduce Funds")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Credit Limit Modal */}
      <Modal open={mode === "credit-limit"} onClose={handleClose} title="Set Credit Limit" description={selected ? `Update the credit limit for ${selected.name}.` : undefined}>
        <form onSubmit={handleCreditLimit} className="space-y-4">
          <Input label="Credit limit" name="creditLimitValue" type="number" min="0" step="0.01" placeholder="0.00" value={formData.creditLimitValue} onChange={handleChange} required />
          {formData.creditLimitValue && selected && (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--color-muted)]">Credit limit</span>
                <span className="font-medium text-[var(--color-ink)]">{selected.currency} {parseFloat(formData.creditLimitValue).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-muted)]">Available credit</span>
                <span className="font-medium text-emerald-600">{selected.currency} {Math.max(0, parseFloat(formData.creditLimitValue) - Math.abs(selected.balance)).toLocaleString()}</span>
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="flex-1" isLoading={isLoading}>{!isLoading && "Save Limit"}</Button>
          </div>
        </form>
      </Modal>

      {/* Rename Modal */}
      <Modal open={mode === "rename"} onClose={handleClose} title="Rename Wallet">
        <form onSubmit={handleRename} className="space-y-4">
          <Input label="New name" name="renameValue" placeholder="Wallet name" value={formData.renameValue} onChange={handleChange} required />
          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="flex-1" isLoading={isLoading}>{!isLoading && "Save"}</Button>
          </div>
        </form>
      </Modal>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Wallets</h2>
          <p className="text-[var(--color-muted)]">Manage your accounts and balances.</p>
        </div>
        <Button className="gap-2 self-start sm:self-auto" onClick={() => setMode("add-wallet")}>
          <Plus className="w-4 h-4" /> Add Wallet
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Total Balance</CardTitle>
            <DollarSign className="w-4 h-4 text-[var(--color-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{totalBalance.toLocaleString()}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">across {wallets.length} wallet{wallets.length !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Largest Wallet</CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{wallets.length ? wallets.reduce((a, b) => a.balance > b.balance ? a : b).name : "—"}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">{wallets.length ? `₱${Math.max(...wallets.map(w => w.balance)).toLocaleString()}` : "No wallets yet"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--color-muted)]">Smallest Wallet</CardTitle>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{wallets.length ? wallets.reduce((a, b) => a.balance < b.balance ? a : b).name : "—"}</div>
            <p className="text-xs text-[var(--color-muted)] mt-1">{wallets.length ? `₱${Math.min(...wallets.map(w => w.balance)).toLocaleString()}` : "No wallets yet"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Loading / Error / Empty states */}
      {isFetching ? (
        <div className="flex items-center justify-center py-24 text-[var(--color-muted)]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading wallets...
        </div>
      ) : fetchError ? (
        <div className="text-center py-16 text-red-500 text-sm">{fetchError}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => (
            <div key={wallet.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              {/* Header */}
              <div className={`bg-gradient-to-br ${TYPE_COLORS[wallet.type]} px-5 py-4 text-white relative`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-white/60 uppercase tracking-widest">{TYPE_LABELS[wallet.type]}</p>
                    <p className="text-base font-bold mt-0.5 leading-tight">{wallet.name}</p>
                  </div>
                  <div className="relative">
                    <button onClick={() => setMenuOpen(menuOpen === wallet.id ? null : wallet.id)} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {menuOpen === wallet.id && (
                      <div className="absolute right-0 top-8 z-10 w-44 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden">
                        <button onClick={() => openTx(wallet, "add-funds")} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors">
                          <Plus className="w-3.5 h-3.5 text-emerald-500" /> Add Funds
                        </button>
                        <button onClick={() => openTx(wallet, "reduce-funds")} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors">
                          <Minus className="w-3.5 h-3.5 text-red-500" /> Reduce Funds
                        </button>
                        <button onClick={() => openRename(wallet)} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors">
                          <Pencil className="w-3.5 h-3.5 text-[var(--color-muted)]" /> Rename
                        </button>
                        {wallet.type === "credit" && (
                          <button onClick={() => openCreditLimit(wallet)} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors">
                            <DollarSign className="w-3.5 h-3.5 text-[var(--color-muted)]" /> Set Credit Limit
                          </button>
                        )}
                        <div className="border-t border-[var(--color-border)]" />
                        <button onClick={() => handleDelete(wallet)} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                {/* Balance in header */}
                <div className="mt-4">
                  <p className="text-[11px] text-white/60 uppercase tracking-widest mb-0.5">Balance</p>
                  <p className="text-2xl font-bold leading-none">
                    {wallet.currency} {wallet.balance.toLocaleString()}
                  </p>
                  {wallet.type === "credit" && wallet.limit != null && wallet.limit !== 0 && (
                    <p className="text-xs text-white/60 mt-1">of {wallet.currency} {wallet.limit.toLocaleString()} limit</p>
                  )}
                </div>
                <div className="absolute bottom-0 right-0 w-24 h-16 bg-white/10 rounded-tl-full pointer-events-none" />
              </div>

              {/* Credit details */}
              {wallet.type === "credit" && (
                <div className="px-5 py-4 space-y-3 border-b border-[var(--color-border)]">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--color-muted)]">Credit Limit</span>
                    <span className="font-semibold text-[var(--color-ink)]">
                      {wallet.limit != null && wallet.limit !== 0 ? `${wallet.currency} ${wallet.limit.toLocaleString()}` : "Not set"}
                    </span>
                  </div>
                  {wallet.limit != null && wallet.limit !== 0 && (
                    <>
                      <div className="w-full h-1.5 rounded-full bg-[var(--color-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-red-500 transition-all"
                          style={{ width: `${Math.min(100, (wallet.balance / wallet.limit) * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--color-muted)]">Available</span>
                        <span className="font-semibold text-emerald-600">{wallet.currency} {Math.max(0, wallet.limit - wallet.balance).toLocaleString()}</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Quick actions */}
              <div className="px-4 py-3 flex gap-2">
                <button onClick={() => openTx(wallet, "add-funds")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/30 transition-colors">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
                <button onClick={() => openTx(wallet, "reduce-funds")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-400 dark:bg-red-900/20 dark:hover:bg-red-900/30 transition-colors">
                  <Minus className="w-3.5 h-3.5" /> Reduce
                </button>
                <button onClick={() => handleDelete(wallet)} className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--color-muted)] bg-[var(--color-subtle)] hover:bg-[var(--color-border)] transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {/* Add wallet placeholder */}
          <button onClick={() => setMode("add-wallet")} className="rounded-2xl border-2 border-dashed border-[var(--color-border)] hover:border-blue-400 transition-colors min-h-[200px] flex flex-col items-center justify-center gap-2 text-[var(--color-muted)] hover:text-blue-500 group">
            <div className="w-10 h-10 rounded-full border-2 border-dashed border-current flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium">New Wallet</span>
          </button>
        </div>
      )}

      {/* Click outside to close menu */}
      {menuOpen !== null && <div className="fixed inset-0 z-0" onClick={() => setMenuOpen(null)} />}
    </div>
  );
}
