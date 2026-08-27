import type { Corridor, LngLat } from "../types.js";
import { makeCorridor } from "../corridor.js";

/** One recorded/synthetic GPS fix. `point` is null during a dropout. */
export interface TraceFix {
  point: LngLat | null;
  tSec: number;
  accuracyM: number;
  speedMps: number;
}

export interface TraceCase {
  name: string;
  corridor: Corridor;
  route: LngLat[];
  fixes: TraceFix[];
  baseBufferKmh: number;
  trackingStartedLate?: boolean;
  expect: {
    finalStatus?: string;
    finalAvgKmhApprox?: [number, number];
    everOver?: boolean;
    lowConfidence?: boolean;
  };
}

function lerp(a: LngLat, b: LngLat, f: number): LngLat {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Straight-line synthetic drive at constant speed along entry→exit. */
function constantSpeedTrace(
  entry: LngLat,
  exit: LngLat,
  lengthM: number,
  speedKmh: number,
  dtSec: number,
  accuracyM: number,
): TraceFix[] {
  const speedMps = speedKmh / 3.6;
  const fixes: TraceFix[] = [];
  let t = 0;
  let distance = 0;
  while (distance < lengthM) {
    const f = distance / lengthM;
    fixes.push({ point: lerp(entry, exit, f), tSec: t, accuracyM, speedMps });
    t += dtSec;
    distance = speedMps * t;
  }
  fixes.push({ point: exit, tSec: lengthM / speedMps, accuracyM, speedMps });
  return fixes;
}

// --- Matakana golden corridor (real figures: 4889 m, 80 km/h) --------------
const MATAKANA_ENTRY: LngLat = [174.71, -36.4];
const MATAKANA_EXIT: LngLat = [174.71, -36.356033]; // ≈ 4889 m north
export const MATAKANA_ROUTE: LngLat[] = [MATAKANA_ENTRY, MATAKANA_EXIT];

export const MATAKANA_CORRIDOR: Corridor = makeCorridor({
  id: "matakana-golden",
  nztaRef: "E000001",
  directionLabel: "Warkworth → Matakana",
  entry: MATAKANA_ENTRY,
  exit: MATAKANA_EXIT,
  segments: [{ lengthM: 4889, speedLimitKmh: 80 }],
  isEnforcing: true,
});

// --- Multi-limit corridor (100 then 50) ------------------------------------
const MULTI_ENTRY: LngLat = [174.75, -36.8];
const MULTI_EXIT: LngLat = [174.75, -36.782024]; // ≈ 2000 m north
export const MULTI_ROUTE: LngLat[] = [MULTI_ENTRY, MULTI_EXIT];

export const MULTI_LIMIT_CORRIDOR: Corridor = makeCorridor({
  id: "multi-limit",
  nztaRef: "E000002",
  directionLabel: "Test multi-limit",
  entry: MULTI_ENTRY,
  exit: MULTI_EXIT,
  segments: [
    { lengthM: 1000, speedLimitKmh: 100 },
    { lengthM: 1000, speedLimitKmh: 50 },
  ],
  isEnforcing: true,
});

function multiLimitTrace(): TraceFix[] {
  // Legal drive with margin: 90 km/h in the 100 zone, 45 km/h in the 50 zone.
  const midPoint: LngLat = [MULTI_ENTRY[0], (MULTI_ENTRY[1] + MULTI_EXIT[1]) / 2];
  const fast = constantSpeedTrace(MULTI_ENTRY, midPoint, 1000, 90, 2, 6);
  const slow = constantSpeedTrace(midPoint, MULTI_EXIT, 1000, 45, 2, 6);
  const offset = fast[fast.length - 1]!.tSec;
  const slowShifted = slow.map((f) => ({ ...f, tSec: f.tSec + offset }));
  return [...fast.slice(0, -1), ...slowShifted];
}

function tunnelDropoutTrace(): TraceFix[] {
  // Legal ~76 km/h drive, but the middle third has no GPS fix (tunnel).
  const base = constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 76, 5, 8);
  return base.map((f, i) => {
    const frac = i / base.length;
    if (frac > 0.33 && frac < 0.66) return { ...f, point: null };
    return f;
  });
}

function parallelRoadTrace(): TraceFix[] {
  // Legal ~76 km/h drive but each fix is nudged ~25 m east (parallel road).
  const base = constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 76, 5, 12);
  const dLng = 25 / (111_320 * Math.cos((-36.4 * Math.PI) / 180));
  return base.map((f) =>
    f.point ? { ...f, point: [f.point[0] + dLng, f.point[1]] as LngLat } : f,
  );
}

export const TRACE_CASES: TraceCase[] = [
  {
    name: "matakana-golden",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    // Drive 78 km/h — clearly under the 80 limit (known-answer legal pass).
    fixes: constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 78, 5, 6),
    baseBufferKmh: 0,
    expect: { finalStatus: "LEGAL", finalAvgKmhApprox: [77, 79], everOver: false },
  },
  {
    name: "multi-limit",
    corridor: MULTI_LIMIT_CORRIDOR,
    route: MULTI_ROUTE,
    fixes: multiLimitTrace(),
    baseBufferKmh: 0,
    expect: { finalStatus: "LEGAL", finalAvgKmhApprox: [55, 65], everOver: false },
  },
  {
    name: "over-cannot-recover",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    // 100 km/h through an 80 zone → over, cannot recover.
    fixes: constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 100, 5, 6),
    baseBufferKmh: 3,
    expect: { finalStatus: "OVER_CANNOT_RECOVER", everOver: true },
  },
  {
    name: "tunnel-dropout",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    fixes: tunnelDropoutTrace(),
    baseBufferKmh: 3,
    expect: { finalStatus: "LEGAL", everOver: false },
  },
  {
    name: "parallel-road",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    fixes: parallelRoadTrace(),
    baseBufferKmh: 3,
    expect: { finalStatus: "LEGAL", everOver: false },
  },
  {
    name: "joined-late",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    fixes: constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 80, 5, 6),
    baseBufferKmh: 3,
    trackingStartedLate: true,
    expect: { finalStatus: "UNAVAILABLE" },
  },
  {
    name: "poor-signal",
    corridor: MATAKANA_CORRIDOR,
    route: MATAKANA_ROUTE,
    fixes: constantSpeedTrace(MATAKANA_ENTRY, MATAKANA_EXIT, 4889, 80, 5, 60),
    baseBufferKmh: 3,
    expect: { lowConfidence: true },
  },
];
