import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function DeliveryStoragePage() {
  return <PolicyPageView slug="delivery-storage" />;
}
