import type { Metadata } from "next";
import Link from "next/link";
import { getNextDepartures } from "@/lib/public-data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Gallery & Departure Schedule",
  description: "Weekly UK-to-Ghana departure schedule and operational updates from Happy Men Shipping Ltd.",
};

export default async function GalleryPage() {
  const departures = await getNextDepartures();

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">UPDATES &amp; SCHEDULE</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">
        Departure schedule &amp; warehouse gallery
      </h1>

      <section className="mt-8 rounded-[8px] border border-[#D8DCE6] bg-white p-6">
        <h2 className="font-display text-2xl text-[#0A2463]">Upcoming UK departures</h2>
        {departures.length === 0 ? (
          <p className="mt-3 text-sm text-[#56627A]">
            Air and sea freight consignments depart weekly from Freeman&apos;s Yard, LU7 9HL.{" "}
            <Link href="/quote" className="font-semibold text-[#0A2463] underline">
              Request a quote
            </Link>{" "}
            to reserve space on the next sailing or flight.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D8DCE6] text-xs font-condensed text-[#56627A]">
                <tr>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Departs on</th>
                  <th className="py-2 pr-4">Book by</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DCE6]">
                {departures.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4 font-semibold uppercase text-[#0A2463]">{d.mode}</td>
                    <td className="py-3 pr-4 font-data">{d.departs_on}</td>
                    <td className="py-3 pr-4 font-data">{d.book_by ?? "—"}</td>
                    <td className="py-3 text-[#56627A]">{d.note ?? "Weekly consolidation"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        {[
          {
            src: "/images/uk-warehouse.webp",
            w: 1344,
            h: 756,
            label: "UK Warehouse Intake",
            caption: "Package inspection, taping, weighing, and barcode labelling at Freeman's Yard, LU7 9HL.",
          },
          {
            src: "/images/sea-freight.webp",
            w: 1344,
            h: 756,
            label: "Sea Freight Loading",
            caption: "Barrels, export cartons, and household cargo secured with ratchet straps for weekly Tema sailings.",
          },
          {
            src: "/images/uk-collection.webp",
            w: 1344,
            h: 756,
            label: "UK Home & Office Collection",
            caption: "Doorstep pickup across England, straight into our clean transit vans.",
          },
          {
            src: "/images/ghana-delivery.webp",
            w: 1248,
            h: 832,
            label: "Ghana Door-to-Door Handover",
            caption: "Friendly final-mile delivery across Ghana with photo and signature proof of delivery.",
          },
        ].map((photo) => (
          <figure key={photo.src} className="hms-bezel-shell">
            <div className="hms-bezel-core overflow-hidden h-full">
              <div className="aspect-[16/10] bg-[#EEF2F8] overflow-hidden">
                <img
                  src={photo.src}
                  alt={photo.caption}
                  width={photo.w}
                  height={photo.h}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
              <figcaption className="p-5">
                <p className="font-condensed text-xs text-[#C9A24B]">{photo.label}</p>
                <p className="mt-1 text-sm text-[#0E1A33]">{photo.caption}</p>
              </figcaption>
            </div>
          </figure>
        ))}
      </section>
    </div>
  );
}
