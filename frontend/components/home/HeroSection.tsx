"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/api";
import { AUTH_CHANGED_EVENT } from "@/components/layout/Navbar";
import { ArrowRightIcon } from "@/components/ui/Icons";
import HeroFestivalScene from "@/components/home/HeroFestivalScene";

export default function HeroSection() {
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const user = await getCurrentUser();
        if (active) {
          setIsSignedIn(Boolean(user));
        }
      } catch {
        if (active) {
          setIsSignedIn(false);
        }
      }
    }

    void checkAuth();
    window.addEventListener(AUTH_CHANGED_EVENT, checkAuth);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, checkAuth);
    };
  }, []);

  return (
    <section className="relative w-full overflow-hidden py-12 lg:py-20 bg-[#FAF8F5]">
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FFDBCA]/55 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 right-0 w-[30rem] h-[30rem] rounded-full bg-[#DDE1FF]/45 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 w-96 h-96 rounded-full bg-[#6FFBEE]/25 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Editorial Headline & Actions */}
        <div className="lg:col-span-6 flex flex-col items-start gap-6">
          <h1 className="font-display-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.04] text-[#1D1B18] tracking-tight font-normal">
            Gather Under
            <span className="italic text-[#0038C4] block">Open Skies.</span>
          </h1>

          <p className="text-base lg:text-lg text-[#444655] leading-relaxed max-w-xl">
            Host, discover, and step into unforgettable outdoor events. From
            twilight amphitheatre acoustics to community festivals, every
            gathering is crafted for shared joy.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#1D1B18] text-white font-semibold text-sm hover:bg-[#0038C4] shadow-md hover:shadow-lg transition-all duration-200"
            >
              <span>Explore Events</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>

            {isSignedIn ? (
              <Link
                href="/dashboard"
                className="px-6 py-3.5 rounded-full bg-white border border-[#D5CEC4] text-[#1D1B18] font-semibold text-sm hover:bg-[#F9F2ED] transition-colors shadow-sm"
              >
                Creator Dashboard
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-full bg-white border border-[#D5CEC4] text-[#1D1B18] font-semibold text-sm hover:bg-[#F9F2ED] transition-colors shadow-sm"
              >
                Sign In
              </Link>
            )}
          </div>

        </div>

        {/* Right Column: Animated Festival Illustration Card */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <HeroFestivalScene />
        </div>
      </div>
    </section>
  );
}
