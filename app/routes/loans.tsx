import { useEffect, useState, useMemo } from "react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import {
  Plus, ArrowDownToLine, ArrowUpFromLine, Wallet,
  Calendar, Clock, Loader2, Trash2, CheckCircle2,
  AlertCircle, TrendingDown, TrendingUp, Banknote,
  User, Users, X, ChevronRight, DollarSign,
} from "lucide-react";
import { APIFETCH } from "../lib/api/axios";

export function meta() {
  return [{ title: "Loans — MamaTracker" }];
}

type LoanType = "lent" | "borrowed";
type LoanStatus = "pending" | "partial" | "settled";
type PageView = "lent" | "borrowed" | "people";

interface WalletOption {
  id: number;
  name: string;
  currency: string;
  balance: number;
}

interface Loan {
  id: number;
  type: LoanType;
  person: string;
  amount: number;
  amountPaid: number;
  hasInterest: boolean;
  interestAmount: number;
  borrowedOn: string;
  deadline: string | null;
  status: LoanStatus;
  note?: string;
  walletId?: number;
  wallet: WalletOption;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function isOverdue(deadline: string | null, status: LoanStatus) {
  if (!deadline || status === "settled") return false;
  return new Date(deadline) < new Date();
}

function daysUntil(deadline: string | null) {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function buildEmptyForm(wallets: WalletOption[]) {
  return {
    type: "lent" as LoanType,
    person: "",
    amount: "",
    walletId: wallets[0]?.id ?? 0,
    borrowedOn: new Date().toISOString().slice(0, 10),
    deadline: "",
    note: "",
    hasInterest: false,
    interestAmount: "",
  };
}

// ─── Loan Card ────────────────────────────────────────────────────────────────

function LoanCard({
  loan,
  wallets,
  onDelete,
  onPayment,
  onInterest,
  compact = false,
}: {
  loan: Loan;
  wallets: WalletOption[];
  onDelete: (l: Loan) => void;
  onPayment: (l: Loan, paymentAmount: number, payFromWalletId?: number) => void;
  onInterest: (l: Loan, hasInterest: boolean, interestAmount: number) => void;
  compact?: boolean;
}) {
  const overdue = isOverdue(loan.deadline, loan.status);
  const days = daysUntil(loan.deadline);
  const isLent = loan.type === "lent";
  const amountPaid = loan.amountPaid ?? 0;
  const totalObligation = loan.amount + (loan.hasInterest ? (loan.interestAmount ?? 0) : 0);
  const remaining = Math.max(0, totalObligation - amountPaid);
  const isSettled = loan.status === "settled";

  const [settling, setSettling] = useState(false);
  const [payFull, setPayFull] = useState(true);
  const [paymentInput, setPaymentInput] = useState("");
  const [payFromWalletId, setPayFromWalletId] = useState<number>(wallets[0]?.id ?? 0);

  const [editingInterest, setEditingInterest] = useState(false);
  const [interestToggle, setInterestToggle] = useState(loan.hasInterest);
  const [interestInput, setInterestInput] = useState(loan.interestAmount > 0 ? String(loan.interestAmount) : "");

  function openSettle() {
    setPayFull(true);
    setPaymentInput("");
    setPayFromWalletId(wallets[0]?.id ?? 0);
    setSettling(true);
    setEditingInterest(false);
  }

  function openInterest() {
    setInterestToggle(loan.hasInterest);
    setInterestInput(loan.interestAmount > 0 ? String(loan.interestAmount) : "");
    setEditingInterest(true);
    setSettling(false);
  }

  function confirmInterest() {
    const amt = interestToggle ? parseFloat(interestInput) : 0;
    if (interestToggle && (isNaN(amt) || amt <= 0)) return;
    onInterest(loan, interestToggle, amt);
    setEditingInterest(false);
  }

  function confirmSettle() {
    const amount = payFull ? remaining : parseFloat(paymentInput);
    if (!amount || amount <= 0 || amount > remaining) return;
    const walletId = !isLent && payFromWalletId ? payFromWalletId : undefined;
    onPayment(loan, amount, walletId);
    setSettling(false);
    setPaymentInput("");
  }

  const partialAmount = parseFloat(paymentInput);
  const partialValid = !isNaN(partialAmount) && partialAmount > 0 && partialAmount <= remaining;
  const selectedWallet = wallets.find((w) => w.id === payFromWalletId);
  const payAmount = payFull ? remaining : (parseFloat(paymentInput) || 0);
  const insufficientFunds = !isLent && !!selectedWallet && payAmount > 0 && selectedWallet.balance < payAmount;
  const confirmDisabled = (!payFull && !partialValid) || insufficientFunds;

  // For the split progress bar — how much of the principal portion is paid
  const principalPaidPct = loan.amount > 0 ? Math.min(100, (amountPaid / totalObligation) * 100) : 0;
  const interestPct = loan.hasInterest && loan.interestAmount > 0
    ? (loan.interestAmount / totalObligation) * 100
    : 0;
  const interestPaidAmt = Math.max(0, amountPaid - loan.amount);

  return (
    <div
      className={`rounded-2xl border bg-[var(--color-surface)] overflow-hidden transition-all duration-200 group ${isSettled
        ? "border-[var(--color-border)] opacity-60"
        : overdue
          ? "border-red-300 dark:border-red-800/60"
          : "border-[var(--color-border)] hover:border-[var(--color-border-hover)] hover:shadow-md"
        }`}
    >
      {/* Colored top accent */}
      <div className={`h-1 w-full ${isSettled ? "bg-emerald-500" : isLent ? "bg-blue-500" : "bg-red-500"}`} />

      <div className={compact ? "p-4" : "p-5"}>
        {/* ── Header row ── */}
        <div className="flex items-start gap-3">
          {!compact && (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${isLent
              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
              : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
              }`}>
              {getInitials(loan.person)}
            </div>
          )}
          {compact && (
            <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isLent ? "bg-blue-100 dark:bg-blue-900/40" : "bg-red-100 dark:bg-red-900/40"}`}>
              {isLent
                ? <ArrowDownToLine className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                : <ArrowUpFromLine className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              }
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              {/* Left: name + badges */}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {compact && (
                    <span className={`text-xs font-semibold ${isLent ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                      {isLent ? "Lent" : "Borrowed"}
                    </span>
                  )}
                  {!compact && (
                    <p className="font-semibold text-[var(--color-ink)] truncate">{loan.person}</p>
                  )}
                  {isSettled ? (
                    <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> Settled
                    </span>
                  ) : loan.status === "partial" ? (
                    <span className="text-xs px-1.5 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                      Partial
                    </span>
                  ) : null}
                  {overdue && (
                    <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                      <AlertCircle className="w-3 h-3" /> Overdue
                    </span>
                  )}
                </div>
                {loan.note && (
                  <p className="mt-0.5 text-xs text-[var(--color-muted)] italic truncate">{loan.note}</p>
                )}
              </div>

              {/* Right: total amount */}
              <div className="text-right flex-shrink-0">
                <p className={`text-lg font-bold tracking-tight leading-none ${isLent ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                  {isLent ? "+" : "-"}₱{totalObligation.toLocaleString()}
                </p>
                {loan.hasInterest && loan.interestAmount > 0 && (
                  <p className="text-[11px] text-[var(--color-muted)] mt-0.5">
                    incl. ₱{loan.interestAmount.toLocaleString()} interest
                  </p>
                )}
              </div>
            </div>

            {/* Meta row */}
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
              {loan.wallet?.name && (
                <span className="flex items-center gap-1"><Wallet className="w-3 h-3" />{loan.wallet.name}</span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(loan.borrowedOn).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
              {loan.deadline && (
                <span className={`flex items-center gap-1 font-medium ${overdue ? "text-red-500" : days !== null && days <= 7 && !isSettled ? "text-orange-500" : ""}`}>
                  <Clock className="w-3 h-3" />
                  Due {new Date(loan.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  {days !== null && !isSettled && (
                    <span className="opacity-80">
                      ({overdue ? `${Math.abs(days)}d overdue` : days === 0 ? "today" : `${days}d`})
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── Interest breakdown strip ── */}
        {loan.hasInterest && loan.interestAmount > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[var(--color-subtle)] px-3 py-2.5">
            <div>
              <p className="text-[10px] text-[var(--color-muted)] uppercase tracking-wide">Principal</p>
              <p className="text-sm font-semibold text-[var(--color-ink)]">₱{loan.amount.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[10px] text-[var(--color-muted)] uppercase tracking-wide">Interest</p>
              <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">₱{loan.interestAmount.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[10px] text-[var(--color-muted)] uppercase tracking-wide">Total Due</p>
              <p className="text-sm font-semibold text-[var(--color-ink)]">₱{totalObligation.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* ── Progress ── */}
        {(amountPaid > 0 || !isSettled) && (
          <div className="mt-3 space-y-1.5">
            <div className="flex justify-between text-xs text-[var(--color-muted)]">
              <span>₱{amountPaid.toLocaleString()} paid</span>
              {!isSettled
                ? <span className="font-medium">₱{remaining.toLocaleString()} left</span>
                : <span className="font-medium text-emerald-600">Fully settled</span>
              }
            </div>
            {/* Split progress bar: principal (blue/red) + interest (amber) sections */}
            <div className="relative h-2 rounded-full bg-[var(--color-subtle)] overflow-hidden flex">
              {/* Principal segment boundary */}
              {loan.hasInterest && loan.interestAmount > 0 && (
                <div
                  className="absolute top-0 bottom-0 border-r-2 border-[var(--color-surface)] z-10"
                  style={{ left: `${100 - interestPct}%` }}
                />
              )}
              {/* Paid fill */}
              <div
                className={`h-full rounded-full transition-all duration-500 ${isSettled ? "bg-emerald-500" : isLent ? "bg-blue-500" : "bg-red-500"}`}
                style={{ width: `${principalPaidPct}%` }}
              />
              {/* Interest paid overlay */}
              {loan.hasInterest && interestPaidAmt > 0 && (
                <div
                  className="h-full bg-amber-400 dark:bg-amber-500 transition-all duration-500"
                  style={{ width: `${Math.min(interestPct, ((interestPaidAmt / totalObligation) * 100))}%` }}
                />
              )}
            </div>
            {/* Interest paid label */}
            {loan.hasInterest && loan.interestAmount > 0 && interestPaidAmt > 0 && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                ₱{interestPaidAmt.toLocaleString()} interest paid
              </p>
            )}
          </div>
        )}

        {/* ── Actions ── */}
        {!isSettled && !settling && !editingInterest && (
          <div className="mt-3 flex items-center gap-3 flex-wrap">
            <button
              onClick={openSettle}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
            >
              <Banknote className="w-3.5 h-3.5" /> Record payment
            </button>
            <span className="text-[var(--color-border)] select-none">·</span>
            <button
              onClick={openInterest}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
            >
              <DollarSign className="w-3.5 h-3.5" /> {loan.hasInterest ? "Edit interest" : "Add interest"}
            </button>
            <span className="text-[var(--color-border)] select-none">·</span>
            <button
              onClick={() => onDelete(loan)}
              className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)] hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </div>
        )}
        {isSettled && (
          <button
            onClick={() => onDelete(loan)}
            className="mt-3 inline-flex items-center gap-1 text-xs text-[var(--color-muted)] hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-3 h-3" /> Delete
          </button>
        )}

        {/* ── Interest panel ── */}
        {editingInterest && (
          <div className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/10 overflow-hidden">
            <div className="h-0.5 w-full bg-amber-400" />
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <p className="text-sm font-semibold text-[var(--color-ink)]">Interest</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setInterestToggle((v) => !v); setInterestInput(""); }}
                  className="flex items-center gap-2"
                >
                  <div className={`relative w-8 h-4.5 rounded-full transition-colors ${interestToggle ? "bg-amber-500" : "bg-[var(--color-border)]"}`}>
                    <span className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${interestToggle ? "translate-x-3.5" : ""}`} />
                  </div>
                  <span className="text-xs text-[var(--color-muted)]">{interestToggle ? "Enabled" : "Disabled"}</span>
                </button>
              </div>
              {interestToggle && (
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  autoFocus
                  placeholder="Interest amount"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-placeholder)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 transition-colors"
                />
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingInterest(false)}
                  className="flex-1 py-2 rounded-lg text-xs font-medium border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmInterest}
                  disabled={interestToggle && (!interestInput || parseFloat(interestInput) <= 0)}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Payment panel ── */}
        {settling && (
          <div className="mt-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] overflow-hidden">
            <div className="h-0.5 w-full bg-emerald-500 opacity-70" />
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-sm font-semibold text-[var(--color-ink)]">Record a payment</p>
                </div>
                <p className="text-xs text-[var(--color-muted)]">
                  Remaining: <span className="font-semibold text-[var(--color-ink)]">₱{remaining.toLocaleString()}</span>
                </p>
              </div>

              {/* Full / Partial toggle */}
              <div className="flex gap-1 p-0.5 rounded-lg bg-[var(--color-subtle)]">
                <button
                  type="button"
                  onClick={() => { setPayFull(true); setPaymentInput(""); }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${payFull
                    ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                    }`}
                >
                  Full — ₱{remaining.toLocaleString()}
                </button>
                <button
                  type="button"
                  onClick={() => { setPayFull(false); setPaymentInput(""); }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${!payFull
                    ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                    }`}
                >
                  Partial amount
                </button>
              </div>

              {!payFull && (
                <div className="space-y-1">
                  <input
                    type="number"
                    min="0.01"
                    max={remaining}
                    step="0.01"
                    autoFocus
                    placeholder={`Enter amount (max ₱${remaining.toLocaleString()})`}
                    value={paymentInput}
                    onChange={(e) => setPaymentInput(e.target.value)}
                    className="flex h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-placeholder)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 transition-colors"
                  />
                  {paymentInput && !partialValid && (
                    <p className="text-xs text-red-500">
                      {partialAmount <= 0 ? "Enter a positive amount." : `Max is ₱${remaining.toLocaleString()}.`}
                    </p>
                  )}
                </div>
              )}

              {/* Wallet selector — borrowed loans only */}
              {!isLent && wallets.length > 0 && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--color-muted)]">Pay from wallet</label>
                  <select
                    value={payFromWalletId}
                    onChange={(e) => setPayFromWalletId(Number(e.target.value))}
                    className="flex h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 transition-colors"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name} — ₱{w.balance.toLocaleString()}</option>
                    ))}
                  </select>
                  {insufficientFunds && selectedWallet && (
                    <p className="flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      Insufficient balance — {selectedWallet.name} only has ₱{selectedWallet.balance.toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              {!isLent && wallets.length === 0 && (
                <p className="text-xs text-orange-600 dark:text-orange-400">
                  No wallets found. Payment will be recorded without deducting a wallet.
                </p>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => { setSettling(false); setPaymentInput(""); }}
                  className="flex-1 py-2 rounded-lg text-xs font-medium border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmSettle}
                  disabled={confirmDisabled}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
                >
                  Confirm Payment
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Person drawer ─────────────────────────────────────────────────────────────

function PersonDrawer({
  person,
  loans,
  wallets,
  onClose,
  onDelete,
  onPayment,
  onInterest,
}: {
  person: string;
  loans: Loan[];
  wallets: WalletOption[];
  onClose: () => void;
  onDelete: (l: Loan) => void;
  onPayment: (l: Loan, paymentAmount: number, payFromWalletId?: number) => void;
  onInterest: (l: Loan, hasInterest: boolean, interestAmount: number) => void;
}) {
  const lentToThem = loans.filter((l) => l.type === "lent");
  const borrowedFrom = loans.filter((l) => l.type === "borrowed");

  const lentRemaining = lentToThem
    .filter((l) => l.status !== "settled")
    .reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
  const borrowedRemaining = borrowedFrom
    .filter((l) => l.status !== "settled")
    .reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
  const netRemaining = lentRemaining - borrowedRemaining;

  const active = loans.filter((l) => l.status !== "settled");
  const settled = loans.filter((l) => l.status === "settled");

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[var(--color-bg)] border-l border-[var(--color-border)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
              {getInitials(person)}
            </div>
            <div>
              <p className="font-semibold text-[var(--color-ink)]">{person}</p>
              <p className="text-xs text-[var(--color-muted)]">{loans.length} loan{loans.length !== 1 ? "s" : ""} total</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-subtle)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary cards */}
        <div className="px-5 py-4 grid grid-cols-3 gap-3 border-b border-[var(--color-border)]">
          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] p-3">
            <p className="text-xs text-[var(--color-muted)] mb-1">They owe me</p>
            <p className="text-base font-bold text-blue-600 dark:text-blue-400">₱{lentRemaining.toLocaleString()}</p>
            <p className="text-xs text-[var(--color-muted)] mt-0.5">{lentToThem.length} loan{lentToThem.length !== 1 ? "s" : ""}</p>
          </div>
          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] p-3">
            <p className="text-xs text-[var(--color-muted)] mb-1">I owe them</p>
            <p className="text-base font-bold text-red-600 dark:text-red-400">₱{borrowedRemaining.toLocaleString()}</p>
            <p className="text-xs text-[var(--color-muted)] mt-0.5">{borrowedFrom.length} loan{borrowedFrom.length !== 1 ? "s" : ""}</p>
          </div>
          <div className="rounded-xl p-3 border border-[var(--color-border)] bg-[var(--color-surface)]">
            <p className="text-xs text-[var(--color-muted)] mb-1">Net</p>
            <p className={`text-base font-bold ${netRemaining > 0 ? "text-blue-600 dark:text-blue-400" : netRemaining < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}>
              {netRemaining === 0 ? "Even" : netRemaining > 0 ? `+₱${netRemaining.toLocaleString()}` : `-₱${Math.abs(netRemaining).toLocaleString()}`}
            </p>
            <p className="text-xs text-[var(--color-muted)] mt-0.5">
              {netRemaining > 0 ? "owed to you" : netRemaining < 0 ? "you owe" : "settled up"}
            </p>
          </div>
        </div>

        {/* Loan list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {active.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">Active</p>
              {active.map((loan) => (
                <LoanCard
                  key={loan.id}
                  loan={loan}
                  wallets={wallets}
                  onDelete={onDelete}
                  onPayment={onPayment}
                  onInterest={onInterest}
                  compact
                />
              ))}
            </div>
          )}
          {settled.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 pt-1">
                <div className="flex-1 h-px bg-[var(--color-border)]" />
                <p className="text-xs font-medium text-[var(--color-muted)]">Settled</p>
                <div className="flex-1 h-px bg-[var(--color-border)]" />
              </div>
              {settled.map((loan) => (
                <LoanCard
                  key={loan.id}
                  loan={loan}
                  wallets={wallets}
                  onDelete={onDelete}
                  onPayment={onPayment}
                  onInterest={onInterest}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── People list ──────────────────────────────────────────────────────────────

function PeopleView({
  loans,
  wallets,
  onDelete,
  onPayment,
  onInterest,
}: {
  loans: Loan[];
  wallets: WalletOption[];
  onDelete: (l: Loan) => void;
  onPayment: (l: Loan, paymentAmount: number, payFromWalletId?: number) => void;
  onInterest: (l: Loan, hasInterest: boolean, interestAmount: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  // Group loans by person name (case-insensitive)
  const people = useMemo(() => {
    const map = new Map<string, Loan[]>();
    for (const loan of loans) {
      const key = loan.person.trim();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(loan);
    }
    // Sort: people with active loans first, then alphabetically
    return Array.from(map.entries())
      .map(([name, personLoans]) => {
        const active = personLoans.filter((l) => l.status !== "settled");
        const lentRemaining = personLoans
          .filter((l) => l.type === "lent" && l.status !== "settled")
          .reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
        const borrowedRemaining = personLoans
          .filter((l) => l.type === "borrowed" && l.status !== "settled")
          .reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
        const hasOverdue = personLoans.some((l) => isOverdue(l.deadline, l.status));
        return { name, loans: personLoans, active, lentRemaining, borrowedRemaining, hasOverdue };
      })
      .sort((a, b) => {
        if (a.active.length !== b.active.length) return b.active.length - a.active.length;
        return a.name.localeCompare(b.name);
      });
  }, [loans]);

  const selectedLoans = selected ? (people.find((p) => p.name === selected)?.loans ?? []) : [];

  if (people.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--color-muted)]">
        <div className="w-14 h-14 rounded-2xl bg-[var(--color-subtle)] flex items-center justify-center">
          <Users className="w-6 h-6" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-[var(--color-ink)]">No people yet</p>
          <p className="text-xs mt-1">Add a loan to start tracking people.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2.5">
        {people.map(({ name, loans: personLoans, active, lentRemaining, borrowedRemaining, hasOverdue }) => {
          const netRemaining = lentRemaining - borrowedRemaining;
          const allSettled = active.length === 0;

          return (
            <button
              key={name}
              onClick={() => setSelected(name)}
              className={`w-full text-left rounded-2xl border bg-[var(--color-surface)] p-4 transition-all duration-200 group ${allSettled
                ? "border-[var(--color-border)] opacity-60 hover:opacity-80"
                : hasOverdue
                  ? "border-red-300 dark:border-red-800/60 hover:shadow-md"
                  : "border-[var(--color-border)] hover:border-[var(--color-border-hover)] hover:shadow-md"
                }`}
            >
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {getInitials(name)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[var(--color-ink)] truncate">{name}</p>
                    {hasOverdue && (
                      <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                        <AlertCircle className="w-3 h-3" /> Overdue
                      </span>
                    )}
                    {allSettled && (
                      <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> All settled
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--color-muted)]">
                    {lentRemaining > 0 && (
                      <span className="text-blue-600 dark:text-blue-400 font-medium">
                        Owes you ₱{lentRemaining.toLocaleString()}
                      </span>
                    )}
                    {borrowedRemaining > 0 && (
                      <span className="text-red-600 dark:text-red-400 font-medium">
                        You owe ₱{borrowedRemaining.toLocaleString()}
                      </span>
                    )}
                    <span>{personLoans.length} loan{personLoans.length !== 1 ? "s" : ""}</span>
                  </div>
                </div>

                {/* Net + chevron */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {!allSettled && (
                    <div className="text-right">
                      <p className={`text-sm font-bold ${netRemaining > 0 ? "text-blue-600 dark:text-blue-400" : netRemaining < 0 ? "text-red-600 dark:text-red-400" : "text-[var(--color-muted)]"}`}>
                        {netRemaining > 0 ? `+₱${netRemaining.toLocaleString()}` : netRemaining < 0 ? `-₱${Math.abs(netRemaining).toLocaleString()}` : "Even"}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">net</p>
                    </div>
                  )}
                  <ChevronRight className="w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-ink)] transition-colors" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Person drawer */}
      {selected && (
        <PersonDrawer
          person={selected}
          loans={selectedLoans}
          wallets={wallets}
          onClose={() => setSelected(null)}
          onDelete={(loan) => {
            onDelete(loan);
            // Close drawer if no more loans for this person
            const remaining = selectedLoans.filter((l) => l.id !== loan.id);
            if (remaining.length === 0) setSelected(null);
          }}
          onPayment={onPayment}
          onInterest={onInterest}
        />
      )}
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Loans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [isFetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [view, setView] = useState<PageView>("lent");
  const [modalOpen, setModal] = useState(false);
  const [form, setForm] = useState(() => buildEmptyForm([]));
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      APIFETCH.get<Loan[]>("/loans"),
      APIFETCH.get<WalletOption[]>("/wallets"),
    ])
      .then(([loanRes, wRes]) => {
        setLoans(loanRes.data);
        setWallets(wRes.data);
        setForm(buildEmptyForm(wRes.data));
      })
      .catch(() => setFetchError("Failed to load loans."))
      .finally(() => setFetching(false));
  }, []);

  const lent = loans.filter((l) => l.type === "lent");
  const borrowed = loans.filter((l) => l.type === "borrowed");
  const displayed = view === "lent" ? lent : view === "borrowed" ? borrowed : [];

  const activeLent = lent.filter((l) => l.status !== "settled");
  const activeBorrowed = borrowed.filter((l) => l.status !== "settled");

  const totalLentRemaining = activeLent.reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
  const totalBorrowedRemaining = activeBorrowed.reduce((s, l) => s + Math.max(0, l.amount - (l.amountPaid ?? 0)), 0);
  const overdueLoans = loans.filter((l) => isOverdue(l.deadline, l.status));

  // This month stats
  const now = new Date();
  const thisMonthLent = lent.filter((l) => {
    const d = new Date(l.borrowedOn);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const thisMonthBorrowed = borrowed.filter((l) => {
    const d = new Date(l.borrowedOn);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  // Gained/Lost = interest amount on settled loans only
  const gainedThisMonth = thisMonthLent
    .filter((l) => l.status === "settled" && l.hasInterest)
    .reduce((s, l) => s + (l.interestAmount ?? 0), 0);
  const lostThisMonth = thisMonthBorrowed
    .filter((l) => l.status === "settled" && l.hasInterest)
    .reduce((s, l) => s + (l.interestAmount ?? 0), 0);

  const lentSettledCount = thisMonthLent.filter((l) => l.status === "settled").length;
  const lentPartialCount = thisMonthLent.filter((l) => l.status === "partial").length;
  const lentPendingCount = thisMonthLent.filter((l) => l.status === "pending").length;

  const borrowedSettledCount = thisMonthBorrowed.filter((l) => l.status === "settled").length;
  const borrowedPartialCount = thisMonthBorrowed.filter((l) => l.status === "partial").length;
  const borrowedPendingCount = thisMonthBorrowed.filter((l) => l.status === "pending").length;

  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  // Unique people count
  const uniquePeople = useMemo(
    () => new Set(loans.map((l) => l.person.trim())).size,
    [loans]
  );

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  function handleClose() {
    setModal(false);
    setForm(buildEmptyForm(wallets));
    setError("");
  }

  async function handleSubmit(e: { preventDefault: () => void }) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await APIFETCH.post<Loan>("/loans", {
        type: form.type,
        person: form.person,
        amount: parseFloat(form.amount),
        walletId: form.type === "lent" ? Number(form.walletId) : undefined,
        borrowedOn: form.borrowedOn,
        deadline: form.deadline || undefined,
        note: form.note || undefined,
        hasInterest: form.hasInterest,
        interestAmount: form.hasInterest && form.interestAmount ? parseFloat(form.interestAmount) : 0,
      });
      setLoans((prev) => [res.data, ...prev]);
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to save loan.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePayment(loan: Loan, paymentAmount: number, payFromWalletId?: number) {
    try {
      const res = await APIFETCH.patch<Loan>(`/loans/${loan.id}`, {
        paymentAmount,
        ...(payFromWalletId !== undefined && { payFromWalletId }),
      });
      setLoans((prev) => prev.map((l) => (l.id === loan.id ? res.data : l)));
    } catch {
      alert("Failed to record payment.");
    }
  }

  async function handleInterest(loan: Loan, hasInterest: boolean, interestAmount: number) {
    try {
      const res = await APIFETCH.patch<Loan>(`/loans/${loan.id}`, { hasInterest, interestAmount });
      setLoans((prev) => prev.map((l) => (l.id === loan.id ? res.data : l)));
    } catch {
      alert("Failed to update interest.");
    }
  }

  async function handleDelete(loan: Loan) {
    if (!confirm(`Delete loan for "${loan.person}"?`)) return;
    try {
      await APIFETCH.delete(`/loans/${loan.id}`);
      setLoans((prev) => prev.filter((l) => l.id !== loan.id));
    } catch {
      alert("Failed to delete loan.");
    }
  }

  const tabs: { key: PageView; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      key: "lent",
      label: "Lent",
      icon: <ArrowDownToLine className="w-3.5 h-3.5" />,
      count: activeLent.length,
    },
    {
      key: "borrowed",
      label: "Borrowed",
      icon: <ArrowUpFromLine className="w-3.5 h-3.5" />,
      count: activeBorrowed.length,
    },
    {
      key: "people",
      label: "People",
      icon: <Users className="w-3.5 h-3.5" />,
      count: uniquePeople > 0 ? uniquePeople : undefined,
    },
  ];

  return (
    <div className="space-y-8 max-w-4xl mx-auto">

      {/* ── New Loan Modal ── */}
      <Modal open={modalOpen} onClose={handleClose} title="New Loan" description="Record money you lent or borrowed.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-1 p-1 rounded-xl bg-[var(--color-subtle)]">
            {(["lent", "borrowed"] as LoanType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((p) => ({ ...p, type: t }))}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${form.type === t
                  ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                  }`}
              >
                {t === "lent"
                  ? <><ArrowDownToLine className="w-4 h-4 text-blue-500" /> I lent money</>
                  : <><ArrowUpFromLine className="w-4 h-4 text-red-500" /> I borrowed money</>
                }
              </button>
            ))}
          </div>

          <Input
            label={form.type === "lent" ? "Borrower's name" : "Lender's name"}
            placeholder="e.g. John Doe"
            value={form.person}
            onChange={set("person")}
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

          {/* Interest toggle */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, hasInterest: !p.hasInterest, interestAmount: "" }))}
              className="flex items-center gap-3 w-full"
            >
              <div className={`relative w-9 h-5 rounded-full transition-colors ${form.hasInterest ? "bg-blue-500" : "bg-[var(--color-border)]"}`}>
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.hasInterest ? "translate-x-4" : ""}`} />
              </div>
              <span className="text-sm font-medium text-[var(--color-ink)]">Add Interest</span>
            </button>
            {form.hasInterest && (
              <Input
                label="Interest Amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={form.interestAmount}
                onChange={set("interestAmount")}
                required
              />
            )}
          </div>

          {form.type === "lent" && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-ink)]">
                Wallet <span className="text-red-500">*</span>
              </label>
              <select
                value={form.walletId}
                onChange={set("walletId")}
                required
                className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} — ₱{w.balance.toLocaleString()}</option>
                ))}
              </select>
              {(() => {
                const w = wallets.find((w) => w.id === Number(form.walletId));
                const amt = parseFloat(form.amount);
                if (w && !isNaN(amt) && amt > 0 && w.balance < amt) {
                  return (
                    <p className="flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      Insufficient balance — {w.name} only has ₱{w.balance.toLocaleString()}
                    </p>
                  );
                }
                return null;
              })()}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input label="Date" type="date" value={form.borrowedOn} onChange={set("borrowedOn")} required />
            <Input label="Deadline (optional)" type="date" value={form.deadline} onChange={set("deadline")} />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-ink)]">Note (optional)</label>
            <textarea
              value={form.note}
              onChange={set("note")}
              placeholder="What's this loan for?"
              rows={2}
              className="flex w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-placeholder)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              className="flex-1"
              isLoading={isLoading}
              disabled={isLoading || (() => {
                if (form.type !== "lent") return false;
                const w = wallets.find((w) => w.id === Number(form.walletId));
                const amt = parseFloat(form.amount);
                return !!w && !isNaN(amt) && amt > 0 && w.balance < amt;
              })()}
            >
              {!isLoading && "Save Loan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Loans</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Track money you've lent and money you owe.</p>
        </div>
        <Button className="gap-2 self-start sm:self-auto" onClick={() => setModal(true)}>
          <Plus className="w-4 h-4" /> New Loan
        </Button>
      </div>

      {/* ── Summary strip ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white shadow-md">
          <div className="absolute -bottom-4 -right-4 w-28 h-28 rounded-full bg-white/10" />
          <div className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-center gap-2 text-blue-100 text-xs font-medium mb-3">
              <TrendingUp className="w-3.5 h-3.5" /> Owed to me
            </div>
            <p className="text-3xl font-bold tracking-tight">₱{totalLentRemaining.toLocaleString()}</p>
            <p className="mt-1.5 text-blue-200 text-xs">{activeLent.length} active loan{activeLent.length !== 1 ? "s" : ""}</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-500 to-red-600 p-5 text-white shadow-md">
          <div className="absolute -bottom-4 -right-4 w-28 h-28 rounded-full bg-white/10" />
          <div className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-center gap-2 text-red-100 text-xs font-medium mb-3">
              <TrendingDown className="w-3.5 h-3.5" /> I owe
            </div>
            <p className="text-3xl font-bold tracking-tight">₱{totalBorrowedRemaining.toLocaleString()}</p>
            <p className="mt-1.5 text-red-200 text-xs">{activeBorrowed.length} active loan{activeBorrowed.length !== 1 ? "s" : ""}</p>
          </div>
        </div>

        <div className={`relative overflow-hidden rounded-2xl p-5 shadow-sm border ${overdueLoans.length > 0
          ? "bg-gradient-to-br from-orange-500 to-amber-500 text-white border-transparent"
          : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink)]"
          }`}>
          {overdueLoans.length > 0 && (
            <>
              <div className="absolute -bottom-4 -right-4 w-28 h-28 rounded-full bg-white/10" />
              <div className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full bg-white/5" />
            </>
          )}
          <div className="relative">
            <div className={`flex items-center gap-2 text-xs font-medium mb-3 ${overdueLoans.length > 0 ? "text-orange-100" : "text-[var(--color-muted)]"}`}>
              <AlertCircle className="w-3.5 h-3.5" /> Overdue
            </div>
            <p className="text-3xl font-bold tracking-tight">{overdueLoans.length}</p>
            <p className={`mt-1.5 text-xs ${overdueLoans.length > 0 ? "text-orange-200" : "text-[var(--color-muted)]"}`}>
              loan{overdueLoans.length !== 1 ? "s" : ""} past deadline
            </p>
          </div>
        </div>
      </div>

      {/* ── This Month ── */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-muted)] mb-2">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            Gained — {monthLabel}
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +₱{gainedThisMonth.toLocaleString()}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lentSettledCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 font-medium">
                {lentSettledCount} settled
              </span>
            )}
            {lentPartialCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-medium">
                {lentPartialCount} partial
              </span>
            )}
            {lentPendingCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-subtle)] text-[var(--color-muted)] font-medium">
                {lentPendingCount} pending
              </span>
            )}
            {thisMonthLent.length === 0 && (
              <span className="text-xs text-[var(--color-muted)]">No lent loans this month</span>
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-muted)] mb-2">
            <TrendingDown className="w-3.5 h-3.5 text-red-500" />
            Lost — {monthLabel}
          </div>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">
            -₱{lostThisMonth.toLocaleString()}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {borrowedSettledCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 font-medium">
                {borrowedSettledCount} settled
              </span>
            )}
            {borrowedPartialCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-medium">
                {borrowedPartialCount} partial
              </span>
            )}
            {borrowedPendingCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-subtle)] text-[var(--color-muted)] font-medium">
                {borrowedPendingCount} pending
              </span>
            )}
            {thisMonthBorrowed.length === 0 && (
              <span className="text-xs text-[var(--color-muted)]">No borrowed loans this month</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Tabs + content ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-1 p-1 rounded-xl bg-[var(--color-subtle)]">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setView(t.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === t.key
                  ? "bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                  }`}
              >
                <span className={view === t.key
                  ? t.key === "lent" ? "text-blue-500" : t.key === "borrowed" ? "text-red-500" : "text-violet-500"
                  : ""
                }>
                  {t.icon}
                </span>
                {t.label}
                {t.count !== undefined && t.count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${view === t.key
                    ? t.key === "lent"
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                      : t.key === "borrowed"
                        ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                        : "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                    : "bg-[var(--color-border)] text-[var(--color-muted)]"
                    }`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
          {view !== "people" && (
            <p className="text-xs text-[var(--color-muted)]">{displayed.length} total</p>
          )}
        </div>

        {/* Loading / error */}
        {isFetching ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-[var(--color-muted)]">
            <Loader2 className="w-7 h-7 animate-spin" />
            <p className="text-sm">Loading loans…</p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center py-16 gap-2">
            <AlertCircle className="w-8 h-8 text-red-400" />
            <p className="text-sm text-red-500">{fetchError}</p>
          </div>
        ) : view === "people" ? (
          <PeopleView
            loans={loans}
            wallets={wallets}
            onDelete={handleDelete}
            onPayment={handlePayment}
            onInterest={handleInterest}
          />
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--color-muted)]">
            <div className="w-14 h-14 rounded-2xl bg-[var(--color-subtle)] flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-[var(--color-ink)]">No {view} loans yet</p>
              <p className="text-xs mt-1">
                {view === "lent" ? "Record money you've lent to someone." : "Record money you've borrowed from someone."}
              </p>
            </div>
            <button
              onClick={() => setModal(true)}
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              <Plus className="w-4 h-4" /> Add a loan
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {displayed.filter((l) => l.status !== "settled").map((loan) => (
              <LoanCard key={loan.id} loan={loan} wallets={wallets} onDelete={handleDelete} onPayment={handlePayment} onInterest={handleInterest} />
            ))}
            {displayed.some((l) => l.status === "settled") && (
              <>
                {displayed.filter((l) => l.status !== "settled").length > 0 && (
                  <div className="flex items-center gap-3 pt-2">
                    <div className="flex-1 h-px bg-[var(--color-border)]" />
                    <span className="text-xs text-[var(--color-muted)] font-medium">Settled</span>
                    <div className="flex-1 h-px bg-[var(--color-border)]" />
                  </div>
                )}
                {displayed.filter((l) => l.status === "settled").map((loan) => (
                  <LoanCard key={loan.id} loan={loan} wallets={wallets} onDelete={handleDelete} onPayment={handlePayment} onInterest={handleInterest} />
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
