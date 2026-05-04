import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PassengersPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = searchParams.q?.trim() ?? "";

  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { fullName: "asc" },
    take: 200,
    include: {
      _count: { select: { bookings: true } },
      bookings: {
        select: { totalAmount: true, amountPaid: true },
      },
    },
  });

  return (
    <>
      <PageHeader
        title="Passengers"
        subtitle="Customer database, built automatically from bookings."
      />

      <form className="mb-4 flex flex-wrap gap-2 items-end">
        <div>
          <label className="label">Search</label>
          <input
            name="q"
            defaultValue={q}
            placeholder="Name or phone"
            className="input min-w-[260px]"
          />
        </div>
        <button className="btn-secondary" type="submit">Search</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Bookings</th>
              <th>Spent</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 && (
              <tr><td colSpan={5} className="text-center text-slate-500 py-8">No customers yet.</td></tr>
            )}
            {customers.map((c) => {
              const spent = c.bookings.reduce((sum, b) => sum + b.amountPaid, 0);
              return (
                <tr key={c.id}>
                  <td className="font-medium">{c.fullName}</td>
                  <td>{c.phone}</td>
                  <td className="text-slate-600">{c.email ?? "—"}</td>
                  <td>{c._count.bookings}</td>
                  <td>{formatMoney(spent)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
