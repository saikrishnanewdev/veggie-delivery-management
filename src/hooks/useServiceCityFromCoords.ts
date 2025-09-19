import { useEffect, useState } from 'react';
import { getCityFromPincode } from '@/lib/pincodeToCity';

// Returns { city, pincode, loading, error }
export function useServiceCityFromCoords(lat?: number, lng?: number) {
  const [city, setCity] = useState<string | null>(null);
  const [pincode, setPincode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof lat === 'number' && typeof lng === 'number') {
      setLoading(true);
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`)
        .then(res => res.json())
        .then(data => {
          const pin = data.address?.postcode || null;
          setPincode(pin);
          if (pin) {
            const mappedCity = getCityFromPincode(pin);
            setCity(mappedCity);
          } else {
            setCity(null);
          }
          setLoading(false);
        })
        .catch(() => {
          setError('Could not fetch pincode/city');
          setLoading(false);
        });
    } else {
      setCity(null);
      setPincode(null);
    }
  }, [lat, lng]);

  return { city, pincode, loading, error };
}
