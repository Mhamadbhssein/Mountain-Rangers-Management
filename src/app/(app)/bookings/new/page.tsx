import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { NewBookingForm } from "@/components/bookings/NewBookingForm";

export const dynamic = "force-dynamic";

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: { tripId?: string };
}) {
  const trips = await prisma.trip.findMany({
    where: { status: { in: ["DRAFT", "OPEN", "FULL"] } },
    orderBy: { date: "asc" },
    include: { _count: { select: { passengers: true } } },
  });

  const tripOptions = trips.map((t) => ({
    id: t.id,
    title: t.title,
    destination: t.destination,
    date: t.date.toISOString(),
    capacity: t.capacity,
    seatsTaken: t._count.passengers,
    pricePerPerson: t.pricePerPerson,
    breakfastEnabled: t.breakfastEnabled,
    breakfastPrice: t.breakfastPrice,
  }));

  return (
    <>
      <PageHeader title="New booking" subtitle="Create a booking with passengers." />
      <NewBookingForm trips={tripOptions} initialTripId={searchParams.tripId} />
    </>
  );
}
