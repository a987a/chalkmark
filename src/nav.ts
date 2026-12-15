import { router } from 'expo-router';

/** Back, or to the Log when there's nothing to go back to (the web app can open straight onto a page). */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
