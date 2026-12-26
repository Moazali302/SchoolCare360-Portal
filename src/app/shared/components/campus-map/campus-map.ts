import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  afterNextRender,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type * as Leaflet from 'leaflet';
import { GeoPoint } from '@app/core/models/geo.model';
import { CAMPUS_RADIUS } from '@app/core/models/school-settings.model';
import { distanceInMetres, formatDistance, pointToTheEast } from '@app/shared/utlis/geo.util';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
/** Pakistan, shown until a campus location is set. */
const DEFAULT_VIEW = { center: [30.3753, 69.3451] as [number, number], zoom: 5 };
const NAVY = '#101e5a';
const RED = '#e8594a';

const PIN_SVG =
  '<svg viewBox="0 0 26 34" width="26" height="34"><path d="M13 0C5.8 0 0 5.8 0 13c0 9.2 13 21 13 21s13-11.8 13-21C26 5.8 20.2 0 13 0z" fill="#101e5a"/><circle cx="13" cy="12.5" r="5" fill="#f5b400"/></svg>';

/**
 * Campus pin with its allowed radius, and optionally where a teacher checked
 * in. When editable, the pin and the yellow radius handle can be dragged.
 */
@Component({
  selector: 'app-campus-map',
  standalone: true,
  template: `
    <div #host class="campus-map__canvas"></div>
    @if (hasFailed()) {
      <p class="campus-map__error" role="alert">The map could not be loaded.</p>
    }
  `,
  styleUrls: ['../../../../../node_modules/leaflet/dist/leaflet.css', './campus-map.scss'],
  host: { class: 'campus-map', role: 'group', '[attr.aria-label]': 'label()' },
  // Leaflet creates its own elements, which scoped styles would not reach.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampusMapComponent implements OnDestroy {
  /** Null while the campus location is not set. */
  readonly center = input.required<GeoPoint | null>();
  /** Metres. */
  readonly radius = input.required<number>();
  readonly teacher = input<GeoPoint | null>(null);
  readonly editable = input(false);
  readonly label = input('Campus map');

  readonly centerChange = output<GeoPoint>();
  readonly radiusChange = output<number>();

  readonly hasFailed = signal(false);
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly isReady = signal(false);

  private L?: typeof Leaflet;
  private map?: Leaflet.Map;
  private shapes?: Leaflet.LayerGroup;
  private isDestroyed = false;
  /** The view follows new values, except the ones dragged on the map itself. */
  private draggedCenter: GeoPoint | null = null;
  private fittedTo = '';

  constructor() {
    afterNextRender(() => void this.createMap());
    effect(() => {
      const center = this.center();
      const radius = this.radius();
      const teacher = this.teacher();
      const editable = this.editable();
      if (this.isReady()) this.draw(center, radius, teacher, editable);
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.map?.remove();
  }

  /** Puts the pin in the middle of what the map shows. */
  dropPin(): void {
    if (!this.map) return;
    const { lat, lng } = this.map.getCenter().wrap();
    this.centerChange.emit({ latitude: lat, longitude: lng });
  }

  private async createMap(): Promise<void> {
    try {
      // Loaded on demand, so screens without a map do not pay for it.
      const module = await import('leaflet');
      if (this.isDestroyed) return;
      const L = (this.L = (module as { default?: typeof Leaflet }).default ?? module);
      const map = (this.map = L.map(this.host().nativeElement, { scrollWheelZoom: false }));
      map.attributionControl.setPrefix(false);
      // With a campus set, the first draw picks the view, so only its tiles are loaded.
      if (!this.center()) map.setView(DEFAULT_VIEW.center, DEFAULT_VIEW.zoom);
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
      this.shapes = L.layerGroup().addTo(map);
      this.isReady.set(true);
    } catch {
      this.hasFailed.set(true);
    }
  }

  private draw(
    center: GeoPoint | null,
    radius: number,
    teacher: GeoPoint | null,
    editable: boolean,
  ): void {
    const { L, map, shapes } = this;
    if (!L || !map || !shapes) return;
    shapes.clearLayers();
    if (!center) return;

    const campus = toLatLng(center);
    const circle = L.circle(campus, {
      radius,
      color: NAVY,
      weight: 2,
      dashArray: '6 5',
      fillColor: NAVY,
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(shapes);
    const pin = L.marker(campus, {
      icon: L.divIcon({ className: '', html: PIN_SVG, iconSize: [26, 34], iconAnchor: [13, 34] }),
      draggable: editable,
      interactive: editable,
      keyboard: false,
      zIndexOffset: 500,
    }).addTo(shapes);

    if (editable) this.addEditing(L, shapes, center, radius, circle, pin);
    if (teacher) this.addTeacher(L, shapes, center, teacher);

    const target = JSON.stringify([center, teacher]);
    if (target !== this.fittedTo && !isSamePoint(center, this.draggedCenter)) {
      const bounds = L.latLng(campus).toBounds(radius * 2);
      if (teacher) bounds.extend(toLatLng(teacher));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18, animate: false });
    }
    this.fittedTo = target;
  }

  private addEditing(
    L: typeof Leaflet,
    shapes: Leaflet.LayerGroup,
    center: GeoPoint,
    radius: number,
    circle: Leaflet.Circle,
    pin: Leaflet.Marker,
  ): void {
    const edge = toLatLng(pointToTheEast(center, radius));
    const line = L.polyline([toLatLng(center), edge], {
      color: NAVY,
      weight: 2,
      interactive: false,
    })
      .bindTooltip(formatDistance(radius), {
        permanent: true,
        direction: 'top',
        className: 'campus-map__distance',
      })
      .addTo(shapes);
    const handle = L.marker(edge, {
      icon: L.divIcon({ className: 'campus-map__handle', iconSize: [16, 16] }),
      draggable: true,
      keyboard: false,
      zIndexOffset: 600,
    }).addTo(shapes);

    pin.on('drag', () => {
      const point = toGeoPoint(pin.getLatLng());
      const newEdge = toLatLng(pointToTheEast(point, radius));
      circle.setLatLng(pin.getLatLng());
      handle.setLatLng(newEdge);
      line.setLatLngs([pin.getLatLng(), newEdge]);
    });
    pin.on('dragend', () => {
      this.draggedCenter = toGeoPoint(pin.getLatLng());
      this.centerChange.emit(this.draggedCenter);
    });

    const draggedRadius = () => toRadius(distanceInMetres(center, toGeoPoint(handle.getLatLng())));
    handle.on('drag', () => {
      circle.setRadius(draggedRadius());
      line.setLatLngs([toLatLng(center), toLatLng(pointToTheEast(center, draggedRadius()))]);
      line.setTooltipContent(formatDistance(draggedRadius()));
    });
    handle.on('dragend', () => {
      const newRadius = draggedRadius();
      if (newRadius === radius) handle.setLatLng(edge);
      this.radiusChange.emit(newRadius);
    });
  }

  private addTeacher(
    L: typeof Leaflet,
    shapes: Leaflet.LayerGroup,
    center: GeoPoint,
    teacher: GeoPoint,
  ): void {
    const isInside = distanceInMetres(center, teacher) <= this.radius();
    const color = isInside ? '#17693f' : RED;
    L.polyline([toLatLng(center), toLatLng(teacher)], {
      color,
      weight: 2,
      dashArray: '4 5',
      interactive: false,
    })
      .bindTooltip(formatDistance(distanceInMetres(center, teacher)), {
        permanent: true,
        direction: 'top',
        className: `campus-map__distance campus-map__distance--${isInside ? 'inside' : 'outside'}`,
      })
      .addTo(shapes);
    L.circleMarker(toLatLng(teacher), {
      radius: 7,
      color: '#fff',
      weight: 3,
      fillColor: color,
      fillOpacity: 1,
      interactive: false,
    }).addTo(shapes);
  }
}

const toLatLng = ({ latitude, longitude }: GeoPoint): [number, number] => [latitude, longitude];

const toGeoPoint = ({ lat, lng }: Leaflet.LatLng): GeoPoint => ({ latitude: lat, longitude: lng });

const isSamePoint = (a: GeoPoint, b: GeoPoint | null): boolean =>
  !!b && distanceInMetres(a, b) === 0;

const toRadius = (metres: number): number => {
  const { min, max, step } = CAMPUS_RADIUS;
  return Math.min(max, Math.max(min, Math.round(metres / step) * step));
};
