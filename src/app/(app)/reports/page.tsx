import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateShort, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { tripId?: string };
}) {
  const trips = await prisma.trip.findMany({
    orderBy: { date: "desc" },
    take: 50,
    select: { id: true, title: true, date: true },
  });

  const selectedTripId = searchParams.tripId ?? trips[0]?.id;

  const trip = selectedTripId
    ? await prisma.trip.findUnique({
        where: { id: selectedTripId },
        include: {
          passengers: { orderBy: [{ seatNumber: "asc" }, { fullName: "asc" }] },
          bookings: {
            include: { customer: { select: { fullName: true, phone: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      })
    : null;

  const breakfastCount = trip?.passengers.filter((p) => p.breakfast).length ?? 0;
  const totalRevenue = trip?.bookings.reduce((s, b) => s + b.totalAmount, 0) ?? 0;
  const collected = trip?.bookings.reduce((s, b) => s + b.amountPaid, 0) ?? 0;
  const outstanding = Math.max(0, totalRevenue - collected);
  const unpaidBookings = trip?.bookings.filter((b) => b.paymentStatus !== "PAID") ?? [];

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Per-trip manifest, breakfast count and payment status."
      />

      <form className="mb-6 flex flex-wrap gap-2 items-end">
        <div>
          <label className="label">Trip</label>
          <select name="tripId" defaultValue={selectedTripId ?? ""} className="input min-w-[280px]">
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {formatDateShort(t.date)} — {t.title}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-secondary" type="submit">Show</button>
        {selectedTripId && (
          <Link className="btn-secondary" href={`/reports/print?tripId=${selectedTripId}`} target="_blank">
            Print manifest
          </Link>
        )}
      </form>

      {!trip ? (
        <p className="text-slate-500">No trip selected.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Stat label="Passengers" value={trip.passengers.length} sub={`Capacity ${trip.capacity}`} />
            <Stat label="Breakfasts" value={breakfastCount} />
            <Stat label="Revenue" value={formatMoney(totalRevenue)} />
            <Stat label="Outstanding" value={formatMoney(outstanding)} sub={`Collected ${formatMoney(collected)}`} />
          </div>

          <section className="card p-4 mb-6">
            <h2 className="font-semibold mb-3">Passenger manifest</h2>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Seat</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Breakfast</th>
                    <th>Booking</th>
                  </tr>
                </thead>
                <tbody>
                  {trip.passengers.length === 0 && (
                    <tr><td colSpan={5} className="text-center text-slate-500 py-6">No passengers yet.</td></tr>
                  )}
                  {trip.passengers.map((p) => (
                    <tr key={p.id}>
                      <td>{p.seatNumber ?? "—"}</td>
                      <td className="font-medium">{p.fullName}</td>
                      <td>{p.phone ?? "—"}</td>
                      <td>{p.breakfast ? "Yes" : "No"}</td>
                      <td className="font-mono text-xs">
                        <Link href={`/bookings/${p.bookingId}`} className="text-brand-700 hover:underline">
                          open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold mb-3">Unpaid / partial bookings ({unpaidBookings.length})</h2>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Contact</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Remaining</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {unpaidBookings.length === 0 && (
                    <tr><td colSpan={7} className="text-center text-slate-500 py-4">All bookings paid 🎉</td></tr>
                  )}
                  {unpaidBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono text-xs">{b.bookingNumber}</td>
                      <td>
                        <div className="font-medium">{b.customer.fullName}</div>
                        <div className="text-xs text-slate-500">{b.customer.phone}</div>
                      </td>
                      <td>{formatMoney(b.totalAmount)}</td>
                      <td>{formatMoney(b.amountPaid)}</td>
                      <td className="font-medium">{formatMoney(b.totalAmount - b.amountPaid)}</td>
                      <td><StatusBadge status={b.paymentStatus} /></td>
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
        </>
      )}
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}
