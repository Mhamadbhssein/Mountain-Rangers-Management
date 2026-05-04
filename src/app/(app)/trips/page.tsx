import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateShort, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const trips = await prisma.trip.findMany({
    orderBy: { date: "desc" },
    include: {
      _count: { select: { bookings: true, passengers: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Trips"
        subtitle="Plan, publish and manage every trip."
        actions={
          <Link href="/trips/new" className="btn-primary">
            + New trip
          </Link>
        }
      />

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Destination</th>
              <th>Status</th>
              <th>Seats</th>
              <th>Price</th>
              <th>Bookings</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {trips.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-8">
                  No trips yet. Create your first one.
                </td>
              </tr>
            )}
            {trips.map((trip) => {
              const seatsUsed = trip._count.passengers;
              return (
                <tr key={trip.id}>
                  <td>{formatDateShort(trip.date)}</td>
                  <td className="font-medium">
                    <Link href={`/trips/${trip.id}`} className="text-brand-700 hover:underline">
                      {trip.title}
                    </Link>
                  </td>
                  <td>{trip.destination}</td>
                  <td><StatusBadge status={trip.status} /></td>
                  <td>{seatsUsed} / {trip.capacity}</td>
                  <td>{formatMoney(trip.pricePerPerson)}</td>
                  <td>{trip._count.bookings}</td>
                  <td className="text-right">
                    <Link href={`/trips/${trip.id}`} className="text-sm text-brand-700 hover:underline mr-3">
                      View
                    </Link>
                    <Link href={`/trips/${trip.id}/edit`} className="text-sm text-slate-600 hover:underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
