"use client";

import { useState } from "react";
import Link from "next/link";
import CityAutocomplete from "@/components/shared/CityAutocomplete";
import type { AgeRestriction } from "@/lib/api/events";
import {
  AGE_RESTRICTION_OPTIONS,
  EVENT_SORT_OPTIONS,
  type EventSortOption,
} from "@/lib/helpers/events";
import { RefreshIcon, SearchIcon } from "@/components/ui/Icons";

interface EventFilterBarProps {
  initialQuery: string;
  initialCity: string;
  initialFreeOnly: boolean;
  initialMaxPrice: string;
  initialAgeRestriction: AgeRestriction | "";
  initialSort: EventSortOption;
  pageSize: number;
  resultCount: number;
}

export default function EventFilterBar({
  initialQuery,
  initialCity,
  initialFreeOnly,
  initialMaxPrice,
  initialAgeRestriction,
  initialSort,
  pageSize,
  resultCount,
}: EventFilterBarProps) {
  const [city, setCity] = useState(initialCity);
  const [freeOnly, setFreeOnly] = useState(initialFreeOnly);
  const [ageRestriction, setAgeRestriction] = useState<AgeRestriction | "">(
    initialAgeRestriction,
  );

  return (
    <search aria-label="Filter published events">
      <form
        method="GET"
        action="/events"
        className="mt-8 bg-white rounded-3xl border border-[#EAE5DE] p-5 sm:p-6 shadow-sm space-y-5"
      >
      <input type="hidden" name="page" value="1" />
      <input type="hidden" name="pageSize" value={String(pageSize)} />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        {/* Keyword Search */}
        <div className="md:col-span-4">
          <label
            htmlFor="events-keyword-search"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
          >
            Keyword Search
          </label>
          <div className="relative flex items-center">
            <SearchIcon className="w-4 h-4 text-[#747687] absolute left-3.5 pointer-events-none" />
            <input
              id="events-keyword-search"
              name="q"
              type="search"
              defaultValue={initialQuery}
              placeholder="Title, theme, or venue..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4] transition-all"
            />
          </div>
        </div>

        {/* City Autocomplete */}
        <div className="md:col-span-3">
          <CityAutocomplete
            value={city}
            onSelect={(selected) => setCity(selected ? selected.name : "")}
          />
          {city && <input type="hidden" name="city" value={city} />}
        </div>

        {/* Max Price */}
        <div className="md:col-span-2">
          <label
            htmlFor="events-max-price"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
          >
            Max Price (CAD)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 font-mono text-xs font-semibold text-[#747687] pointer-events-none">
              $
            </span>
            <input
              id="events-max-price"
              name="maxPrice"
              type="number"
              min="0"
              step="0.01"
              disabled={freeOnly}
              defaultValue={initialMaxPrice}
              placeholder="Any"
              className="w-full pl-8 pr-3 py-2.5 text-sm font-mono rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            />
          </div>
        </div>

        {/* Age Restriction Segmented Pills */}
        <div className="md:col-span-3">
          <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5">
            Age Policy
          </span>
          <input
            type="hidden"
            name="ageRestriction"
            value={ageRestriction}
          />
          <div className="flex items-center bg-[#F9F2ED] p-1 rounded-xl border border-[#EAE5DE] overflow-x-auto">
            <button
              type="button"
              onClick={() => setAgeRestriction("")}
              className={`flex-1 px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-all whitespace-nowrap ${
                ageRestriction === ""
                  ? "bg-[#1D1B18] text-white shadow-sm"
                  : "text-[#444655] hover:text-[#1D1B18]"
              }`}
            >
              Any
            </button>
            {AGE_RESTRICTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAgeRestriction(opt.value)}
                className={`flex-1 px-2 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-all whitespace-nowrap ${
                  ageRestriction === opt.value
                    ? "bg-[#1D1B18] text-white shadow-sm"
                    : "text-[#444655] hover:text-[#1D1B18]"
                }`}
              >
                {opt.value === "ALL_AGES"
                  ? "All"
                  : opt.value === "THIRTEEN_PLUS"
                    ? "13+"
                    : opt.value === "EIGHTEEN_PLUS"
                      ? "18+"
                      : "21+"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-bar */}
      <div className="pt-4 border-t border-[#EAE5DE] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              name="freeOnly"
              value="true"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="sr-only peer"
            />
            <span className="w-9 h-5 bg-[#E7E1DC] peer-checked:bg-[#00704C] rounded-full relative transition-colors duration-200 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
            <span className="font-mono text-xs font-semibold text-[#444655] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              Free Admission Only
            </span>
          </label>

          <span className="font-mono text-[11px] uppercase tracking-wider px-3 py-1 rounded-full bg-[#F3EDE7] text-[#444655]">
            Showing{" "}
            <strong className="text-[#1D1B18]">{resultCount}</strong>{" "}
            {resultCount === 1 ? "Gathering" : "Gatherings"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 font-mono text-xs text-[#444655]">
            <span className="sr-only">Sort events</span>
            <select
              name="sort"
              defaultValue={initialSort}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="px-4 py-2 rounded-full border border-[#D5CEC4] bg-[#FAF8F5] text-xs font-mono font-semibold text-[#1D1B18] focus:bg-white focus:outline-none focus:border-[#0038C4]"
            >
              {EVENT_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </label>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D5CEC4] text-xs font-semibold text-[#444655] hover:bg-[#F9F2ED] hover:text-[#1D1B18] transition-colors"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            <span>Reset</span>
          </Link>
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold tracking-wide transition-colors shadow-sm"
          >
            Apply Filters
          </button>
        </div>
      </div>
      </form>
    </search>
  );
}
