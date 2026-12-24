import { PolicyPageView } from "@/components/PolicyPageView";
export const revalidate = 3600;
export default function CustomsDutiesPage() {
  return <PolicyPageView slug="customs-duties" />;
}
