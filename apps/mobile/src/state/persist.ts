import type { AppSnapshot } from "./models";
import { defaultSnapshot } from "./models";

const KEY = "scnz-app-snapshot-v1";

function storage(): Storage | null {
  try {
    if (typeof globalThis.localStorage !== "undefined") return globalThis.localStorage;
  } catch {
    /* Safari private mode */
  }
  return null;
}

export function loadSnapshot(): AppSnapshot {
  const store = storage();
  if (!store) return defaultSnapshot();
  try {
    const raw = store.getItem(KEY);
    if (!raw) return defaultSnapshot();
    const parsed = JSON.parse(raw) as Partial<AppSnapshot>;
    const base = defaultSnapshot();
    return {
      onboarded: Boolean(parsed.onboarded),
      settings: { ...base.settings, ...parsed.settings },
      trips: Array.isArray(parsed.trips) ? parsed.trips : base.trips,
      downloadedPackIds: Array.isArray(parsed.downloadedPackIds)
        ? parsed.downloadedPackIds
        : base.downloadedPackIds,
    };
  } catch {
    return defaultSnapshot();
  }
}

export function saveSnapshot(snap: AppSnapshot): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(snap));
  } catch {
    /* quota */
  }
}

export function clearSnapshot(): void {
  const store = storage();
  store?.removeItem(KEY);
}
