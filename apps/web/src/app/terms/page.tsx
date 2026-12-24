import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function TermsPage() {
  return <PolicyPageView slug="terms" />;
}
