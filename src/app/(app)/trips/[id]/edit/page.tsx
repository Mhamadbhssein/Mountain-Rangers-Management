import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { TripForm } from "@/components/trips/TripForm";

export const dynamic = "force-dynamic";

export default async function EditTripPage({ params }: { params: { id: string } }) {
  const trip = await prisma.trip.findUnique({ where: { id: params.id } });
  if (!trip) notFound();

  return (
    <>
      <PageHeader title={`Edit: ${trip.title}`} />
      <TripForm
        mode="edit"
        trip={{
          id: trip.id,
          title: trip.title,
          destination: trip.destination,
          date: trip.date.toISOString(),
          departureTime: trip.departureTime ?? "",
          returnTime: trip.returnTime ?? "",
          meetingPoint: trip.meetingPoint ?? "",
          capacity: trip.capacity,
          pricePerPerson: trip.pricePerPerson,
          breakfastEnabled: trip.breakfastEnabled,
          breakfastPrice: trip.breakfastPrice,
          status: trip.status,
          description: trip.description ?? "",
          notes: trip.notes ?? "",
        }}
      />
    </>
  );
}
