import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full bg-[#F9F2ED] border-t border-[#EAE5DE] py-10 mt-auto">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
          <Link
            href="/"
            className="font-pacifico text-2xl text-[#1D1B18] tracking-tight hover:opacity-85 transition-opacity"
          >
            OpenFest
          </Link>
          <span className="font-mono text-xs text-[#747687]">
            © 2026 OpenFest.
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-[#444655]">
          <Link
            href="/events"
            className="hover:text-[#0038C4] transition-colors"
          >
            Explore Events
          </Link>
          <Link
            href="/my-tickets"
            className="hover:text-[#0038C4] transition-colors"
          >
            My Tickets
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-[#0038C4] transition-colors"
          >
            Creator Dashboard
          </Link>
          <Link
            href="/events/create"
            className="hover:text-[#0038C4] transition-colors"
          >
            Host an Event
          </Link>
        </nav>
      </div>
    </footer>
  );
}
