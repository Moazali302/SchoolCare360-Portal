import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { GeoPoint } from '@app/core/models/geo.model';
import { CAMPUS_RADIUS, CampusLocation } from '@app/core/models/school-settings.model';
import { GeocodingService, PlaceResult } from '@app/core/services/geocoding.service';
import { LocationService } from '@app/core/services/location.service';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import { CampusMapComponent } from '@app/shared/components/campus-map/campus-map';
import { toGeoPoint } from '@app/shared/utlis/geo.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { fieldError, notBlank } from '../settings-form.util';

/** Above this the pin may be off by more than the campus itself. */
const POOR_ACCURACY_M = 100;

/** Teachers check in against this pin and radius. */
@Component({
  selector: 'app-campus-location',
  standalone: true,
  imports: [ReactiveFormsModule, CampusMapComponent],
  templateUrl: './campus-location.html',
  styleUrl: './campus-location.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampusLocationComponent {
  private readonly settingsService = inject(SchoolSettingsService);
  private readonly locationService = inject(LocationService);
  private readonly geocodingService = inject(GeocodingService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);

  readonly radiusLimits = CAMPUS_RADIUS;
  readonly fieldError = fieldError;
  readonly form = this.formBuilder.nonNullable.group({
    campusName: ['', [notBlank, Validators.maxLength(150)]],
    address: ['', [notBlank, Validators.maxLength(255)]],
    latitude: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    radius: [CAMPUS_RADIUS.presets[1] as number],
    checkInTime: ['', Validators.required],
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  private readonly campus = signal<CampusLocation | null>(null);
  readonly isLoaded = computed(() => !!this.campus());
  readonly loadError = signal('');
  readonly isSaving = signal(false);
  readonly isLocating = signal(false);
  readonly isSearching = signal(false);
  /** Null until an address has been searched. */
  readonly places = signal<PlaceResult[] | null>(null);

  readonly pin = computed(() => {
    const { latitude = null, longitude = null } = this.value();
    const isValid =
      latitude !== null &&
      longitude !== null &&
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180;
    return isValid ? { latitude, longitude } : null;
  });
  readonly radius = computed(() => this.value().radius ?? CAMPUS_RADIUS.presets[1]);
  readonly radiusPercent = computed(
    () => ((this.radius() - CAMPUS_RADIUS.min) * 100) / (CAMPUS_RADIUS.max - CAMPUS_RADIUS.min),
  );
  readonly canReset = computed(() => {
    this.value();
    return this.form.dirty && !this.isSaving();
  });
  readonly canSave = this.canReset;

  private search?: Subscription;

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.settingsService
      .getCampus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.showCampus(data),
        error: (error: unknown) =>
          this.loadError.set(getHttpErrorMessage(error, 'Unable to load the campus location.')),
      });
  }

  reset(): void {
    const campus = this.campus();
    if (campus) this.showCampus(campus);
  }

  save(): void {
    this.form.markAllAsTouched();
    const { latitude, longitude, ...details } = this.form.getRawValue();
    if (latitude === null || longitude === null) {
      this.toaster.error('Set the campus location on the map first.');
      return;
    }
    if (this.form.invalid) {
      this.toaster.error('Please correct the highlighted fields.');
      return;
    }
    if (this.isSaving()) return;

    this.isSaving.set(true);
    this.settingsService
      .updateCampus({ ...details, latitude, longitude })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.showCampus(data);
          this.toaster.success('Campus location saved. Teachers now check in against it.');
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  setPin({ latitude, longitude }: GeoPoint): void {
    // Six decimals are about 10 cm.
    this.form.patchValue({ latitude: round(latitude), longitude: round(longitude) });
    this.markChanged();
  }

  setRadius(radius: number): void {
    this.form.patchValue({ radius });
    this.markChanged();
  }

  async useCurrentLocation(): Promise<void> {
    if (this.isLocating()) return;
    this.isLocating.set(true);
    try {
      const position = await this.locationService.getCurrentPosition();
      this.setPin(position);
      if (position.accuracy > POOR_ACCURACY_M) {
        this.toaster.warning(
          `Your location is only accurate to ${position.accuracy} m. Check the pin on the map.`,
        );
      }
    } catch (error) {
      this.toaster.error((error as Error).message);
    } finally {
      this.isLocating.set(false);
    }
  }

  searchAddress(text: string): void {
    const address = text.trim();
    if (!address) return;
    this.search?.unsubscribe();
    this.isSearching.set(true);
    this.search = this.geocodingService
      .search(address)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSearching.set(false)),
      )
      .subscribe({
        next: (places) => this.places.set(places),
        error: () => this.toaster.error('Address search is not available right now. Drop the pin on the map instead.'),
      });
  }

  choosePlace(place: PlaceResult): void {
    this.setPin(place);
    this.places.set(null);
  }

  private showCampus(campus: CampusLocation): void {
    this.campus.set(campus);
    this.form.reset({ ...campus, ...(toGeoPoint(campus) ?? { latitude: null, longitude: null }) });
  }

  /** Changes made on the map do not mark the form as edited by themselves. */
  private markChanged(): void {
    this.form.markAsDirty();
    this.form.updateValueAndValidity();
  }
}

const round = (degrees: number): number => Number(degrees.toFixed(6));
