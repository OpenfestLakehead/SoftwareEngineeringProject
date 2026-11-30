"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { EventResponse } from "@/lib/api/events";
import {
  buildGoogleMapsUrl,
  formatAgeRestriction,
  formatEventPrice,
} from "@/lib/helpers/events";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CloseIcon,
  MapPinIcon,
} from "@/components/ui/Icons";
import RsvpButton from "@/components/events/RsvpButton";

interface EventDetailModalProps {
  event: EventResponse;
}

export default function EventDetailModal({ event }: EventDetailModalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleClose = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("eventId");
    const qs = params.toString();
    router.replace(qs ? `/events?${qs}` : "/events", { scroll: false });
  }, [router, searchParams]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  const isFree = Number(event.price) === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D1B18]/50 backdrop-blur-sm overflow-y-auto"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#EAE5DE] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EAE5DE]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687]">
              Gathering Overview
            </span>
            <h2 className="font-display-serif text-3xl text-[#1D1B18] mt-1 leading-tight">
              {event.title}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full font-mono text-xs font-bold border ${
                  isFree
                    ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]"
                    : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
                }`}
              >
                {formatEventPrice(event.price)}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full font-mono text-xs font-semibold bg-[#F3EDE7] text-[#1D1B18] border border-[#EAE5DE]">
                {formatAgeRestriction(event.ageRestriction)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close preview"
            className="w-8 h-8 rounded-full bg-[#F9F2ED] border border-[#EAE5DE] text-[#444655] hover:text-[#1D1B18] hover:bg-[#F3EDE7] flex items-center justify-center transition-colors shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#747687] mb-1.5">
              Description
            </h3>
            <p className="text-sm text-[#444655] leading-relaxed whitespace-pre-line">
              {event.description || "No description provided."}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#EAE5DE] text-sm">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                Location
              </dt>
              <dd className="mt-1">
                <a
                  href={buildGoogleMapsUrl(event.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0038C4] hover:underline"
                >
                  <MapPinIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{event.location}</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0" />
                </a>
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                Capacity
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[#1D1B18]">
                {event.capacity.toLocaleString()} attendees
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                Published
              </dt>
              <dd className="mt-1 text-[#1D1B18]">
                {new Date(event.createdAt).toLocaleDateString()}
              </dd>
            </div>

            {event.creatorEmail && (
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                  Organizer
                </dt>
                <dd className="mt-1 text-[#1D1B18] truncate font-mono text-xs">
                  {event.creatorEmail}
                </dd>
              </div>
            )}
          </dl>

          {event.status === "PUBLISHED" && (
            <div className="pt-4 border-t border-[#EAE5DE]">
              <RsvpButton eventId={event.id} price={event.price} />
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[#EAE5DE] flex flex-wrap items-center justify-between gap-3">
          {event.location?.trim() ? (
            <a
              href={buildGoogleMapsUrl(event.location)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] transition-colors"
            >
              <MapPinIcon className="w-3.5 h-3.5" />
              <span>Get Directions</span>
              <ArrowUpRightIcon className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 text-xs font-semibold rounded-full border border-[#D5CEC4] text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors"
            >
              Close
            </button>
            <Link
              href={`/events/${event.id}`}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white transition-colors"
            >
              <span>Open Full Event Page</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
