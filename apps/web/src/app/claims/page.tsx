import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function ClaimsPage() {
  return <PolicyPageView slug="claims" />;
}
