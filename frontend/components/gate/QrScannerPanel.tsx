"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Html5Qrcode } from "html5-qrcode";
import type { GateCheckInResponse } from "@/lib/api/gate";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CameraIcon,
  CheckCircleIcon,
  QrCodeIcon,
  RefreshIcon,
  VolumeIcon,
} from "@/components/ui/Icons";

interface CameraOption {
  id: string;
  label: string;
}

interface ScanHistoryEntry {
  id: string;
  code: string;
  result: GateCheckInResponse;
  scannedAt: string;
}

interface QrScannerPanelProps {
  eventId: number;
  onCheckIn: (ticketCode: string) => Promise<GateCheckInResponse>;
  onSwitchToManual: () => void;
}

const SCAN_COOLDOWN_MS = 2500;

function playGateTone(success: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (success) {
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.29);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export default function QrScannerPanel({
  eventId,
  onCheckIn,
  onSwitchToManual,
}: QrScannerPanelProps) {
  const rawId = useId().replace(/:/g, "");
  const readerElementId = `openfest-qr-reader-${rawId}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const cooldownRef = useRef<Map<string, number>>(new Map());
  const eventIdRef = useRef(eventId);
  useEffect(() => {
    eventIdRef.current = eventId;
  }, [eventId]);

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [fallbackCode, setFallbackCode] = useState("");
  const [submittingCode, setSubmittingCode] = useState(false);
  const [lastResult, setLastResult] = useState<GateCheckInResponse | null>(
    null,
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const stopScanner = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        await instance.stop();
      } catch {
        // Scanner may already be stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore DOM cleanup errors
      }
    }
    setIsScanning(false);
    setIsStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, [stopScanner]);

  // Reset cooldowns & transient banner when switching events
  useEffect(() => {
    cooldownRef.current.clear();
  }, [eventId]);

  const handleDecodedCode = useCallback(
    async (rawCode: string) => {
      const normalized = rawCode.trim();
      if (!normalized || processingRef.current) return;

      const now = Date.now();
      const cooldownKey = `${eventIdRef.current}:${normalized.toUpperCase()}`;
      const lastScanAt = cooldownRef.current.get(cooldownKey);
      if (lastScanAt && now - lastScanAt < SCAN_COOLDOWN_MS) {
        return;
      }

      cooldownRef.current.set(cooldownKey, now);
      processingRef.current = true;
      setRequestError(null);

      try {
        const result = await onCheckIn(normalized);
        setLastResult(result);

        if (soundEnabledRef.current) {
          playGateTone(result.outcome === "CHECKED_IN");
        }
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate(result.outcome === "CHECKED_IN" ? 80 : [60, 40, 60]);
        }

        setHistory((prev) => [
          {
            id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
            code: normalized.toUpperCase(),
            result,
            scannedAt: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
          },
          ...prev.slice(0, 4),
        ]);
      } catch (err) {
        setRequestError(
          err instanceof Error ? err.message : "Failed to verify ticket.",
        );
      } finally {
        processingRef.current = false;
      }
    },
    [onCheckIn],
  );

  const startScanner = async (preferredCameraId?: string) => {
    if (isStarting) return;
    setIsStarting(true);
    setCameraError(null);
    setRequestError(null);

    await stopScanner();
    setIsStarting(true);

    try {
      const { Html5Qrcode: Html5QrcodeClass } = await import("html5-qrcode");

      let availableCameras: CameraOption[] = [];
      try {
        const detected = await Html5QrcodeClass.getCameras();
        availableCameras = detected.map((cam, idx) => ({
          id: cam.id,
          label: cam.label || `Camera ${idx + 1}`,
        }));
        setCameras(availableCameras);
      } catch {
        // Fallback to facingMode environment directly
      }

      const instance = new Html5QrcodeClass(readerElementId);
      scannerRef.current = instance;

      const cameraConfig: string | { facingMode: "environment" } =
        preferredCameraId || selectedCameraId
          ? preferredCameraId || selectedCameraId
          : { facingMode: "environment" };

      await instance.start(
        cameraConfig,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1,
        },
        (decodedText) => {
          void handleDecodedCode(decodedText);
        },
        () => {
          // Ignore per-frame miss notifications
        },
      );

      setIsScanning(true);
    } catch (err) {
      await stopScanner();
      const rawMsg =
        err instanceof Error ? err.message : "Unable to access device camera.";
      if (
        rawMsg.toLowerCase().includes("permission") ||
        rawMsg.toLowerCase().includes("notallowed")
      ) {
        setCameraError(
          "Camera permission was denied. Allow camera access in your browser settings, or use the manual Ticket ID entry / Manual Check-In tab below.",
        );
      } else if (
        typeof window !== "undefined" &&
        !window.isSecureContext &&
        window.location.hostname !== "localhost"
      ) {
        setCameraError(
          "Mobile browsers require HTTPS for live camera access. Open this page over HTTPS/localhost, or use the manual Ticket ID check-in below.",
        );
      } else {
        setCameraError(
          `${rawMsg}. Use the manual Ticket ID entry or switch to Manual Check-In.`,
        );
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleFallbackSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = fallbackCode.trim();
    if (!trimmed || submittingCode) return;
    setSubmittingCode(true);
    setRequestError(null);

    try {
      const result = await onCheckIn(trimmed);
      setLastResult(result);
      if (soundEnabled) {
        playGateTone(result.outcome === "CHECKED_IN");
      }
      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          code: trimmed.toUpperCase(),
          result,
          scannedAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        },
        ...prev.slice(0, 4),
      ]);
      if (result.outcome === "CHECKED_IN") {
        setFallbackCode("");
      }
    } catch (err) {
      setRequestError(
        err instanceof Error ? err.message : "Failed to verify ticket.",
      );
    } finally {
      setSubmittingCode(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Camera Viewfinder & Fallback Entry (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE5DE]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#F3EDE7] text-[#0038C4] flex items-center justify-center">
              <CameraIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#1D1B18]">
                Camera QR Scanner
              </h2>
              <p className="font-mono text-[11px] text-[#747687]">
                Point rear camera at attendee Entry Pass QR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-pressed={soundEnabled}
              title={soundEnabled ? "Mute scan tone" : "Enable scan tone"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-mono font-semibold transition-colors ${
                soundEnabled
                  ? "border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18]"
                  : "border-[#EAE5DE] bg-white text-[#747687]"
              }`}
            >
              <VolumeIcon className="w-3.5 h-3.5" />
              <span>{soundEnabled ? "Tone On" : "Muted"}</span>
            </button>

            {isScanning ? (
              <button
                type="button"
                onClick={() => void stopScanner()}
                className="px-4 py-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-bold hover:bg-[#FEE2E2] transition-colors"
              >
                Stop Camera
              </button>
            ) : (
              <button
                type="button"
                disabled={isStarting}
                onClick={() => void startScanner()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                <CameraIcon className="w-3.5 h-3.5" />
                <span>{isStarting ? "Starting..." : "Start Camera"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Camera Selector (when multiple lenses detected) */}
        {cameras.length > 1 && (
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="gate-camera-select"
              className="font-mono text-[11px] uppercase tracking-wider text-[#444655] font-semibold"
            >
              Camera Lens
            </label>
            <select
              id="gate-camera-select"
              value={selectedCameraId}
              onChange={(e) => {
                const nextCam = e.target.value;
                setSelectedCameraId(nextCam);
                if (isScanning) {
                  void startScanner(nextCam);
                }
              }}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] focus:outline-none focus:border-[#0038C4]"
            >
              <option value="">Default Rear Camera</option>
              {cameras.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Viewfinder Box */}
        <div className="relative rounded-2xl overflow-hidden bg-[#1D1B18] border border-[#EAE5DE] min-h-[300px] flex flex-col items-center justify-center">
          <div id={readerElementId} className="w-full" />

          {!isScanning && !isStarting && (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-[#6EE7B7]/60 bg-white/5 flex items-center justify-center mx-auto text-white">
                <QrCodeIcon className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Camera Scanner Ready
                </p>
                <p className="text-xs text-white/70 max-w-xs mx-auto">
                  Tap Start Camera above to scan attendee QR passes live at the
                  entrance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void startScanner()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-[#1D1B18] hover:bg-[#0038C4] hover:text-white text-xs font-bold transition-colors"
              >
                <CameraIcon className="w-3.5 h-3.5" />
                <span>Enable Camera Viewfinder</span>
              </button>
            </div>
          )}
        </div>

        {cameraError && (
          <div
            role="alert"
            className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#B45309] flex items-start gap-2.5"
          >
            <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Camera Notice</p>
              <p>{cameraError}</p>
            </div>
          </div>
        )}

        {/* Fallback Quick Ticket ID Entry */}
        <div className="pt-4 border-t border-[#EAE5DE] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="gate-fallback-code"
              className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655]"
            >
              Backup Quick Ticket Code Entry
            </label>
            <button
              type="button"
              onClick={onSwitchToManual}
              className="text-xs font-semibold text-[#0038C4] hover:underline"
            >
              Browse Full Attendee List →
            </button>
          </div>

          <form onSubmit={handleFallbackSubmit} className="flex gap-2.5">
            <input
              id="gate-fallback-code"
              type="text"
              value={fallbackCode}
              onChange={(e) => setFallbackCode(e.target.value)}
              placeholder="Enter or paste Ticket ID (e.g. OF-XXXX-XXXX)"
              className="flex-1 px-4 py-2.5 text-sm font-mono uppercase rounded-full border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] placeholder:normal-case placeholder:text-[#747687] focus:bg-white focus:outline-none focus:border-[#0038C4]"
            />
            <button
              type="submit"
              disabled={submittingCode || !fallbackCode.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              <span>{submittingCode ? "Checking..." : "Verify"}</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Live Validation Feedback & Recent Scans (5 cols) */}
      <div className="lg:col-span-5 space-y-6">
        {/* Instant Result Card */}
        <div className="bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#747687]">
              Validation Result
            </span>
            {isScanning && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#047857]">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span>Scanning Live</span>
              </span>
            )}
          </div>

          {requestError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C] flex items-start gap-2.5"
            >
              <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{requestError}</span>
            </div>
          )}

          {!lastResult && !requestError ? (
            <div className="rounded-2xl border border-dashed border-[#D5CEC4] bg-[#FAF8F5] p-6 text-center space-y-2">
              <QrCodeIcon className="w-7 h-7 text-[#747687] mx-auto" />
              <p className="text-sm font-semibold text-[#1D1B18]">
                Awaiting Next Scan
              </p>
              <p className="text-xs text-[#747687]">
                Valid passes immediately mark the attendee as Checked-In.
                Unrecognized codes show &ldquo;Invalid ticket&rdquo;.
              </p>
            </div>
          ) : lastResult ? (
            <div
              role="status"
              data-testid="gate-scan-result"
              className={`rounded-2xl border p-5 space-y-4 ${
                lastResult.outcome === "CHECKED_IN"
                  ? "bg-[#ECFDF5] border-[#A7F3D0]"
                  : lastResult.outcome === "ALREADY_CHECKED_IN"
                    ? "bg-[#FFFBEB] border-[#FDE68A]"
                    : "bg-[#FEF2F2] border-[#FECACA]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {lastResult.outcome === "CHECKED_IN" ? (
                    <CheckCircleIcon className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircleIcon
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        lastResult.outcome === "ALREADY_CHECKED_IN"
                          ? "text-[#B45309]"
                          : "text-[#B91C1C]"
                      }`}
                    />
                  )}
                  <div>
                    <h3
                      className={`text-base font-bold ${
                        lastResult.outcome === "CHECKED_IN"
                          ? "text-[#047857]"
                          : lastResult.outcome === "ALREADY_CHECKED_IN"
                            ? "text-[#B45309]"
                            : "text-[#B91C1C]"
                      }`}
                    >
                      {lastResult.outcome === "CHECKED_IN"
                        ? "Checked-In — Entry Approved"
                        : lastResult.outcome === "ALREADY_CHECKED_IN"
                          ? "Already Checked-In"
                          : lastResult.outcome === "CANCELLED"
                            ? "Ticket Cancelled — Entry Denied"
                            : "Invalid ticket"}
                    </h3>
                    <p className="text-xs text-[#444655] mt-0.5">
                      {lastResult.message}
                    </p>
                  </div>
                </div>

                {lastResult.ticket && (
                  <TicketStatusBadge
                    status={lastResult.ticket.status}
                    eventStatus={lastResult.ticket.eventStatus}
                  />
                )}
              </div>

              {lastResult.ticket && (
                <div className="pt-3 border-t border-black/10 space-y-1.5 text-xs font-mono text-[#1D1B18]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#444655]">Ticket ID</span>
                    <span className="font-bold">
                      {lastResult.ticket.ticketCode}
                    </span>
                  </div>
                  {lastResult.ticket.attendeeEmail && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#444655]">Attendee</span>
                      <span className="truncate max-w-[200px]">
                        {lastResult.ticket.attendeeEmail}
                      </span>
                    </div>
                  )}
                  {lastResult.ticket.checkedInAt && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#444655]">Checked-In At</span>
                      <span>
                        {new Date(
                          lastResult.ticket.checkedInAt,
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Recent Session Scans */}
        <div className="bg-white rounded-3xl border border-[#EAE5DE] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#747687]">
              Recent Gate Activity
            </span>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  setLastResult(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#747687] hover:text-[#1D1B18]"
              >
                <RefreshIcon className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-[#747687]">
              Scanned passes from this shift will appear here.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF8F5] border border-[#EAE5DE] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-[#1D1B18] truncate">
                      {entry.result.ticket?.attendeeEmail || entry.code}
                    </p>
                    <p className="font-mono text-[10px] text-[#747687]">
                      {entry.code} · {entry.scannedAt}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                      entry.result.outcome === "CHECKED_IN"
                        ? "bg-[#ECFDF5] text-[#047857]"
                        : entry.result.outcome === "ALREADY_CHECKED_IN"
                          ? "bg-[#FFFBEB] text-[#B45309]"
                          : "bg-[#FEF2F2] text-[#B91C1C]"
                    }`}
                  >
                    {entry.result.outcome === "CHECKED_IN"
                      ? "Checked-In"
                      : entry.result.outcome === "ALREADY_CHECKED_IN"
                        ? "Duplicate"
                        : entry.result.outcome === "CANCELLED"
                          ? "Cancelled"
                          : "Invalid"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
