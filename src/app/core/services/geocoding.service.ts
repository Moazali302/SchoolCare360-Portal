import { Injectable, inject } from '@angular/core';
import { HttpBackend, HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { GeoPoint } from '../models/geo.model';

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

export interface PlaceResult extends GeoPoint {
  name: string;
}

/**
 * Address search on OpenStreetMap. Its usage policy allows searches the user
 * submits, but no search-as-you-type.
 */
@Injectable({ providedIn: 'root' })
export class GeocodingService {
  /** Without our interceptors, which would send the login token to this third party. */
  private readonly http = new HttpClient(inject(HttpBackend));

  search(address: string): Observable<PlaceResult[]> {
    return this.http
      .get<{ lat: string; lon: string; display_name: string }[]>(SEARCH_URL, {
        params: { q: address, format: 'jsonv2', limit: 5, countrycodes: 'pk' },
      })
      .pipe(
        map((places) =>
          places.map(({ lat, lon, display_name }) => ({
            latitude: Number(lat),
            longitude: Number(lon),
            name: display_name,
          })),
        ),
      );
  }
}
