/**
 * Internal units are SI (metres, seconds, m/s). Display converts to km/h or mph.
 * Keeping one conversion path avoids the classic average-speed rounding bugs.
 */
export const MPS_PER_KMH = 1 / 3.6;
export const KMH_PER_MPS = 3.6;
export const MILES_PER_KM = 0.621371;

export function kmhToMps(kmh: number): number {
  return kmh * MPS_PER_KMH;
}

export function mpsToKmh(mps: number): number {
  return mps * KMH_PER_MPS;
}

export function kmhToMph(kmh: number): number {
  return kmh * MILES_PER_KM;
}

export function roundTo(value: number, decimals = 0): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}
