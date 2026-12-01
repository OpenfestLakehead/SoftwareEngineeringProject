"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PaginationBar from "@/components/ui/PaginationBar";

interface ExploreEventsPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions: readonly number[];
}

export default function ExploreEventsPagination({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions,
}: ExploreEventsPaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigateWith = useCallback(
    (nextPage: number, nextPageSize: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("eventId");
      params.set("page", String(nextPage));
      params.set("pageSize", String(nextPageSize));
      const qs = params.toString();
      router.push(qs ? `/events?${qs}` : "/events");
    },
    [router, searchParams],
  );

  return (
    <PaginationBar
      currentPage={currentPage}
      totalItems={totalItems}
      pageSize={pageSize}
      pageSizeOptions={pageSizeOptions}
      itemLabel="events"
      onPageChange={(nextPage) => navigateWith(nextPage, pageSize)}
      onPageSizeChange={(nextSize) => navigateWith(1, nextSize)}
    />
  );
}
