import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="md:flex md:min-h-screen">
      <Sidebar userEmail={session.user?.email} />
      <main className="flex-1 min-w-0">
        <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
