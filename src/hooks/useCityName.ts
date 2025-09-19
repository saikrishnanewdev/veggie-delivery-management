import { useEffect, useState } from "react";

export function useCityName(lat?: number, lng?: number) {
  const [city, setCity] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof lat === 'number' && typeof lng === 'number') {
      setLoading(true);
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      )
        .then((res) => res.json())
        .then((data) => {
          setCity(
            data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.state ||
              data.address?.county ||
              null
          );
          setLoading(false);
        })
        .catch((e) => {
          setError("Could not fetch city name");
          setLoading(false);
        });
    }
  }, [lat, lng]);

  return { city, loading, error };
}
