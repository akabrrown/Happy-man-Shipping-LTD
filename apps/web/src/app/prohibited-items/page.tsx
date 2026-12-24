import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function ProhibitedItemsPage() {
  return <PolicyPageView slug="prohibited-items" />;
}
