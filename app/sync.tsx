import { useEffect } from 'react';
import { useRouter } from 'expo-router';

/**
 * Target route for incoming `money-trap://sync?d=...` deep links.
 * Redirects immediately to the main tabs while SyncLinkModal handles the payload.
 */
export default function SyncRedirectRoute() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/(tabs)');
  }, [router]);

  return null;
}
