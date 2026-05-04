"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { derivePaymentStatus } from "@/lib/booking";
import { generateBookingNumber, normalizePhone } from "@/lib/format";
import type {
  BookingSource,
  BookingStatus,
  PaymentMethod,
  AttendanceStatus,
} from "@prisma/client";

async function requireSession() {
  const s = await getServerSession(authOptions);
  if (!s) throw new Error("Unauthorized");
  return s;
}

export type NewBookingInput = {
  tripId: string;
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  source: BookingSource;
  notes?: string;
  passengers: {
    fullName: string;
    phone?: string;
    breakfast: boolean;
    seatNumber?: number | null;
  }[];
  bookingStatus: BookingStatus;
  initialPayment?: {
    amount: number;
    method: PaymentMethod;
    note?: string;
  };
};

export async function createBooking(input: NewBookingInput) {
  await requireSession();

  if (input.passengers.length === 0) throw new Error("Add at least one passenger.");

  const trip = await prisma.trip.findUnique({
    where: { id: input.tripId },
    include: { _count: { select: { passengers: true } } },
  });
  if (!trip) throw new Error("Trip not found");
  const seatsLeft = trip.capacity - trip._count.passengers;
  if (input.passengers.length > seatsLeft) {
    throw new Error(`Only ${seatsLeft} seats left on this trip.`);
  }

  const phone = normalizePhone(input.contactPhone);
  if (!phone) throw new Error("Phone number is required.");

  const customer = await prisma.customer.upsert({
    where: { phone },
    update: {
      fullName: input.contactName.trim(),
      email: input.contactEmail?.trim() || null,
    },
    create: {
      phone,
      fullName: input.contactName.trim(),
      email: input.contactEmail?.trim() || null,
    },
  });

  const totalAmount =
    input.passengers.length * trip.pricePerPerson +
    input.passengers.filter((p) => p.breakfast).length * trip.breakfastPrice;

  const initialPaid = input.initialPayment?.amount
    ? Math.max(0, input.initialPayment.amount)
    : 0;

  const bookingNumber = generateBookingNumber();
  const paymentStatus = derivePaymentStatus(totalAmount, initialPaid);

  const created = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.create({
      data: {
        bookingNumber,
        tripId: trip.id,
        customerId: customer.id,
        passengerCount: input.passengers.length,
        totalAmount,
        amountPaid: initialPaid,
        paymentStatus,
        bookingStatus: input.bookingStatus,
        source: input.source,
        notes: input.notes?.trim() || null,
      },
    });

    for (const p of input.passengers) {
      await tx.passenger.create({
        data: {
          bookingId: booking.id,
          tripId: trip.id,
          fullName: p.fullName.trim(),
          phone: p.phone ? normalizePhone(p.phone) : null,
          breakfast: !!p.breakfast,
          seatNumber: p.seatNumber ?? null,
        },
      });
    }

    if (input.initialPayment && input.initialPayment.amount > 0) {
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          amount: input.initialPayment.amount,
          method: input.initialPayment.method,
          note: input.initialPayment.note?.trim() || null,
        },
      });
    }

    return booking;
  });

  revalidatePath("/bookings");
  revalidatePath(`/trips/${trip.id}`);
  revalidatePath("/dashboard");
  return { id: created.id };
}

export async function recordPayment(
  bookingId: string,
  amount: number,
  method: PaymentMethod,
  note?: string
) {
  await requireSession();
  if (amount <= 0) throw new Error("Amount must be greater than zero.");

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("Booking not found");

  const newPaid = booking.amountPaid + amount;
  const paymentStatus = derivePaymentStatus(booking.totalAmount, newPaid);

  await prisma.$transaction([
    prisma.payment.create({
      data: { bookingId, amount, method, note: note?.trim() || null },
    }),
    prisma.booking.update({
      where: { id: bookingId },
      data: { amountPaid: newPaid, paymentStatus },
    }),
  ]);

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/bookings");
  revalidatePath(`/trips/${booking.tripId}`);
  revalidatePath("/dashboard");
}

export async function markBookingPaid(bookingId: string, method: PaymentMethod) {
  await requireSession();
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("Booking not found");
  const remaining = booking.totalAmount - booking.amountPaid;
  if (remaining <= 0) return;
  await recordPayment(bookingId, remaining, method, "Marked as paid");
}

export async function updateBookingStatus(bookingId: string, status: BookingStatus) {
  await requireSession();
  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: { bookingStatus: status },
  });
  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/bookings");
  revalidatePath(`/trips/${booking.tripId}`);
}

export async function cancelBooking(bookingId: string) {
  await updateBookingStatus(bookingId, "CANCELLED");
}

export async function deleteBooking(bookingId: string) {
  await requireSession();
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return;
  await prisma.booking.delete({ where: { id: bookingId } });
  revalidatePath("/bookings");
  revalidatePath(`/trips/${booking.tripId}`);
  revalidatePath("/dashboard");
}

export async function assignSeat(passengerId: string, seatNumber: number | null) {
  await requireSession();
  const p = await prisma.passenger.findUnique({ where: { id: passengerId } });
  if (!p) throw new Error("Passenger not found");

  if (seatNumber !== null) {
    const trip = await prisma.trip.findUnique({ where: { id: p.tripId } });
    if (!trip) throw new Error("Trip not found");
    if (seatNumber < 1 || seatNumber > trip.capacity) {
      throw new Error(`Seat must be between 1 and ${trip.capacity}.`);
    }
    const conflict = await prisma.passenger.findFirst({
      where: { tripId: p.tripId, seatNumber, NOT: { id: passengerId } },
    });
    if (conflict) throw new Error(`Seat ${seatNumber} is already taken by ${conflict.fullName}.`);
  }

  await prisma.passenger.update({
    where: { id: passengerId },
    data: { seatNumber },
  });

  revalidatePath(`/bookings/${p.bookingId}`);
  revalidatePath(`/trips/${p.tripId}`);
}

export async function updatePassenger(
  passengerId: string,
  data: {
    fullName?: string;
    phone?: string | null;
    breakfast?: boolean;
    attendanceStatus?: AttendanceStatus;
    notes?: string | null;
  }
) {
  await requireSession();
  const p = await prisma.passenger.findUnique({ where: { id: passengerId } });
  if (!p) throw new Error("Passenger not found");

  await prisma.passenger.update({
    where: { id: passengerId },
    data: {
      fullName: data.fullName?.trim(),
      phone: data.phone === undefined ? undefined : (data.phone ? normalizePhone(data.phone) : null),
      breakfast: data.breakfast,
      attendanceStatus: data.attendanceStatus,
      notes: data.notes === undefined ? undefined : (data.notes?.trim() || null),
    },
  });

  // Recalculate booking total to reflect breakfast changes
  if (data.breakfast !== undefined) {
    const trip = await prisma.trip.findUnique({ where: { id: p.tripId } });
    const passengers = await prisma.passenger.findMany({ where: { bookingId: p.bookingId } });
    const breakfastCount = passengers.filter((x) => x.breakfast).length;
    const newTotal = (trip?.pricePerPerson ?? 0) * passengers.length + (trip?.breakfastPrice ?? 0) * breakfastCount;
    const booking = await prisma.booking.findUnique({ where: { id: p.bookingId } });
    if (booking) {
      const status = derivePaymentStatus(newTotal, booking.amountPaid);
      await prisma.booking.update({
        where: { id: p.bookingId },
        data: { totalAmount: newTotal, paymentStatus: status },
      });
    }
  }

  revalidatePath(`/bookings/${p.bookingId}`);
  revalidatePath(`/trips/${p.tripId}`);
}
