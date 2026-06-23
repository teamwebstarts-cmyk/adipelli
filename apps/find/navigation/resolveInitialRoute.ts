/** Logged-in users keep an explicit post-auth route (e.g. AgeVerification). */
export function resolveSafeInitialRoute(
  initialRoute: string,
  isLoggedIn: boolean,
): string {
  return initialRoute || (isLoggedIn ? "AppTabs" : "Onboarding");
}
