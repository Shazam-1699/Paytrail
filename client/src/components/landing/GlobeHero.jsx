import { Globe3D } from '@/components/ui/3d-globe';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * The landing hero's focal visual: client cities pinned around a slowly turning
 * globe. Markers use initials bubbles rather than avatar images, so the hero
 * pulls nothing from a third-party CDN at runtime.
 */
const CLIENT_CITIES = [
  { lat: 40.7128, lng: -74.006, label: 'New York' },
  { lat: 51.5074, lng: -0.1278, label: 'London' },
  { lat: 35.6762, lng: 139.6503, label: 'Tokyo' },
  { lat: -33.8688, lng: 151.2093, label: 'Sydney' },
  { lat: 48.8566, lng: 2.3522, label: 'Paris' },
  { lat: 28.6139, lng: 77.209, label: 'New Delhi' },
  { lat: -22.9068, lng: -43.1729, label: 'Rio de Janeiro' },
  { lat: 31.2304, lng: 121.4737, label: 'Shanghai' },
  { lat: 25.2048, lng: 55.2708, label: 'Dubai' },
  { lat: -34.6037, lng: -58.3816, label: 'Buenos Aires' },
  { lat: 1.3521, lng: 103.8198, label: 'Singapore' },
  { lat: 37.5665, lng: 126.978, label: 'Seoul' },
  { lat: 6.5244, lng: 3.3792, label: 'Lagos' },
];

export function GlobeHero({ className }) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <Globe3D
      className={className}
      markers={CLIENT_CITIES}
      config={{
        radius: 2,
        showAtmosphere: true,
        atmosphereColor: '#2cbfa7',
        atmosphereIntensity: 12,
        atmosphereBlur: 3,
        bumpScale: 5,
        // Anyone asking for reduced motion gets the globe without the spin.
        autoRotateSpeed: reducedMotion ? 0 : 0.3,
        markerSize: 9,
        pinColor: '#f75c3c',
        pinHoverColor: '#ff9f8c',
        ambientIntensity: 0.55,
        pointLightIntensity: 1.8,
      }}
    />
  );
}

export default GlobeHero;
