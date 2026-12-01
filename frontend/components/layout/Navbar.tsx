"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, logout } from "@/lib/api";
import { buildLoginHref, buildRegisterHref } from "@/lib/helpers/navigation";
import {
  CloseIcon,
  LogOutIcon,
  MenuIcon,
  PlusIcon,
  TicketIcon,
} from "@/components/ui/Icons";

export const AUTH_CHANGED_EVENT = "openfest-auth-changed";

export function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);

  const mobileOpen = openMenuPath === pathname;

  useEffect(() => {
    let active = true;

    async function syncUser() {
      try {
        const user = await getCurrentUser();
        if (active) {
          setUserEmail(user?.email ?? null);
        }
      } catch {
        if (active) {
          setUserEmail(null);
        }
      } finally {
        if (active) {
          setAuthResolved(true);
        }
      }
    }

    void syncUser();

    const onAuthChange = () => {
      void syncUser();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuPath(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      setUserEmail(null);
      setOpenMenuPath(null);
      notifyAuthChanged();
      const isProtectedRoute =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/my-tickets") ||
        pathname.startsWith("/events/create");
      if (isProtectedRoute) {
        router.replace("/login");
      }
      router.refresh();
    } catch {
      setIsLoggingOut(false);
    } finally {
      setIsLoggingOut(false);
    }
  }

  const returnTarget = pathname.startsWith("/events/") && pathname !== "/events/create"
    ? pathname
    : null;
  const signInHref = buildLoginHref(returnTarget);
  const registerHref = buildRegisterHref(returnTarget);

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "U";

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#EAE5DE]">
      <div className="h-16 max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between gap-4">
        {/* Left Brand + Primary Nav */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="font-pacifico text-[1.75rem] tracking-tight leading-none text-[#1D1B18] hover:opacity-85 transition-opacity select-none flex items-center gap-1.5"
          >
            <span>OpenFest</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/events"
              className={`text-sm font-semibold pb-0.5 transition-colors ${
                isActive("/events") && pathname !== "/events/create"
                  ? "text-[#0038C4] border-b-2 border-[#0038C4]"
                  : "text-[#444655] hover:text-[#1D1B18]"
              }`}
            >
              Explore Events
            </Link>

            {authResolved && userEmail && (
              <>
                <Link
                  href="/my-tickets"
                  className={`text-sm font-semibold pb-0.5 transition-colors ${
                    isActive("/my-tickets")
                      ? "text-[#0038C4] border-b-2 border-[#0038C4]"
                      : "text-[#444655] hover:text-[#1D1B18]"
                  }`}
                >
                  My Tickets
                </Link>
                <Link
                  href="/dashboard"
                  className={`text-sm font-semibold pb-0.5 transition-colors ${
                    isActive("/dashboard")
                      ? "text-[#0038C4] border-b-2 border-[#0038C4]"
                      : "text-[#444655] hover:text-[#1D1B18]"
                  }`}
                >
                  Dashboard
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Right Controls (Desktop) */}
        <div className="hidden md:flex items-center gap-2.5">
          {!authResolved ? (
            <div className="h-9 w-40 rounded-full bg-[#F3EDE7] animate-pulse" />
          ) : userEmail ? (
            <>
              <Link
                href="/events/create"
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border font-semibold text-sm transition-all ${
                  pathname === "/events/create"
                    ? "border-[#0038C4] bg-[#0038C4]/5 text-[#0038C4]"
                    : "border-[#D5CEC4] text-[#1D1B18] hover:bg-[#F2ECE1]"
                }`}
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Create Event</span>
              </Link>

              <Link
                href="/my-tickets"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#EAE5DE] bg-white text-xs font-mono font-medium text-[#444655] hover:text-[#1D1B18] hover:border-[#D5CEC4] transition-all"
                title={userEmail}
              >
                <span className="w-5 h-5 rounded-full bg-[#1D1B18] text-white flex items-center justify-center text-[10px] font-bold">
                  {userInitial}
                </span>
                <span className="max-w-[150px] truncate">{userEmail}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-semibold text-xs hover:bg-[#FEE2E2] transition-colors disabled:opacity-50"
              >
                <LogOutIcon className="w-3.5 h-3.5" />
                <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href={signInHref}
                className="px-5 py-2 rounded-full border border-[#D5CEC4] font-semibold text-sm text-[#1D1B18] hover:bg-[#F2ECE1] transition-all"
              >
                Sign In
              </Link>
              <Link
                href={registerHref}
                className="px-5 py-2 rounded-full bg-[#1D1B18] text-[#FAF8F5] font-semibold text-sm hover:bg-[#0038C4] shadow-sm transition-all"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() =>
            setOpenMenuPath((prev) => (prev === pathname ? null : pathname))
          }
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden p-2 rounded-full border border-[#EAE5DE] bg-white text-[#1D1B18] hover:bg-[#F3EDE7] transition-colors"
        >
          {mobileOpen ? (
            <CloseIcon className="w-5 h-5" />
          ) : (
            <MenuIcon className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#EAE5DE] bg-[#FAF8F5] px-6 py-4 space-y-3 shadow-lg">
          <Link
            href="/events"
            onClick={() => setOpenMenuPath(null)}
            className="block py-2 text-sm font-semibold text-[#1D1B18] hover:text-[#0038C4]"
          >
            Explore Events
          </Link>

          {authResolved && userEmail ? (
            <>
              <Link
                href="/my-tickets"
                onClick={() => setOpenMenuPath(null)}
                className="flex items-center gap-2 py-2 text-sm font-semibold text-[#1D1B18] hover:text-[#0038C4]"
              >
                <TicketIcon className="w-4 h-4" />
                <span>My Tickets</span>
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setOpenMenuPath(null)}
                className="block py-2 text-sm font-semibold text-[#1D1B18] hover:text-[#0038C4]"
              >
                Dashboard
              </Link>
              <Link
                href="/events/create"
                onClick={() => setOpenMenuPath(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1B18] text-white text-sm font-semibold"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Create Event</span>
              </Link>
              <div className="pt-3 border-t border-[#EAE5DE] flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-[#444655] truncate">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="px-4 py-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold"
                >
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2 flex items-center gap-3">
              <Link
                href={signInHref}
                onClick={() => setOpenMenuPath(null)}
                className="flex-1 text-center px-4 py-2.5 rounded-full border border-[#D5CEC4] font-semibold text-sm text-[#1D1B18]"
              >
                Sign In
              </Link>
              <Link
                href={registerHref}
                onClick={() => setOpenMenuPath(null)}
                className="flex-1 text-center px-4 py-2.5 rounded-full bg-[#1D1B18] text-white font-semibold text-sm"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
