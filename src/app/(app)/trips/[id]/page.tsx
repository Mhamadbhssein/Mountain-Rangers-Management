import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { SeatMap } from "@/components/SeatMap";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TripDetailPage({ params }: { params: { id: string } }) {
  const trip = await prisma.trip.findUnique({
    where: { id: params.id },
    include: {
      passengers: {
        select: { id: true, fullName: true, seatNumber: true, breakfast: true },
        orderBy: { seatNumber: "asc" },
      },
      bookings: {
        include: {
          customer: { select: { fullName: true, phone: true } },
          _count: { select: { passengers: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!trip) notFound();

  const seatsTaken = trip.passengers.filter((p) => p.seatNumber !== null).length;
  const seatsLeft = Math.max(0, trip.capacity - trip.passengers.length);

  const breakfastCount = trip.passengers.filter((p) => p.breakfast).length;

  const totalRevenue = trip.bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const collected = trip.bookings.reduce((sum, b) => sum + b.amountPaid, 0);
  const outstanding = Math.max(0, totalRevenue - collected);

  const seatAssignments = trip.passengers
    .filter((p): p is typeof p & { seatNumber: number } => p.seatNumber !== null)
    .map((p) => ({ seatNumber: p.seatNumber, passengerName: p.fullName }));

  return (
    <>
      <PageHeader
        title={trip.title}
        subtitle={`${trip.destination} · ${formatDate(trip.date)}`}
        actions={
          <>
            <Link href={`/bookings/new?tripId=${trip.id}`} className="btn-primary">
              + New booking
            </Link>
            <Link href={`/trips/${trip.id}/edit`} className="btn-secondary">
              Edit trip
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Status" value={<StatusBadge status={trip.status} />} />
        <Stat label="Seats" value={`${trip.passengers.length} / ${trip.capacity}`} sub={`${seatsLeft} left`} />
        <Stat label="Breakfasts" value={breakfastCount} />
        <Stat label="Revenue" value={formatMoney(totalRevenue)} sub={`Collected ${formatMoney(collected)}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Bookings</h2>
              <span className="text-xs text-slate-500">{trip.bookings.length} total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Contact</th>
                    <th>Pax</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {trip.bookings.length === 0 && (
                    <tr><td colSpan={8} className="text-center text-slate-500 py-6">No bookings yet.</td></tr>
                  )}
                  {trip.bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono text-xs">{b.bookingNumber}</td>
                      <td>
                        <div className="font-medium">{b.customer.fullName}</div>
                        <div className="text-xs text-slate-500">{b.customer.phone}</div>
                      </td>
                      <td>{b._count.passengers}</td>
                      <td>{formatMoney(b.totalAmount)}</td>
                      <td>{formatMoney(b.amountPaid)}</td>
                      <td><StatusBadge status={b.paymentStatus} /></td>
                      <td><StatusBadge status={b.bookingStatus} /></td>
                      <td className="text-right">
                        <Link href={`/bookings/${b.id}`} className="text-sm text-brand-700 hover:underline">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Seat map</h2>
              <span className="text-xs text-slate-500">{seatsTaken} assigned · {seatsLeft} free</span>
            </div>
            <SeatMap capacity={trip.capacity} assignments={seatAssignments} />
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="font-semibold mb-3">Trip details</h2>
            <dl className="text-sm space-y-2">
              <Row label="Date" value={formatDate(trip.date)} />
              <Row label="Departure" value={trip.departureTime ?? "—"} />
              <Row label="Return" value={trip.returnTime ?? "—"} />
              <Row label="Meeting point" value={trip.meetingPoint ?? "—"} />
              <Row label="Capacity" value={String(trip.capacity)} />
              <Row label="Price" value={formatMoney(trip.pricePerPerson)} />
              <Row
                label="Breakfast"
                value={
                  trip.breakfastEnabled
                    ? `Yes · ${formatMoney(trip.breakfastPrice)}`
                    : "No"
                }
              />
              <Row label="Outstanding" value={formatMoney(outstanding)} />
            </dl>
          </section>

          {trip.description && (
            <section className="card p-4">
              <h2 className="font-semibold mb-2">Description</h2>
              <p className="text-sm whitespace-pre-wrap">{trip.description}</p>
            </section>
          )}
          {trip.notes && (
            <section className="card p-4">
              <h2 className="font-semibold mb-2">Internal notes</h2>
              <p className="text-sm whitespace-pre-wrap text-slate-700">{trip.notes}</p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-slate-800 text-right">{value}</dd>
    </div>
  );
}
