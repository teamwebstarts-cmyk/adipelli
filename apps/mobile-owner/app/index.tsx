import { Redirect } from 'expo-router';

// Root index redirects to onboarding
export default function Index() {
  // TODO: Check if user is logged in and redirect accordingly
  // For now, always redirect to onboarding
  return <Redirect href="/onboarding" />;
}

