import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateShort, formatMoney } from "@/lib/format";
import type { PaymentStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: { paid?: string; q?: string };
}) {
  const where: Record<string, unknown> = {};

  if (searchParams.paid === "unpaid") where.paymentStatus = { in: ["UNPAID", "PARTIAL"] satisfies PaymentStatus[] };
  if (searchParams.paid === "paid") where.paymentStatus = "PAID";

  if (searchParams.q) {
    const q = searchParams.q.trim();
    where.OR = [
      { customer: { fullName: { contains: q, mode: "insensitive" } } },
      { customer: { phone: { contains: q } } },
      { bookingNumber: { contains: q, mode: "insensitive" } },
    ];
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      trip: { select: { title: true, date: true, id: true } },
      customer: { select: { fullName: true, phone: true } },
      _count: { select: { passengers: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Bookings"
        subtitle="All bookings across all trips."
        actions={
          <Link href="/bookings/new" className="btn-primary">
            + New booking
          </Link>
        }
      />

      <form className="mb-4 flex flex-wrap gap-2 items-end">
        <div>
          <label className="label">Search</label>
          <input
            name="q"
            defaultValue={searchParams.q ?? ""}
            placeholder="Name, phone, booking #"
            className="input min-w-[240px]"
          />
        </div>
        <div>
          <label className="label">Payment</label>
          <select name="paid" defaultValue={searchParams.paid ?? ""} className="input">
            <option value="">All</option>
            <option value="unpaid">Unpaid / Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <button className="btn-secondary" type="submit">Filter</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Trip</th>
              <th>Date</th>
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
            {bookings.length === 0 && (
              <tr><td colSpan={10} className="text-center text-slate-500 py-8">No bookings found.</td></tr>
            )}
            {bookings.map((b) => (
              <tr key={b.id}>
                <td className="font-mono text-xs">{b.bookingNumber}</td>
                <td>
                  <Link href={`/trips/${b.trip.id}`} className="text-brand-700 hover:underline">
                    {b.trip.title}
                  </Link>
                </td>
                <td>{formatDateShort(b.trip.date)}</td>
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
    </>
  );
}
