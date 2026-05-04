"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import clsx from "clsx";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/trips", label: "Trips" },
  { href: "/bookings", label: "Bookings" },
  { href: "/passengers", label: "Passengers" },
  { href: "/reports", label: "Reports" },
];

export function Sidebar({ userEmail }: { userEmail?: string | null }) {
  const pathname = usePathname();

  return (
    <aside className="md:w-60 md:min-h-screen md:flex md:flex-col bg-white border-r border-slate-200">
      <div className="px-4 py-4 border-b border-slate-200">
        <Link href="/dashboard" className="block">
          <div className="font-semibold text-brand-700">Mountain Rangers</div>
          <div className="text-xs text-slate-500">Admin</div>
        </Link>
      </div>
      <nav className="flex md:flex-col flex-row gap-1 p-2 overflow-x-auto">
        {NAV.map((item) => {
          const active =
            pathname === item.href || pathname?.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap",
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-700 hover:bg-slate-100"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden md:block mt-auto p-3 border-t border-slate-200 text-xs text-slate-500">
        <div className="truncate mb-2">{userEmail ?? ""}</div>
        <button
          className="btn-secondary w-full text-xs py-1"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
