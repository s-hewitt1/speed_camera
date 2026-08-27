/**
 * Location access lives behind an interface so the average-speed engine never
 * touches the platform directly, and Phase-2 background location can drop in
 * without touching the engine (Plan A §7).
 */
export interface LocationFix {
  lng: number;
  lat: number;
  speedMps: number;
  headingDeg: number | null;
  horizontalAccuracyM: number;
  /** Monotonic timestamp in seconds (not wall clock). */
  monotonicSec: number;
}

export type LocationListener = (fix: LocationFix) => void;

export interface LocationProvider {
  start(listener: LocationListener): Promise<void>;
  stop(): void;
}

/** Deterministic provider that replays fixes — used in tests and demos. */
export class MockLocationProvider implements LocationProvider {
  private timer: ReturnType<typeof setInterval> | null = null;
  private index = 0;

  constructor(
    private readonly fixes: LocationFix[],
    private readonly intervalMs = 1000,
  ) {}

  async start(listener: LocationListener): Promise<void> {
    this.index = 0;
    this.timer = setInterval(() => {
      const fix = this.fixes[this.index];
      if (!fix) {
        this.stop();
        return;
      }
      listener(fix);
      this.index += 1;
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
