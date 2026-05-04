import clsx from "clsx";

export type SeatAssignment = {
  seatNumber: number;
  passengerName: string;
};

export function SeatMap({
  capacity,
  assignments,
}: {
  capacity: number;
  assignments: SeatAssignment[];
}) {
  const taken = new Map(assignments.map((a) => [a.seatNumber, a.passengerName]));
  const seats = Array.from({ length: capacity }, (_, i) => i + 1);

  return (
    <div>
      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
        {seats.map((n) => {
          const name = taken.get(n);
          const isTaken = !!name;
          return (
            <div
              key={n}
              title={name ?? `Seat ${n} (free)`}
              className={clsx(
                "rounded border text-center px-1 py-2 text-xs",
                isTaken
                  ? "bg-brand-50 border-brand-500 text-brand-800"
                  : "bg-white border-slate-200 text-slate-500"
              )}
            >
              <div className="font-semibold">#{n}</div>
              <div className="truncate">{isTaken ? name : "Free"}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 text-xs text-slate-500 flex gap-4">
        <span><span className="inline-block w-3 h-3 align-middle bg-brand-50 border border-brand-500 mr-1" /> Taken</span>
        <span><span className="inline-block w-3 h-3 align-middle bg-white border border-slate-200 mr-1" /> Free</span>
      </div>
    </div>
  );
}
