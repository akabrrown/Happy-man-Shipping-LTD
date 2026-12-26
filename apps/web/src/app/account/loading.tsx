export default function AccountLoading() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading portal content">
      <div className="h-9 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-[10px] border border-[#D8DCE6] bg-white" />
        <div className="h-24 animate-pulse rounded-[10px] border border-[#D8DCE6] bg-white" />
        <div className="h-24 animate-pulse rounded-[10px] border border-[#D8DCE6] bg-white" />
      </div>
      <div className="h-44 animate-pulse rounded-[10px] border border-[#D8DCE6] bg-white" />
      <div className="h-32 animate-pulse rounded-[10px] border border-[#D8DCE6] bg-white" />
    </div>
  );
}
