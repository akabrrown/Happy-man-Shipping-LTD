import type { Metadata } from "next";
import { TrackSearchForm } from "@/components/TrackSearchForm";

export const metadata: Metadata = {
  title: "Track Shipment",
  description: "Track your UK-to-Ghana shipment with your Happy Men Shipping tracking number.",
};

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-[760px] px-4 py-14">
      <p className="font-condensed text-sm text-[#56627A]">PUBLIC TRACKING</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">Track your shipment</h1>
      <p className="mt-2 text-base text-[#56627A]">
        Enter your HMS tracking number (for example{" "}
        <span className="font-data text-[#0A2463]">HMS-7K3QX9PD2</span>) to see live milestones.
        No login required.
      </p>

      <div className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6">
        <TrackSearchForm />
      </div>
    </div>
  );
}
