import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, formatDateShort, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const [
    upcomingTrips,
    bookingsThisWeek,
    nextTrip,
    unpaidCount,
    revenueAgg,
    paidAgg,
    expectedAgg,
    recentBookings,
  ] = await Promise.all([
    prisma.trip.count({ where: { date: { gte: now }, status: { in: ["DRAFT", "OPEN", "FULL"] } } }),
    prisma.booking.count({ where: { createdAt: { gte: startOfWeek } } }),
    prisma.trip.findFirst({
      where: { date: { gte: now }, status: { in: ["DRAFT", "OPEN", "FULL"] } },
      orderBy: { date: "asc" },
      include: {
        _count: { select: { passengers: true } },
        passengers: { select: { breakfast: true } },
      },
    }),
    prisma.booking.count({ where: { paymentStatus: { in: ["UNPAID", "PARTIAL"] } } }),
    prisma.booking.aggregate({ _sum: { amountPaid: true } }),
    prisma.booking.aggregate({
      _sum: { amountPaid: true },
      where: { trip: { date: { gte: startOfWeek } } },
    }),
    prisma.booking.aggregate({
      _sum: { totalAmount: true },
      where: { trip: { date: { gte: startOfWeek } } },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        trip: { select: { title: true, date: true, id: true } },
        customer: { select: { fullName: true, phone: true } },
      },
    }),
  ]);

  const allTimeCollected = revenueAgg._sum.amountPaid ?? 0;
  const weekExpected = expectedAgg._sum.totalAmount ?? 0;
  const weekCollected = paidAgg._sum.amountPaid ?? 0;
  const nextTripBreakfast = nextTrip?.passengers.filter((p) => p.breakfast).length ?? 0;
  const nextTripSeatsLeft = nextTrip ? Math.max(0, nextTrip.capacity - nextTrip._count.passengers) : 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick view of your operations." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card label="Upcoming trips" value={upcomingTrips} href="/trips" />
        <Card label="Bookings this week" value={bookingsThisWeek} href="/bookings" />
        <Card label="Unpaid bookings" value={unpaidCount} href="/bookings?paid=unpaid" />
        <Card label="All-time collected" value={formatMoney(allTimeCollected)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Recent bookings</h2>
            <Link href="/bookings" className="text-sm text-brand-700 hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Trip</th>
                  <th>Contact</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-slate-500 py-6">No bookings yet.</td></tr>
                )}
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="font-mono text-xs">
                      <Link href={`/bookings/${b.id}`} className="text-brand-700 hover:underline">
                        {b.bookingNumber}
                      </Link>
                    </td>
                    <td>{b.trip.title}</td>
                    <td>
                      <div className="font-medium">{b.customer.fullName}</div>
                      <div className="text-xs text-slate-500">{b.customer.phone}</div>
                    </td>
                    <td>{formatMoney(b.totalAmount)}</td>
                    <td>{formatMoney(b.amountPaid)}</td>
                    <td><StatusBadge status={b.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="font-semibold mb-2">Next trip</h2>
            {nextTrip ? (
              <div className="space-y-1 text-sm">
                <div className="font-semibold text-base">
                  <Link href={`/trips/${nextTrip.id}`} className="text-brand-700 hover:underline">
                    {nextTrip.title}
                  </Link>
                </div>
                <div className="text-slate-500">{nextTrip.destination}</div>
                <div>{formatDate(nextTrip.date)}</div>
                <div className="pt-2">
                  Seats: <span className="font-medium">{nextTrip._count.passengers}/{nextTrip.capacity}</span>
                  <span className="text-slate-500"> · {nextTripSeatsLeft} left</span>
                </div>
                <div>Breakfasts: <span className="font-medium">{nextTripBreakfast}</span></div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No upcoming trip scheduled.</p>
            )}
          </section>

          <section className="card p-4">
            <h2 className="font-semibold mb-2">This week</h2>
            <dl className="text-sm space-y-1">
              <div className="flex justify-between"><dt className="text-slate-500">Expected</dt><dd>{formatMoney(weekExpected)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Collected</dt><dd>{formatMoney(weekCollected)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Outstanding</dt><dd>{formatMoney(Math.max(0, weekExpected - weekCollected))}</dd></div>
            </dl>
            <div className="text-xs text-slate-400 mt-2">
              Since {formatDateShort(startOfWeek)}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}

function Card({ label, value, href }: { label: string; value: React.ReactNode; href?: string }) {
  const inner = (
    <div className="card p-4 hover:shadow transition">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
