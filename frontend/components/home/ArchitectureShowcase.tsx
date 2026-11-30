"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CompassIcon,
  SlidersIcon,
  TicketIcon,
} from "@/components/ui/Icons";

export default function ArchitectureShowcase() {
  const [signupsOpenDemo, setSignupsOpenDemo] = useState(true);

  return (
    <section className="relative w-full py-16 bg-[#F9F2ED] border-y border-[#E7E1DC]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-mono text-xs font-bold  tracking-wider text-[#0038C4]">
              01 — Platform Architecture
            </span>
            <h2 className="font-display-serif text-3xl lg:text-4xl text-[#1D1B18] mt-1 font-normal">
              Engineered for Joyful Gatherings
            </h2>
          </div>
          <p className="text-sm lg:text-base text-[#444655] max-w-md">
           From exploring local cities to scanning entry passes and managing event capacity, every step is designed to be seamless and intuitive.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <Link
            href="/events"
            className="group relative rounded-2xl bg-white border border-[#E7E1DC] p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-6"
          >
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#DDE1FF] text-[#0038C4] flex items-center justify-center">
                <CompassIcon className="w-6 h-6" />
              </div>
              <div>
                <span className="font-mono text-xs  tracking-wider text-[#747687]">
                  Discovery
                </span>
                <h3 className="font-bold text-lg text-[#1D1B18] mt-0.5">
                  Curated Discovery
                </h3>
              </div>
              <p className="text-sm text-[#444655] leading-relaxed">
                Discover outdoor gatherings near you with instant city autocomplete, flexible price filters, and clear age-restriction controls.
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#F3EDE7]">
              <span className="font-mono text-xs uppercase font-bold text-[#0038C4]">
                City Autocomplete
              </span>
              <ArrowRightIcon className="w-4 h-4 text-[#747687] group-hover:text-[#0038C4] group-hover:translate-x-1 transition-all" />
            </div>
          </Link>

          {/* Card 2 */}
          <Link
            href="/my-tickets"
            className="group relative rounded-2xl bg-white border border-[#E7E1DC] p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-6"
          >
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#ECFDF5] text-[#005539] flex items-center justify-center">
                <TicketIcon className="w-6 h-6" />
              </div>
              <div>
                <span className="font-mono text-xs  tracking-wider text-[#747687]">
                  Ticketing
                </span>
                <h3 className="font-bold text-lg text-[#1D1B18] mt-0.5">
                  Seamless Entry Passes
                </h3>
              </div>
              <p className="text-sm text-[#444655] leading-relaxed">
                Confirmed digital passes with scannable Ticket IDs and one-tap Google Maps navigation.
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#F3EDE7]">
              <span className="font-mono text-xs uppercase font-bold text-[#005539]">
                Passholder Console
              </span>
              <ArrowRightIcon className="w-4 h-4 text-[#747687] group-hover:text-[#005539] group-hover:translate-x-1 transition-all" />
            </div>
          </Link>

          {/* Card 3 */}
          <Link
            href="/dashboard"
            className="group relative rounded-2xl bg-white border border-[#E7E1DC] p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-6"
          >
         
            <div className="flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FFDBCA] text-[#9D4300] flex items-center justify-center">
                <SlidersIcon className="w-6 h-6" />
              </div>
              <div>
                <span className="font-mono text-xs  tracking-wider text-[#747687]">
                  Operations
                </span>
                <h3 className="font-bold text-lg text-[#1D1B18] mt-0.5">
                  Live Event Management
                </h3>
              </div>
              <p className="text-sm text-[#444655] leading-relaxed">
                Stay in full control at the gate with live guest lists, on-the-fly capacity adjustments, and an instant sign-up cutoff switch.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#F3EDE7]">
              <span className="font-mono text-xs uppercase font-bold text-[#B91C1C]">
                Event Dashboard
              </span>
              <ArrowRightIcon className="w-4 h-4 text-[#747687] group-hover:text-[#005539] group-hover:translate-x-1 transition-all" />
            </div>
            
          
          </Link>
        </div>
      </div>
    </section>
  );
}
