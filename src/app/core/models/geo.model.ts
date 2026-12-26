export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface DevicePosition extends GeoPoint {
  /** Metres, as reported by the device. */
  accuracy: number;
}
