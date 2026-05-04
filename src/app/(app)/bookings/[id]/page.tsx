import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, formatMoney } from "@/lib/format";
import { BookingActions } from "@/components/bookings/BookingActions";
import { PassengerRow } from "@/components/bookings/PassengerRow";
import { RecordPaymentForm } from "@/components/bookings/RecordPaymentForm";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({ params }: { params: { id: string } }) {
  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: {
      trip: true,
      customer: true,
      passengers: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { date: "desc" } },
    },
  });
  if (!booking) notFound();

  const remaining = Math.max(0, booking.totalAmount - booking.amountPaid);

  return (
    <>
      <PageHeader
        title={`Booking ${booking.bookingNumber}`}
        subtitle={`${booking.trip.title} · ${formatDate(booking.trip.date)}`}
        actions={
          <BookingActions
            bookingId={booking.id}
            currentStatus={booking.bookingStatus}
            paymentStatus={booking.paymentStatus}
            customerPhone={booking.customer.phone}
            tripTitle={booking.trip.title}
            tripDate={booking.trip.date.toISOString()}
            meetingPoint={booking.trip.meetingPoint ?? ""}
          />
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Total" value={formatMoney(booking.totalAmount)} />
        <Stat label="Paid" value={formatMoney(booking.amountPaid)} sub={<StatusBadge status={booking.paymentStatus} />} />
        <Stat label="Remaining" value={formatMoney(remaining)} />
        <Stat label="Status" value={<StatusBadge status={booking.bookingStatus} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Passengers</h2>
              <span className="text-xs text-slate-500">{booking.passengers.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Breakfast</th>
                    <th>Seat</th>
                    <th>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.passengers.map((p) => (
                    <PassengerRow
                      key={p.id}
                      passenger={{
                        id: p.id,
                        fullName: p.fullName,
                        phone: p.phone ?? "",
                        breakfast: p.breakfast,
                        seatNumber: p.seatNumber,
                        attendanceStatus: p.attendanceStatus,
                      }}
                      capacity={booking.trip.capacity}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold mb-3">Payments</h2>
            <RecordPaymentForm bookingId={booking.id} remaining={remaining} />
            <div className="overflow-x-auto mt-4">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.payments.length === 0 && (
                    <tr><td colSpan={4} className="text-center text-slate-500 py-4">No payments recorded.</td></tr>
                  )}
                  {booking.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{formatDate(p.date)}</td>
                      <td className="font-medium">{formatMoney(p.amount)}</td>
                      <td>{p.method.replace(/_/g, " ")}</td>
                      <td className="text-slate-600">{p.note ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="font-semibold mb-2">Contact</h2>
            <div className="text-sm">
              <div className="font-medium">{booking.customer.fullName}</div>
              <div className="text-slate-500">{booking.customer.phone}</div>
              {booking.customer.email && <div className="text-slate-500">{booking.customer.email}</div>}
            </div>
          </section>
          <section className="card p-4 text-sm space-y-2">
            <h2 className="font-semibold">Trip</h2>
            <div>
              <Link className="text-brand-700 hover:underline" href={`/trips/${booking.trip.id}`}>
                {booking.trip.title}
              </Link>
            </div>
            <div className="text-slate-500">{booking.trip.destination} · {formatDate(booking.trip.date)}</div>
            {booking.trip.meetingPoint && (
              <div className="text-slate-600">Meeting: {booking.trip.meetingPoint}</div>
            )}
          </section>
          <section className="card p-4 text-sm">
            <h2 className="font-semibold mb-2">Source</h2>
            <div>{booking.source.replace(/_/g, " ")}</div>
            {booking.notes && (
              <div className="mt-3">
                <h3 className="font-medium text-xs text-slate-500 uppercase">Notes</h3>
                <p className="whitespace-pre-wrap">{booking.notes}</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}
