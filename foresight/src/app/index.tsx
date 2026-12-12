import { Redirect } from 'expo-router';
import { useApp } from '../state/store';

/** Entry: onboarding until a workspace is chosen, guided setup for a new personal plan, then the tabs. */
export default function Index() {
  const data = useApp((s) => s.data);
  if (!data) return <Redirect href="/onboarding" />;
  if (data.workspace === 'personal' && !data.prefs.setupComplete) return <Redirect href="/onboarding/setup" />;
  return <Redirect href="/(tabs)" />;
}
