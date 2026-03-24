"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  isActive: (pathname: string) => boolean;
};

function IconDashboard() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 13.5C4 12.1193 5.11929 11 6.5 11H7.5C8.88071 11 10 12.1193 10 13.5V18.5C10 19.8807 8.88071 21 7.5 21H6.5C5.11929 21 4 19.8807 4 18.5V13.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M14 5.5C14 4.11929 15.1193 3 16.5 3H17.5C18.8807 3 20 4.11929 20 5.5V18.5C20 19.8807 18.8807 21 17.5 21H16.5C15.1193 21 14 19.8807 14 18.5V5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M4 5.5C4 4.11929 5.11929 3 6.5 3H7.5C8.88071 3 10 4.11929 10 5.5V7C10 8.38071 8.88071 9.5 7.5 9.5H6.5C5.11929 9.5 4 8.38071 4 7V5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function IconClients() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M16 21V20C16 18.8954 15.1046 18 14 18H6C4.89543 18 4 18.8954 4 20V21"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M10 14C12.2091 14 14 12.2091 14 10C14 7.79086 12.2091 6 10 6C7.79086 6 6 7.79086 6 10C6 12.2091 7.79086 14 10 14Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M20 21V19.5C20 18.3954 19.1046 17.5 18 17.5H16.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M17 3.5C18.6569 3.5 20 4.84315 20 6.5C20 8.15685 18.6569 9.5 17 9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconToday() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 3V6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M16 3V6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="4" y="5" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4 9.5H20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="14.5" r="2.5" fill="currentColor" />
    </svg>
  );
}

function IconRisk() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 9v4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="17" r="1" fill="currentColor" />
    </svg>
  );
}

function IconSchede() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 8H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 12H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 16H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = useMemo<NavItem[]>(
    () => [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: <IconDashboard />,
        isActive: (p) => p === "/dashboard",
      },
      {
        href: "/clients",
        label: "Clienti",
        icon: <IconClients />,
        isActive: (p) => p === "/clients" || p.startsWith("/clients/"),
      },
      {
        href: "/clienti-a-rischio",
        label: "Clienti a rischio",
        icon: <IconRisk />,
        isActive: (p) => p === "/clienti-a-rischio",
      },
      {
        href: "/agenda",
        label: "Agenda",
        icon: <IconToday />,
        isActive: (p) => p === "/agenda" || p === "/today",
      },
      {
        href: "/schede",
        label: "Schede",
        icon: <IconSchede />,
        isActive: (p) => p === "/schede",
      },
    ],
    []
  );

  const linkClass = (active: boolean) =>
    [
      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
      "hover:bg-[#FFF3EF]",
      active
        ? "bg-[#FFF3EF] text-[#FF5722]"
        : "text-zinc-700",
    ].join(" ");

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 border-b border-border bg-surface/95 backdrop-blur">
        <div className="h-full px-4 flex items-center justify-between">
          <span className="font-bold tracking-tight">FitManagers</span>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center justify-center rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-zinc-800 shadow-sm"
            aria-label="Apri menu"
          >
            Menu
          </button>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-72 lg:w-80 shrink-0 p-4">
        <nav className="h-[calc(100vh-2rem)] sticky top-4 w-full rounded-2xl border border-border bg-white px-4 py-5 flex flex-col shadow-[0_8px_30px_rgba(17,24,39,0.06)]">
          <div className="px-2 pb-5 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5722] text-white font-bold">
                F
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight">FitManagers</div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Premium Coach Workspace
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 mt-5">
            <div className="px-2 mb-2 text-[11px] uppercase tracking-[0.08em] text-zinc-400 font-semibold">
              Menu
            </div>
            <ul className="space-y-1">
              {items.map((item) => {
                const active = item.isActive(pathname);
                return (
                  <li key={item.href}>
                    <Link href={item.href} className={linkClass(active)}>
                      <span
                        className={active ? "text-[#FF5722]" : "text-zinc-500"}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="px-2 pt-4 border-t border-border">
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/80 p-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Beta
                </span>
                <span className="text-xs font-semibold text-zinc-800">
                  Versione demo
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                Questa build non rappresenta il prodotto commerciale standard:
                funzionalità e dati sono solo a scopo di anteprima.
              </p>
            </div>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="mt-3 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Esci
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen ? (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/20"
            aria-label="Chiudi menu"
          />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white border-r border-border shadow-xl overflow-auto">
            <div className="px-4 py-4">
              <div className="text-lg font-bold tracking-tight">FitManagers</div>
              <div className="text-xs text-zinc-500 mt-1">Navigazione</div>
            </div>

            <nav className="px-4 pb-4">
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = item.isActive(pathname);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={linkClass(active)}
                      >
                        <span className="text-zinc-900 dark:text-zinc-100">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 rounded-xl border border-amber-200/90 bg-amber-50/80 p-3">
                <span className="inline-flex rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Beta
                </span>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                  Versione demo — non il prodotto standard.
                </p>
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}

