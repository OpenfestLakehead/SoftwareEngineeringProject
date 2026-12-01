"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions: readonly number[];
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push("ellipsis");
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) {
    pages.push("ellipsis");
  }
  pages.push(totalPages);

  return pages;
}

export default function PaginationBar({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions,
  itemLabel = "items",
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  if (totalItems === 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 bg-white rounded-2xl border border-[#EAE5DE] px-5 py-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <div className="flex flex-wrap items-center gap-4">
        <span className="font-mono text-xs text-[#444655]">
          Showing{" "}
          <strong className="text-[#1D1B18]">
            {startIdx}–{endIdx}
          </strong>{" "}
          of <strong className="text-[#1D1B18]">{totalItems}</strong>{" "}
          {itemLabel}
        </span>

        <label className="inline-flex items-center gap-2 font-mono text-xs text-[#444655]">
          <span>Show</span>
          <select
            aria-label={`Number of ${itemLabel} per page`}
            value={pageSize}
            onChange={(e) => {
              const nextSize = Number.parseInt(e.target.value, 10);
              if (!Number.isNaN(nextSize)) {
                onPageSizeChange(nextSize);
              }
            }}
            className="px-3 py-1.5 rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-xs font-mono font-semibold text-[#1D1B18] focus:bg-white focus:outline-none focus:border-[#0038C4]"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span>per page</span>
        </label>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-xs font-semibold text-[#1D1B18] hover:bg-[#F3EDE7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {pageNumbers.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-2 font-mono text-xs text-[#747687]"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                aria-current={entry === safePage ? "page" : undefined}
                onClick={() => onPageChange(entry)}
                className={`min-w-[2rem] h-8 px-2.5 rounded-full font-mono text-xs font-bold transition-colors ${
                  entry === safePage
                    ? "bg-[#1D1B18] text-white shadow-sm"
                    : "text-[#444655] hover:bg-[#F3EDE7] hover:text-[#1D1B18]"
                }`}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-xs font-semibold text-[#1D1B18] hover:bg-[#F3EDE7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </nav>
  );
}
