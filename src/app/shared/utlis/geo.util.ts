import { GeoPoint } from '@app/core/models/geo.model';

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance in whole metres; the backend uses the same formula. */
export function distanceInMetres(from: GeoPoint, to: GeoPoint): number {
  const lat = toRadians(to.latitude - from.latitude);
  const lng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(lng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a))));
}

/** The point that many metres east of another one. */
export function pointToTheEast({ latitude, longitude }: GeoPoint, metres: number): GeoPoint {
  const degrees = (metres / (EARTH_RADIUS_M * Math.cos(toRadians(latitude)))) * (180 / Math.PI);
  return { latitude, longitude: longitude + degrees };
}

/** 38 → "38 m", 3240 → "3.2 km" */
export function formatDistance(metres: number): string {
  return metres < 1000 ? `${metres} m` : `${(metres / 1000).toFixed(1)} km`;
}

/** The campus pin, or null while the admin has not set it. */
export function toGeoPoint(place: {
  latitude: number | null;
  longitude: number | null;
}): GeoPoint | null {
  const { latitude, longitude } = place;
  return latitude === null || longitude === null ? null : { latitude, longitude };
}
