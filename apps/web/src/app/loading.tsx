export default function Loading() {
  return (
    <div
      className="mx-auto max-w-[1280px] px-4 md:px-6 py-14 space-y-10"
      role="status"
      aria-live="polite"
      aria-label="Loading page content"
    >
      {/* Hero / header skeleton */}
      <div className="grid gap-8 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="hms-skeleton h-6 w-36 rounded-full" />
          <div className="hms-skeleton h-12 w-full max-w-xl" />
          <div className="hms-skeleton h-12 w-4/5 max-w-lg" />
          <div className="hms-skeleton h-5 w-3/4 max-w-md mt-2" />
        </div>
        <div className="lg:col-span-5">
          <div className="hms-skeleton h-72 w-full rounded-[1.5rem]" />
        </div>
      </div>

      {/* Cards skeleton */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="hms-skeleton h-52 w-full rounded-[1.25rem]" />
        <div className="hms-skeleton h-52 w-full rounded-[1.25rem]" />
        <div className="hms-skeleton h-52 w-full rounded-[1.25rem]" />
      </div>
    </div>
  );
}
