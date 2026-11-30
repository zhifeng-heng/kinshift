import { router, type Href } from 'expo-router';

/**
 * Close the current screen. If it was opened directly (from a link or a notification) there is
 * nothing behind it, so go to a sensible home instead of leaving the user stuck.
 */
export function goBack(fallback: Href = '/roster') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
