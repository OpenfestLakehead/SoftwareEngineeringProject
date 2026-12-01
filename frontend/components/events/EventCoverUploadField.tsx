"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { uploadEventImageAction } from "@/lib/api/events";
import {
  AlertCircleIcon,
  ImageIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/ui/Icons";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface EventCoverUploadFieldProps {
  imageUrl: string | null | undefined;
  onChange: (nextUrl: string | null) => void;
  disabled?: boolean;
  compact?: boolean;
}

export default function EventCoverUploadField({
  imageUrl,
  onChange,
  disabled = false,
  compact = false,
}: EventCoverUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const hasImage = Boolean(imageUrl && imageUrl.trim().length > 0);

  const processFile = async (file: File) => {
    setUploadError(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setUploadError("Only JPEG, PNG, and WebP images are supported.");
      return;
    }

    if (file.size > MAX_BYTES) {
      setUploadError("Cover image must be 5 MB or smaller.");
      return;
    }

    setIsUploading(true);
    try {
      const result = await uploadEventImageAction(file);
      onChange(result.imageUrl);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload cover image.",
      );
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655]">
          Cover Photograph (Optional)
        </span>
        <span className="font-mono text-[10px] text-[#747687]">
          JPEG, PNG, WebP · Max 5 MB
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || isUploading}
        onChange={handleFileChange}
        className="sr-only"
      />

      {hasImage ? (
        <div className="rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] p-3 flex flex-col sm:flex-row items-center gap-4">
          <div
            className={`${
              compact ? "w-full sm:w-28 h-20" : "w-full sm:w-36 h-24"
            } rounded-xl overflow-hidden bg-[#F3EDE7] border border-[#EAE5DE] shrink-0`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl ?? ""}
              alt="Uploaded event cover preview"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
            <p className="text-xs font-semibold text-[#1D1B18] flex items-center justify-center sm:justify-start gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#00704C]" />
              <span>Custom cover photo attached</span>
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                disabled={disabled || isUploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-xs font-semibold text-[#1D1B18] transition-colors disabled:opacity-50"
              >
                <UploadIcon className="w-3.5 h-3.5" />
                <span>{isUploading ? "Uploading..." : "Replace"}</span>
              </button>
              <button
                type="button"
                disabled={disabled || isUploading}
                onClick={() => {
                  setUploadError(null);
                  onChange(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!disabled && !isUploading) {
              inputRef.current?.click();
            }
          }}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !disabled && !isUploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !isUploading) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed ${
            compact ? "p-4" : "p-6"
          } text-center cursor-pointer transition-all ${
            isDragging
              ? "border-[#0038C4] bg-[#EFF6FF]"
              : "border-[#D5CEC4] bg-[#FAF8F5] hover:border-[#0038C4] hover:bg-white"
          } ${disabled || isUploading ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          <div className="mx-auto w-9 h-9 rounded-full bg-white border border-[#EAE5DE] text-[#0038C4] flex items-center justify-center shadow-sm">
            <UploadIcon className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[#1D1B18]">
            {isUploading
              ? "Uploading cover photograph..."
              : "Click or drag a cover image here"}
          </p>
          <p className="mt-1 text-[11px] text-[#747687]">
            Leave empty to use OpenFest&apos;s curated editorial artwork.
          </p>
        </div>
      )}

      {uploadError && (
        <p
          role="alert"
          className="text-xs text-[#BA1A1A] flex items-center gap-1.5"
        >
          <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </p>
      )}
    </div>
  );
}
