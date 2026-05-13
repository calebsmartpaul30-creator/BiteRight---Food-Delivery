import { useState, useEffect } from "react";

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  error: string | null;
  loading: boolean;
}

// Default: Lagos, Nigeria
const DEFAULT_LAT = 6.5244;
const DEFAULT_LNG = 3.3792;

export const useGeolocation = () => {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState({ latitude: DEFAULT_LAT, longitude: DEFAULT_LNG, error: "Geolocation not supported", loading: false });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, error: null, loading: false });
      },
      (err) => {
        setState({ latitude: DEFAULT_LAT, longitude: DEFAULT_LNG, error: err.message, loading: false });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  return state;
};

// Haversine formula: distance in km between two lat/lng points
export const getDistanceKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Delivery fee: ₦350 base + ₦150/km, min ₦500, max ₦2,000
export const calculateDeliveryFee = (distanceKm: number): number => {
  const fee = Math.round(350 + distanceKm * 150);
  return Math.max(500, Math.min(2000, fee));
};
