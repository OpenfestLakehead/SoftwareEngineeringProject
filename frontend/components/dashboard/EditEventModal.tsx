"use client";

import { useEffect } from "react";
import type {
  AgeRestriction,
  EventResponse,
  EventStatus,
  UpdateEventPayload,
} from "@/lib/api/events";
import { AGE_RESTRICTION_OPTIONS } from "@/lib/helpers/events";
import EventCoverUploadField from "@/components/events/EventCoverUploadField";
import { CloseIcon } from "@/components/ui/Icons";

interface EditEventModalProps {
  event: EventResponse;
  formData: UpdateEventPayload;
  startDate: string;
  startTime: string;
  errors: Record<string, string>;
  isUpdating: boolean;
  onChange: (next: UpdateEventPayload) => void;
  onStartDateChange: (next: string) => void;
  onStartTimeChange: (next: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export default function EditEventModal({
  event,
  formData,
  startDate,
  startTime,
  errors,
  isUpdating,
  onChange,
  onStartDateChange,
  onStartTimeChange,
  onClose,
  onSave,
}: EditEventModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-event-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D1B18]/50 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#EAE5DE] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#EAE5DE]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687]">
              Event #{event.id}
            </span>
            <h2
              id="edit-event-modal-title"
              className="font-display-serif text-2xl text-[#1D1B18] mt-0.5"
            >
              Edit Gathering Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="w-8 h-8 rounded-full bg-[#F9F2ED] border border-[#EAE5DE] text-[#444655] hover:text-[#1D1B18] flex items-center justify-center transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="edit-event-title"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
            >
              Title *
            </label>
            <input
              id="edit-event-title"
              type="text"
              value={formData.title}
              onChange={(e) => onChange({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-[#BA1A1A]">{errors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-event-description"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
            >
              Description
            </label>
            <textarea
              id="edit-event-description"
              rows={3}
              value={formData.description || ""}
              onChange={(e) =>
                onChange({ ...formData, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-event-location"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
            >
              Location *
            </label>
            <input
              id="edit-event-location"
              type="text"
              value={formData.location}
              onChange={(e) =>
                onChange({ ...formData, location: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
            />
            {errors.location && (
              <p className="mt-1 text-xs text-[#BA1A1A]">{errors.location}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-event-start-date"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
              >
                Start Date
              </label>
              <input
                id="edit-event-start-date"
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-start-time"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
              >
                Start Time
              </label>
              <input
                id="edit-event-start-time"
                type="time"
                value={startTime}
                onChange={(e) => onStartTimeChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              />
            </div>
          </div>
          {errors.startTime && (
            <p className="-mt-2 text-xs text-[#BA1A1A]">{errors.startTime}</p>
          )}

          <EventCoverUploadField
            compact
            imageUrl={formData.imageUrl}
            onChange={(nextUrl) =>
              onChange({ ...formData, imageUrl: nextUrl ?? "" })
            }
            disabled={isUpdating}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5">
                Capacity Limit *
              </label>
              <input
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    capacity: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              />
              {errors.capacity && (
                <p className="mt-1 text-xs text-[#BA1A1A]">{errors.capacity}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5">
                Age Restriction *
              </label>
              <select
                value={formData.ageRestriction}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    ageRestriction: e.target.value as AgeRestriction,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              >
                {AGE_RESTRICTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5">
                Ticket Price (CAD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    price: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              />
              {errors.price && (
                <p className="mt-1 text-xs text-[#BA1A1A]">{errors.price}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    status: e.target.value as EventStatus,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4]"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="CLOSED">Closed</option>
                <option value="SOLD_OUT">Sold Out</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-[#EAE5DE]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-xs font-semibold rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isUpdating}
            onClick={onSave}
            className="px-6 py-2.5 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {isUpdating ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
