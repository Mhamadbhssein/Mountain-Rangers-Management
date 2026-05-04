"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dateInputValue, parseMoneyInput } from "@/lib/format";
import { createTrip, updateTrip, deleteTrip } from "@/app/(app)/trips/actions";

const STATUSES = ["DRAFT", "OPEN", "FULL", "CLOSED", "COMPLETED", "CANCELLED"] as const;

export type TripFormValues = {
  id?: string;
  title: string;
  destination: string;
  date: string;
  departureTime: string;
  returnTime: string;
  meetingPoint: string;
  capacity: number;
  pricePerPerson: number; // in minor units
  breakfastEnabled: boolean;
  breakfastPrice: number; // in minor units
  status: (typeof STATUSES)[number];
  description: string;
  notes: string;
};

const blank: TripFormValues = {
  title: "",
  destination: "",
  date: dateInputValue(new Date()),
  departureTime: "07:00",
  returnTime: "18:00",
  meetingPoint: "",
  capacity: 30,
  pricePerPerson: 2000,
  breakfastEnabled: false,
  breakfastPrice: 500,
  status: "DRAFT",
  description: "",
  notes: "",
};

export function TripForm({
  mode,
  trip,
}: {
  mode: "create" | "edit";
  trip?: TripFormValues;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const initial: TripFormValues = trip
    ? { ...trip, date: dateInputValue(trip.date) }
    : blank;

  const [v, setV] = useState<TripFormValues>(initial);

  function set<K extends keyof TripFormValues>(k: K, val: TripFormValues[K]) {
    setV((prev) => ({ ...prev, [k]: val }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        if (mode === "create") {
          const created = await createTrip(v);
          router.push(`/trips/${created.id}`);
        } else if (trip?.id) {
          await updateTrip(trip.id, v);
          router.push(`/trips/${trip.id}`);
          router.refresh();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
    });
  }

  async function onDelete() {
    if (!trip?.id) return;
    if (!confirm("Delete this trip and all related bookings? This cannot be undone.")) return;
    startTransition(async () => {
      try {
        await deleteTrip(trip.id!);
        router.push("/trips");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 space-y-6">
      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label">Title</label>
          <input
            className="input"
            required
            value={v.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </div>

        <div>
          <label className="label">Destination</label>
          <input
            className="input"
            required
            value={v.destination}
            onChange={(e) => set("destination", e.target.value)}
          />
        </div>

        <div>
          <label className="label">Date</label>
          <input
            type="date"
            className="input"
            required
            value={v.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </div>

        <div>
          <label className="label">Departure time</label>
          <input
            type="time"
            className="input"
            value={v.departureTime}
            onChange={(e) => set("departureTime", e.target.value)}
          />
        </div>

        <div>
          <label className="label">Return time</label>
          <input
            type="time"
            className="input"
            value={v.returnTime}
            onChange={(e) => set("returnTime", e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label">Meeting point</label>
          <input
            className="input"
            value={v.meetingPoint}
            onChange={(e) => set("meetingPoint", e.target.value)}
          />
        </div>

        <div>
          <label className="label">Bus capacity</label>
          <input
            type="number"
            min={1}
            className="input"
            required
            value={v.capacity}
            onChange={(e) => set("capacity", Number(e.target.value))}
          />
        </div>

        <div>
          <label className="label">Price per person</label>
          <input
            className="input"
            required
            value={(v.pricePerPerson / 100).toFixed(2)}
            onChange={(e) => set("pricePerPerson", parseMoneyInput(e.target.value))}
          />
        </div>

        <div>
          <label className="label">Status</label>
          <select
            className="input"
            value={v.status}
            onChange={(e) => set("status", e.target.value as TripFormValues["status"])}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 pt-6">
          <input
            id="breakfastEnabled"
            type="checkbox"
            checked={v.breakfastEnabled}
            onChange={(e) => set("breakfastEnabled", e.target.checked)}
          />
          <label htmlFor="breakfastEnabled" className="text-sm">Breakfast available</label>
        </div>

        <div>
          <label className="label">Breakfast price</label>
          <input
            className="input"
            disabled={!v.breakfastEnabled}
            value={(v.breakfastPrice / 100).toFixed(2)}
            onChange={(e) => set("breakfastPrice", parseMoneyInput(e.target.value))}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label">Description</label>
          <textarea
            className="input min-h-[80px]"
            value={v.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label">Internal notes</label>
          <textarea
            className="input min-h-[60px]"
            value={v.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
        <div>
          {mode === "edit" && (
            <button type="button" onClick={onDelete} disabled={pending} className="btn-danger">
              Delete trip
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => router.back()} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? "Saving..." : mode === "create" ? "Create trip" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
