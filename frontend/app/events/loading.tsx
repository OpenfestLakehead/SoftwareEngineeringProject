export default function EventsLoading() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#1D1B18]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
        <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#747687]">
          Loading upcoming gatherings...
        </p>
      </div>
    </main>
  );
}
