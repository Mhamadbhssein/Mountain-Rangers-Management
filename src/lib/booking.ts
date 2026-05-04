import type { PaymentStatus } from "@prisma/client";

export function derivePaymentStatus(
  totalAmount: number,
  amountPaid: number
): PaymentStatus {
  if (amountPaid <= 0) return "UNPAID";
  if (amountPaid >= totalAmount) return "PAID";
  return "PARTIAL";
}
