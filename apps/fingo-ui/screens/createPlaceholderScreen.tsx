import PlaceholderScreen from '@/components/ui/PlaceholderScreen';

export function createPlaceholderScreen(title: string, subtitle?: string) {
  return function PlaceholderRouteScreen() {
    return <PlaceholderScreen title={title} subtitle={subtitle} />;
  };
}
