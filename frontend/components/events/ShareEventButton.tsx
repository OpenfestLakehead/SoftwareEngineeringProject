"use client";

import { useState } from "react";
import { CheckCircleIcon, ShareIcon } from "@/components/ui/Icons";

export default function ShareEventButton() {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="flex-1 py-2.5 px-4 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] font-mono text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
    >
      {copied ? (
        <>
          <CheckCircleIcon className="w-3.5 h-3.5 text-[#00704C]" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <ShareIcon className="w-3.5 h-3.5" />
          <span>Share Event</span>
        </>
      )}
    </button>
  );
}
