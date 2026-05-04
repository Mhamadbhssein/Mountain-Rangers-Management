import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PrintManifestPage({
  searchParams,
}: {
  searchParams: { tripId?: string };
}) {
  if (!searchParams.tripId) notFound();
  const trip = await prisma.trip.findUnique({
    where: { id: searchParams.tripId },
    include: {
      passengers: { orderBy: [{ seatNumber: "asc" }, { fullName: "asc" }] },
    },
  });
  if (!trip) notFound();

  const breakfastCount = trip.passengers.filter((p) => p.breakfast).length;

  return (
    <div className="bg-white text-black p-8 print:p-4">
      <div className="flex items-center justify-between border-b pb-3 mb-4">
        <div>
          <div className="text-xl font-bold">Mountain Rangers — Passenger Manifest</div>
          <div className="text-sm text-slate-600">{trip.title} · {trip.destination}</div>
          <div className="text-sm text-slate-600">{formatDate(trip.date)}{trip.departureTime ? ` · departs ${trip.departureTime}` : ""}</div>
          {trip.meetingPoint && <div className="text-sm text-slate-600">Meeting: {trip.meetingPoint}</div>}
        </div>
        <div className="text-right text-sm">
          <div>Passengers: <strong>{trip.passengers.length}</strong> / {trip.capacity}</div>
          <div>Breakfasts: <strong>{breakfastCount}</strong></div>
        </div>
      </div>

      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            <th className="border px-2 py-1 text-left">#</th>
            <th className="border px-2 py-1 text-left">Seat</th>
            <th className="border px-2 py-1 text-left">Name</th>
            <th className="border px-2 py-1 text-left">Phone</th>
            <th className="border px-2 py-1 text-left">B'fast</th>
            <th className="border px-2 py-1 text-left">Notes</th>
          </tr>
        </thead>
        <tbody>
          {trip.passengers.map((p, i) => (
            <tr key={p.id}>
              <td className="border px-2 py-1">{i + 1}</td>
              <td className="border px-2 py-1">{p.seatNumber ?? ""}</td>
              <td className="border px-2 py-1 font-medium">{p.fullName}</td>
              <td className="border px-2 py-1">{p.phone ?? ""}</td>
              <td className="border px-2 py-1">{p.breakfast ? "Y" : ""}</td>
              <td className="border px-2 py-1">{p.notes ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 text-xs text-slate-500 print:hidden">
        Press Ctrl/Cmd+P to print this page.
      </div>
    </div>
  );
}
