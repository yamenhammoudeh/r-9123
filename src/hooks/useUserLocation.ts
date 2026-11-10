import { useState, useEffect, useCallback } from 'react';
import { hasLocationConsent, isLocationGranted } from '@/lib/locationConsent';

interface UserLocation {
  lat: number;
  lng: number;
}

// Never prompts on its own: only reads GPS silently when the user already
// allowed it. Call request() from a user action to explain and ask.
export const useUserLocation = () => {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }); setLoading(false); },
      () => setLoading(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const ok = hasLocationConsent() && (await isLocationGranted());
      if (!active) return;
      if (ok) fetchPosition(); else setLoading(false);
    })();
    return () => { active = false; };
  }, [fetchPosition]);

  return { location, error, loading, request: fetchPosition };
};
