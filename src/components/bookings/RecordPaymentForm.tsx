"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordPayment } from "@/app/(app)/bookings/actions";
import { formatMoney, parseMoneyInput } from "@/lib/format";
import type { PaymentMethod } from "@prisma/client";

const METHODS: PaymentMethod[] = ["CASH", "OMT", "WISH", "BANK_TRANSFER", "ONLINE", "CARD", "COMPLIMENTARY"];

export function RecordPaymentForm({
  bookingId,
  remaining,
}: {
  bookingId: string;
  remaining: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [amount, setAmount] = useState<string>((remaining / 100).toFixed(2));
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [note, setNote] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const minor = parseMoneyInput(amount);
    if (minor <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    start(async () => {
      try {
        await recordPayment(bookingId, minor, method, note || undefined);
        setNote("");
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not record payment");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
      <div className="sm:col-span-3">
        <label className="label">Amount</label>
        <input className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <div className="text-xs text-slate-500 mt-1">Remaining: {formatMoney(remaining)}</div>
      </div>
      <div className="sm:col-span-3">
        <label className="label">Method</label>
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {METHODS.map((m) => <option key={m} value={m}>{m.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      <div className="sm:col-span-4">
        <label className="label">Note (optional)</label>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Saving..." : "Record"}
        </button>
      </div>
      {error && (
        <div className="sm:col-span-12 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">
          {error}
        </div>
      )}
    </form>
  );
}
