"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDateShort, formatMoney, parseMoneyInput } from "@/lib/format";
import { createBooking } from "@/app/(app)/bookings/actions";
import type { BookingSource, BookingStatus, PaymentMethod } from "@prisma/client";

type TripOption = {
  id: string;
  title: string;
  destination: string;
  date: string;
  capacity: number;
  seatsTaken: number;
  pricePerPerson: number;
  breakfastEnabled: boolean;
  breakfastPrice: number;
};

type Pax = { fullName: string; phone: string; breakfast: boolean; seatNumber: string };

const SOURCES: BookingSource[] = ["INSTAGRAM", "WHATSAPP", "WEBSITE", "REFERRAL", "WALK_IN", "PARTNER", "OTHER"];
const METHODS: PaymentMethod[] = ["CASH", "OMT", "WISH", "BANK_TRANSFER", "ONLINE", "CARD", "COMPLIMENTARY"];
const BOOKING_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "WAITLISTED"];

export function NewBookingForm({
  trips,
  initialTripId,
}: {
  trips: TripOption[];
  initialTripId?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [tripId, setTripId] = useState<string>(initialTripId ?? trips[0]?.id ?? "");
  const trip = trips.find((t) => t.id === tripId);

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [source, setSource] = useState<BookingSource>("WHATSAPP");
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>("CONFIRMED");
  const [notes, setNotes] = useState("");

  const [passengers, setPassengers] = useState<Pax[]>([
    { fullName: "", phone: "", breakfast: false, seatNumber: "" },
  ]);

  const [paymentAmount, setPaymentAmount] = useState<string>("0.00");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");

  const total = useMemo(() => {
    if (!trip) return 0;
    const breakfastCount = passengers.filter((p) => p.breakfast).length;
    return passengers.length * trip.pricePerPerson + breakfastCount * trip.breakfastPrice;
  }, [trip, passengers]);

  function updatePax(index: number, patch: Partial<Pax>) {
    setPassengers((arr) => arr.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  function addPax() {
    setPassengers((arr) => [...arr, { fullName: "", phone: "", breakfast: false, seatNumber: "" }]);
  }

  function removePax(i: number) {
    setPassengers((arr) => arr.filter((_, idx) => idx !== i));
  }

  function copyContactToFirst() {
    if (!contactName) return;
    updatePax(0, { fullName: contactName, phone: contactPhone });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!trip) {
      setError("Please choose a trip.");
      return;
    }
    const cleanedPassengers = passengers
      .map((p) => ({
        fullName: p.fullName.trim(),
        phone: p.phone.trim() || undefined,
        breakfast: !!p.breakfast,
        seatNumber: p.seatNumber.trim() ? Number(p.seatNumber) : null,
      }))
      .filter((p) => p.fullName.length > 0);

    if (cleanedPassengers.length === 0) {
      setError("Add at least one passenger with a name.");
      return;
    }

    const initialPaymentMinor = parseMoneyInput(paymentAmount);

    start(async () => {
      try {
        const created = await createBooking({
          tripId,
          contactName,
          contactPhone,
          contactEmail: contactEmail || undefined,
          source,
          bookingStatus,
          notes: notes || undefined,
          passengers: cleanedPassengers,
          initialPayment:
            initialPaymentMinor > 0
              ? { amount: initialPaymentMinor, method: paymentMethod }
              : undefined,
        });
        router.push(`/bookings/${created.id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create booking");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">
          {error}
        </div>
      )}

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">Trip</h2>
        {trips.length === 0 ? (
          <p className="text-sm text-slate-500">No open trips. Create one first.</p>
        ) : (
          <select className="input" value={tripId} onChange={(e) => setTripId(e.target.value)}>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {formatDateShort(t.date)} — {t.title} ({t.seatsTaken}/{t.capacity})
              </option>
            ))}
          </select>
        )}
        {trip && (
          <div className="text-sm text-slate-600">
            Price: {formatMoney(trip.pricePerPerson)} / person
            {trip.breakfastEnabled && <> · Breakfast: {formatMoney(trip.breakfastPrice)}</>}
            {" · "}Seats left: {trip.capacity - trip.seatsTaken}
          </div>
        )}
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">Main contact</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Full name</label>
            <input className="input" required value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
          <div>
            <label className="label">Email (optional)</label>
            <input className="input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">Source</label>
            <select className="input" value={source} onChange={(e) => setSource(e.target.value as BookingSource)}>
              {SOURCES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Booking status</label>
            <select className="input" value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value as BookingStatus)}>
              {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </section>

      <section className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Passengers ({passengers.length})</h2>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary text-xs" onClick={copyContactToFirst}>
              Copy contact to passenger 1
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={addPax}>+ Add passenger</button>
          </div>
        </div>
        <div className="space-y-3">
          {passengers.map((p, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-end border-b last:border-0 pb-3">
              <div className="col-span-12 sm:col-span-5">
                <label className="label">Name #{i + 1}</label>
                <input className="input" value={p.fullName} onChange={(e) => updatePax(i, { fullName: e.target.value })} />
              </div>
              <div className="col-span-7 sm:col-span-3">
                <label className="label">Phone</label>
                <input className="input" value={p.phone} onChange={(e) => updatePax(i, { phone: e.target.value })} />
              </div>
              <div className="col-span-3 sm:col-span-2">
                <label className="label">Seat #</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={trip?.capacity ?? 99}
                  value={p.seatNumber}
                  onChange={(e) => updatePax(i, { seatNumber: e.target.value })}
                />
              </div>
              <div className="col-span-2 sm:col-span-1 flex items-center gap-1 pt-6">
                <input
                  type="checkbox"
                  id={`bk-${i}`}
                  checked={p.breakfast}
                  onChange={(e) => updatePax(i, { breakfast: e.target.checked })}
                  disabled={!trip?.breakfastEnabled}
                />
                <label htmlFor={`bk-${i}`} className="text-xs">B'fast</label>
              </div>
              <div className="col-span-12 sm:col-span-1 text-right">
                {passengers.length > 1 && (
                  <button type="button" onClick={() => removePax(i)} className="text-xs text-red-600 hover:underline">
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">Payment</h2>
        <div className="text-sm text-slate-600">
          Total: <span className="font-semibold">{formatMoney(total)}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Initial payment</label>
            <input className="input" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} />
          </div>
          <div>
            <label className="label">Method</label>
            <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
              {METHODS.map((m) => <option key={m} value={m}>{m.replace(/_/g, " ")}</option>)}
            </select>
          </div>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={pending || !trip} className="btn-primary">
          {pending ? "Creating..." : "Create booking"}
        </button>
      </div>
    </form>
  );
}
