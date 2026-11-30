import { Suspense } from "react";
import CheckoutCancelClient from "@/app/checkout/cancel/components/CheckoutCancelClient";

interface CheckoutCancelPageProps {
  searchParams: Promise<{ order_id?: string }>;
}

function CheckoutCancelSkeleton() {
  return (
    <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-10 text-center shadow-sm space-y-4">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
      <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
        Loading cancellation status...
      </p>
    </div>
  );
}

async function CheckoutCancelContent({
  searchParams,
}: CheckoutCancelPageProps) {
  const params = await searchParams;
  const parsed = params.order_id ? Number.parseInt(params.order_id, 10) : Number.NaN;
  const orderId = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  return <CheckoutCancelClient orderId={orderId} />;
}

export default function CheckoutCancelPage({
  searchParams,
}: CheckoutCancelPageProps) {
  return (
    <main className="min-h-[70vh] w-full bg-[#FAF8F5] flex items-center justify-center px-6 py-16">
      <Suspense fallback={<CheckoutCancelSkeleton />}>
        <CheckoutCancelContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
