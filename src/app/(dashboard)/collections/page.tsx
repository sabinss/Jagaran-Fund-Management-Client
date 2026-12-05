import { MonthlyCollection } from "@/components/collections/monthly-collection";

/**
 * The collection screen depends on the signed-in user's permissions, which only
 * exist on the client, so this segment opts out of instant-navigation
 * validation (same as the dashboard and settings pages).
 */
export const instant = false;

export default function CollectionsPage() {
  return <MonthlyCollection />;
}
