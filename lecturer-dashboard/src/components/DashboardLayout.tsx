
import {
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
} from "lucide-react";
import React from "react";
import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { currentUser, logout } from "../lib/api";

interface DashboardLayoutProps {
  title?: string;
  children: React.ReactNode;
}

export default function DashboardLayout({
  title = "Dashboard",
  children,
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = currentUser();

  const navigation = [
    {
      label: "Assignments",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      label: "Settings",
      path: "/settings",
      icon: Settings,
    },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-200">

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]/95 backdrop-blur-xl">

        <div className="mx-auto flex min-h-[72px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          {/* Branding */}
          <button
            onClick={() => navigate("/")}
            className="flex shrink-0 items-center gap-3"
          >
            <img
              src="docusphere-logo.png"
              alt="DocuSphere logo"
              className="h-11 w-11 object-contain"
            />

            <div className="text-left">
              <span className="block text-base font-bold tracking-tight">
                DocuSphere
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Academic Intelligence
              </span>
            </div>
          </button>


          {/* Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => {
              const Icon = item.icon;

              const active =
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.path);

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-500/10 text-indigo-400"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon size={17} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Account */}
          <div className="flex shrink-0 items-center gap-3">

            <div className="hidden text-right sm:block">
              <p className="max-w-[150px] truncate text-sm font-semibold">
                {user?.first_name || user?.username || "User"}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {user?.role || "Account"}
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-bold text-indigo-400">
              {(user?.first_name?.[0] || user?.username?.[0] || "U").toUpperCase()}
            </div>

            <button
              onClick={handleLogout}
              title="Log out"
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--border-primary)] px-3 text-sm text-[var(--text-secondary)] transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Log out</span>
            </button>

          </div>
        </div>

        {/* Mobile navigation */}
        <nav className="flex gap-2 overflow-x-auto border-t border-[var(--border-primary)] px-4 py-2 md:hidden">
          {navigation.map((item) => {
            const Icon = item.icon;

            const active =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-indigo-500/10 text-indigo-400"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
                }`}
              >
                <Icon size={15} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

      </header>

      {/* Page title */}
      {title !== "Dashboard" && (
        <div className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]/50 px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1600px]">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              DocuSphere / {title}
            </p>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px]">
          {children}
        </div>
      </main>

    </div>
  );
}
