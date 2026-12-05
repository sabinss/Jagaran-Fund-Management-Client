import { SettingsOverview } from "@/components/settings/settings-overview";

/**
 * The settings view is gated on the client (auth state isn't available during
 * prerender), so this segment opts out of instant-navigation validation, as the
 * dashboard does.
 */
export const instant = false;

export default function SettingsPage() {
  return <SettingsOverview />;
}
