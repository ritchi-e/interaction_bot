"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Bug,
  CalendarDays,
  CircleHelp,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PlayCircle,
  Plus,
  Sparkles,
  UserRound,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, type User } from "@/lib/api";
import { formatCredits, readCredits } from "@/lib/credits";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  match?: "exact" | "prefix";
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const NAV: NavSection[] = [
  {
    title: "Overview",
    items: [{ href: "/app", label: "Home", icon: LayoutDashboard, match: "exact" }],
  },
  {
    title: "Build",
    items: [
      { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, match: "prefix" },
      { href: "/app/agents", label: "Agents", icon: Sparkles, match: "prefix" },
      { href: "/app/agents/studio", label: "Agent Studio", icon: Wand2, match: "exact" },
    ],
  },
  {
    title: "Engage",
    items: [
      { href: "/app/leads", label: "Leads", icon: Users, match: "prefix" },
      { href: "/app/appointments", label: "Appointments", icon: CalendarDays, match: "prefix" },
    ],
  },
  {
    title: "Monitor",
    items: [
      { href: "/app/analytics", label: "Analytics", icon: BarChart3, match: "prefix" },
      { href: "/app/calls", label: "Call History", icon: History, match: "prefix" },
      { href: "/app/reports", label: "Reports", icon: FileText, match: "prefix" },
      { href: "/app/debugging", label: "Debugging", icon: Bug, match: "prefix" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/app/billing", label: "Billing", icon: CreditCard, match: "prefix" },
      { href: "/app/usage", label: "Usage", icon: Activity, match: "prefix" },
      { href: "/app/profile", label: "Profile", icon: UserRound, match: "prefix" },
    ],
  },
];

function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-6 w-[27px] items-end gap-[3px]", className)} aria-hidden="true">
      <span className="block h-3.5 w-1.5 rounded-[4px_4px_1px_1px] bg-current opacity-60" />
      <span className="block h-[22px] w-1.5 rounded-[4px_4px_1px_1px] bg-current" />
      <span className="block h-[17px] w-1.5 rounded-[4px_4px_1px_1px] bg-current opacity-75" />
    </span>
  );
}

function isActive(pathname: string, item: NavItem) {
  if (item.match === "exact") return pathname === item.href;
  if (item.href === "/app/agents") {
    return (
      pathname === "/app/agents" ||
      (pathname.startsWith("/app/agents/") && !pathname.startsWith("/app/agents/studio"))
    );
  }
  if (item.href === "/app/campaigns") {
    return pathname === "/app/campaigns" || pathname.startsWith("/app/campaigns/");
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV.map((section) => (
        <div key={section.title}>
          <p className="mb-1.5 px-2.5 font-ui text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/80">
            {section.title}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-ui text-[13px] font-medium tracking-tight transition",
                      active
                        ? "bg-lilac text-ink shadow-[inset_0_0_0_1px_rgba(14,19,23,0.06)]"
                        : "text-ink/65 hover:bg-ink/[0.04] hover:text-ink",
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", active ? "text-ink" : "text-muted group-hover:text-ink")}
                      strokeWidth={1.75}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function HelpMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Help"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink/70 transition hover:border-ink/25 hover:text-ink"
      >
        <CircleHelp className="h-4 w-4" strokeWidth={1.75} />
      </button>
      {open ? (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-52 overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
          <a
            href="https://phonwa.online"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 px-3.5 py-3 font-ui text-sm font-medium text-ink transition hover:bg-paper"
            onClick={() => setOpen(false)}
          >
            <PlayCircle className="h-4 w-4 text-muted" strokeWidth={1.75} />
            Watch demo
          </a>
          <a
            href="https://phonwa.online"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 border-t border-line px-3.5 py-3 font-ui text-sm font-medium text-ink transition hover:bg-paper"
            onClick={() => setOpen(false)}
          >
            <BookOpen className="h-4 w-4 text-muted" strokeWidth={1.75} />
            Documentation
          </a>
        </div>
      ) : null}
    </div>
  );
}

function UserMenu({
  name,
  email,
  onLogout,
}: {
  name?: string;
  email?: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const displayName = (name || "").trim() || email?.split("@")[0] || "Signed in";
  const initial = (displayName || email || "P").slice(0, 1).toUpperCase();

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-paper px-3 py-3 text-left transition hover:border-ink/20"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-ui text-xs font-semibold text-lilac">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-ui text-xs font-semibold text-ink">{displayName}</p>
          <p className="truncate text-[11px] text-muted">{email}</p>
        </div>
      </button>
      {open ? (
        <div className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-30 overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-3 font-ui text-sm font-medium text-ink transition hover:bg-paper"
          >
            <LogOut className="h-4 w-4 text-muted" strokeWidth={1.75} />
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [credits, setCredits] = useState(500);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/");
      return;
    }
    const loadUser = () =>
      api<User>("/api/auth/me/")
        .then(setUser)
        .catch(() => router.replace("/"));
    loadUser();
    window.addEventListener("phonwa-user", loadUser);
    return () => window.removeEventListener("phonwa-user", loadUser);
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const sync = () => setCredits(readCredits());
    sync();
    window.addEventListener("phonwa-credits", sync);
    return () => window.removeEventListener("phonwa-credits", sync);
  }, []);

  const pageTitle = useMemo(() => {
    for (const section of NAV) {
      for (const item of section.items) {
        if (isActive(pathname, item)) return item.label;
      }
    }
    if (pathname.startsWith("/app/calls/")) return "Call detail";
    if (pathname.startsWith("/app/agents/") && pathname !== "/app/agents/studio") return "Agent editor";
    if (pathname.startsWith("/app/campaigns/")) return "Campaign";
    if (pathname.startsWith("/app/onboarding")) return "Agent Studio";
    return "Home";
  }, [pathname]);

  function logout() {
    localStorage.removeItem("token");
    router.replace("/");
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4">
        <Link href="/app" className="inline-flex items-center gap-2.5 text-ink">
          <BrandMark className="-skew-x-[13deg]" />
          <span className="font-ui text-lg font-bold tracking-[-0.08em]">Phonwa</span>
        </Link>
      </div>

      <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />

      <div className="mt-auto border-t border-line p-3">
        <UserMenu name={user?.name} email={user?.email} onLogout={logout} />
      </div>
    </div>
  );

  return (
    <div className="phonwa-app min-h-screen bg-paper text-ink">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-line bg-white lg:block">
          {sidebar}
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-ink/40"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-soft">{sidebar}</aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center border-b border-line bg-paper/90 backdrop-blur-md">
            <div className="flex w-full items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white lg:hidden"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                >
                  {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
                <p className="font-ui text-sm font-semibold tracking-tight text-ink">{pageTitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/app/billing"
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-3 pr-1.5 font-ui text-xs font-semibold text-ink transition hover:border-ink/25"
                >
                  <span className="text-muted">Credits</span>
                  <span className="tabular-nums text-ink">{formatCredits(credits)}</span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-lilac text-ink">
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                </Link>
                <HelpMenu />
              </div>
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
