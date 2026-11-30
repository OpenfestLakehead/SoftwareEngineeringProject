import { Suspense } from "react";
import CheckoutSuccessClient from "@/app/checkout/success/components/CheckoutSuccessClient";

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ session_id?: string }>;
}

function CheckoutSuccessSkeleton() {
  return (
    <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-10 text-center shadow-sm space-y-4">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
      <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
        Loading order verification...
      </p>
    </div>
  );
}

async function CheckoutSuccessContent({
  searchParams,
}: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const sessionId = params.session_id ?? null;
  return <CheckoutSuccessClient sessionId={sessionId} />;
}

export default function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  return (
    <main className="min-h-[70vh] w-full bg-[#FAF8F5] flex items-center justify-center px-6 py-16">
      <Suspense fallback={<CheckoutSuccessSkeleton />}>
        <CheckoutSuccessContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
