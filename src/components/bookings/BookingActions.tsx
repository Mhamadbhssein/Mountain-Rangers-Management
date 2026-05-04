"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  cancelBooking,
  deleteBooking,
  markBookingPaid,
  updateBookingStatus,
} from "@/app/(app)/bookings/actions";
import type { BookingStatus, PaymentStatus } from "@prisma/client";

export function BookingActions({
  bookingId,
  currentStatus,
  paymentStatus,
  customerPhone,
  tripTitle,
  tripDate,
  meetingPoint,
}: {
  bookingId: string;
  currentStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  customerPhone: string;
  tripTitle: string;
  tripDate: string;
  meetingPoint: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const whatsappLink = (() => {
    const date = new Date(tripDate).toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric", year: "numeric",
    });
    const text = encodeURIComponent(
      `Hi! Your Mountain Rangers booking is confirmed.\n\nTrip: ${tripTitle}\nDate: ${date}` +
      (meetingPoint ? `\nMeeting point: ${meetingPoint}` : "") +
      `\n\nSee you soon!`
    );
    const phone = customerPhone.replace(/[^0-9]/g, "");
    return `https://wa.me/${phone}?text=${text}`;
  })();

  function run(fn: () => Promise<unknown>) {
    setError(null);
    start(async () => {
      try {
        await fn();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {error && (
        <div className="w-full text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">
          {error}
        </div>
      )}
      <a
        href={whatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary"
      >
        WhatsApp
      </a>
      {paymentStatus !== "PAID" && (
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() => run(() => markBookingPaid(bookingId, "CASH"))}
        >
          Mark fully paid (cash)
        </button>
      )}
      {currentStatus !== "CONFIRMED" && (
        <button
          className="btn-secondary"
          disabled={pending}
          onClick={() => run(() => updateBookingStatus(bookingId, "CONFIRMED"))}
        >
          Confirm
        </button>
      )}
      {currentStatus !== "CANCELLED" && (
        <button
          className="btn-secondary"
          disabled={pending}
          onClick={() => run(() => cancelBooking(bookingId))}
        >
          Cancel booking
        </button>
      )}
      <button
        className="btn-danger"
        disabled={pending}
        onClick={() => {
          if (!confirm("Permanently delete this booking and all its passengers/payments?")) return;
          run(async () => {
            await deleteBooking(bookingId);
            router.push("/bookings");
          });
        }}
      >
        Delete
      </button>
    </div>
  );
}
