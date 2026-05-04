import { PageHeader } from "@/components/PageHeader";
import { TripForm } from "@/components/trips/TripForm";

export default function NewTripPage() {
  return (
    <>
      <PageHeader title="New trip" subtitle="Add a new trip to the calendar." />
      <TripForm mode="create" />
    </>
  );
}
