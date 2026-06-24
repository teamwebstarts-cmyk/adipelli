import { useEffect, useState } from 'react';
import { useRoute } from '@react-navigation/native';

import { locationService } from '../../../services';
import { hydrateUserLocation } from '../../../services/locationHydration';

/** Resolve lat/lng for Smart Basket screens (route params → locationService → hydrate). */
export function useSmartBasketCoords() {
  const route = useRoute<any>();
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: route.params?.lat,
    lng: route.params?.lng,
  });

  useEffect(() => {
    if (typeof route.params?.lat === 'number' && typeof route.params?.lng === 'number') {
      setCoords({ lat: route.params.lat, lng: route.params.lng });
      return;
    }

    let cancelled = false;

    const syncFromService = () => {
      const current = locationService.getCurrentLocation();
      if (current) {
        setCoords({ lat: current.lat, lng: current.lng });
      }
    };

    syncFromService();

    void (async () => {
      if (!locationService.getCurrentLocation()) {
        await hydrateUserLocation({ requestPermission: false });
      }
      if (!cancelled) syncFromService();
    })();

    const unsubscribe = locationService.subscribe((addr) => {
      if (!addr) return;
      setCoords({ lat: addr.lat, lng: addr.lng });
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [route.params?.lat, route.params?.lng]);

  return coords;
}
