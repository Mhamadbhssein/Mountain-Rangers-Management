"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { assignSeat, updatePassenger } from "@/app/(app)/bookings/actions";
import type { AttendanceStatus } from "@prisma/client";

const ATTENDANCE: AttendanceStatus[] = [
  "PENDING", "CHECKED_IN", "NOT_ARRIVED", "CANCELLED", "NO_SHOW",
];

export function PassengerRow({
  passenger,
  capacity,
}: {
  passenger: {
    id: string;
    fullName: string;
    phone: string;
    breakfast: boolean;
    seatNumber: number | null;
    attendanceStatus: AttendanceStatus;
  };
  capacity: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [seat, setSeat] = useState<string>(passenger.seatNumber?.toString() ?? "");
  const [breakfast, setBreakfast] = useState(passenger.breakfast);
  const [attendance, setAttendance] = useState<AttendanceStatus>(passenger.attendanceStatus);

  function commit(action: () => Promise<unknown>) {
    setError(null);
    start(async () => {
      try {
        await action();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Update failed");
      }
    });
  }

  return (
    <>
      <tr>
        <td className="font-medium">{passenger.fullName}</td>
        <td className="text-slate-600">{passenger.phone || "—"}</td>
        <td>
          <input
            type="checkbox"
            checked={breakfast}
            disabled={pending}
            onChange={(e) => {
              setBreakfast(e.target.checked);
              commit(() => updatePassenger(passenger.id, { breakfast: e.target.checked }));
            }}
          />
        </td>
        <td>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={capacity}
              className="input w-20 py-1"
              value={seat}
              onChange={(e) => setSeat(e.target.value)}
            />
            <button
              type="button"
              className="text-xs text-brand-700 hover:underline"
              disabled={pending}
              onClick={() =>
                commit(() => assignSeat(passenger.id, seat ? Number(seat) : null))
              }
            >
              save
            </button>
          </div>
        </td>
        <td>
          <select
            className="input py-1 text-xs"
            value={attendance}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.value as AttendanceStatus;
              setAttendance(next);
              commit(() => updatePassenger(passenger.id, { attendanceStatus: next }));
            }}
          >
            {ATTENDANCE.map((a) => <option key={a} value={a}>{a.replace(/_/g, " ")}</option>)}
          </select>
        </td>
      </tr>
      {error && (
        <tr>
          <td colSpan={5}>
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-1">
              {error}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
