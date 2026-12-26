import { Injectable } from '@angular/core';
import { DevicePosition } from '../models/geo.model';

const TIMEOUT_MS = 20_000;

/** Shown to the user, keyed by GeolocationPositionError.code. */
const MESSAGES: Record<number, string> = {
  1: 'Location access is blocked. Allow location for this site in your browser and try again.',
  2: 'Your location could not be found. Turn on GPS or Wi-Fi and try again.',
  3: 'Finding your location took too long. Move near a window and try again.',
};

@Injectable({ providedIn: 'root' })
export class LocationService {
  /** A fresh, precise position of this device; rejects with a readable message. */
  getCurrentPosition(): Promise<DevicePosition> {
    if (!('geolocation' in navigator)) {
      return Promise.reject(new Error('This browser cannot share your location.'));
    }
    return new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(
        ({ coords }) =>
          resolve({
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: Math.round(coords.accuracy),
          }),
        ({ code }) => reject(new Error(MESSAGES[code] ?? MESSAGES[2])),
        { enableHighAccuracy: true, timeout: TIMEOUT_MS, maximumAge: 0 },
      ),
    );
  }
}
