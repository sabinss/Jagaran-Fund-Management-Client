import DashboardOverview from "@/components/dashboard/dashboard-overview";

/**
 * The overview reads auth state on the client, so it can't render during
 * prerender. Opting out of instant-navigation validation for this segment is
 * the documented fix for auth-gated segments.
 */
export const instant = false;

export default function DashboardPage() {
  return <DashboardOverview />;
}
