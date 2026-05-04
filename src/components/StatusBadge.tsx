import clsx from "clsx";

const STYLES: Record<string, string> = {
  // trip
  DRAFT: "bg-slate-100 text-slate-700",
  OPEN: "bg-emerald-100 text-emerald-800",
  FULL: "bg-amber-100 text-amber-800",
  CLOSED: "bg-slate-200 text-slate-700",
  COMPLETED: "bg-indigo-100 text-indigo-800",
  CANCELLED: "bg-red-100 text-red-700",
  // booking
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  WAITLISTED: "bg-blue-100 text-blue-700",
  NO_SHOW: "bg-red-100 text-red-700",
  // payment
  UNPAID: "bg-red-100 text-red-700",
  PARTIAL: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-800",
  REFUNDED: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={clsx("badge", STYLES[status] ?? "bg-slate-100 text-slate-700")}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
