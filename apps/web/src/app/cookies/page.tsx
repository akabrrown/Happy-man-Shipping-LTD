import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function CookiesPage() {
  return <PolicyPageView slug="cookies" />;
}
