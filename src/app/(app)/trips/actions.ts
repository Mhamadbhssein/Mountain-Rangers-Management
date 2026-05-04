"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { TripFormValues } from "@/components/trips/TripForm";
import type { TripStatus } from "@prisma/client";

async function requireSession() {
  const s = await getServerSession(authOptions);
  if (!s) throw new Error("Unauthorized");
  return s;
}

export async function createTrip(values: TripFormValues) {
  await requireSession();
  const trip = await prisma.trip.create({
    data: toData(values),
  });
  revalidatePath("/trips");
  revalidatePath("/dashboard");
  return { id: trip.id };
}

export async function updateTrip(id: string, values: TripFormValues) {
  await requireSession();
  await prisma.trip.update({
    where: { id },
    data: toData(values),
  });
  revalidatePath("/trips");
  revalidatePath(`/trips/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteTrip(id: string) {
  await requireSession();
  await prisma.trip.delete({ where: { id } });
  revalidatePath("/trips");
  revalidatePath("/dashboard");
}

function toData(v: TripFormValues) {
  return {
    title: v.title.trim(),
    destination: v.destination.trim(),
    date: new Date(v.date),
    departureTime: v.departureTime || null,
    returnTime: v.returnTime || null,
    meetingPoint: v.meetingPoint.trim() || null,
    capacity: Math.max(1, Number(v.capacity)),
    pricePerPerson: Math.max(0, Number(v.pricePerPerson)),
    breakfastEnabled: !!v.breakfastEnabled,
    breakfastPrice: v.breakfastEnabled ? Math.max(0, Number(v.breakfastPrice)) : 0,
    status: v.status as TripStatus,
    description: v.description.trim() || null,
    notes: v.notes.trim() || null,
  };
}
