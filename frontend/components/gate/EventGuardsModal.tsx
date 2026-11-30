"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  addEventGuard,
  getEventGuards,
  removeEventGuard,
  type EventGuardRecord,
} from "@/lib/api/gate";
import {
  AlertCircleIcon,
  CloseIcon,
  MailIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "@/components/ui/Icons";

interface EventGuardsModalProps {
  eventId: number;
  eventTitle: string;
  onClose: () => void;
}

export default function EventGuardsModal({
  eventId,
  eventTitle,
  onClose,
}: EventGuardsModalProps) {
  const [guards, setGuards] = useState<EventGuardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getEventGuards(eventId)
      .then((data) => {
        if (active) setGuards(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load event guards.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleAddGuard(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const added = await addEventGuard(eventId, trimmed);
      setGuards((prev) => [...prev, added]);
      setEmailInput("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to assign event guard.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveGuard(guardId: number) {
    if (removingId !== null) return;
    setRemovingId(guardId);
    setError(null);
    try {
      await removeEventGuard(eventId, guardId);
      setGuards((prev) => prev.filter((g) => g.id !== guardId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove event guard.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D1B18]/50 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#EAE5DE] space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EAE5DE]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#0038C4] font-bold">
              Gate Permissions
            </span>
            <h2 className="font-display-serif text-3xl text-[#1D1B18] mt-0.5">
              Assign Event Guards
            </h2>
            <p className="text-xs text-[#444655] mt-1 truncate max-w-sm">
              {eventTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guard modal"
            className="w-8 h-8 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] flex items-center justify-center transition-colors shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAddGuard} className="space-y-2.5">
          <label
            htmlFor="guard-email-input"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655]"
          >
            Invite Guard by Account Email
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <MailIcon className="w-4 h-4 text-[#747687] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="guard-email-input"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="guard@example.com"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-full border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:bg-white focus:outline-none focus:border-[#0038C4]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span>{submitting ? "Adding..." : "Assign"}</span>
            </button>
          </div>
          <p className="text-[11px] text-[#747687]">
            Assigned guards can sign in and scan QR passes or perform manual
            check-ins for this event.
          </p>
        </form>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C] flex items-start gap-2"
          >
            <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#747687] font-semibold">
              Assigned Guards ({guards.length})
            </span>
          </div>

          {loading ? (
            <p className="font-mono text-xs text-[#747687]">
              Loading assigned guards...
            </p>
          ) : guards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D5CEC4] bg-[#FAF8F5] p-5 text-center text-xs text-[#747687]">
              No external Event Guards assigned yet. As the creator, you always
              have full gate access.
            </div>
          ) : (
            <ul className="space-y-2 max-h-60 overflow-y-auto">
              {guards.map((guard) => (
                <li
                  key={guard.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheckIcon className="w-4 h-4 text-[#005539] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#1D1B18] truncate">
                        {guard.guardEmail}
                      </p>
                      <p className="font-mono text-[10px] text-[#747687]">
                        Added {new Date(guard.assignedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={removingId === guard.id}
                    onClick={() => void handleRemoveGuard(guard.id)}
                    aria-label={`Remove ${guard.guardEmail}`}
                    className="p-2 rounded-full text-[#747687] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors disabled:opacity-50"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
