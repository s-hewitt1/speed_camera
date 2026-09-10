import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  type AppSnapshot,
  type SafetyBufferKmh,
  type SpeedUnits,
  type UserSettings,
  clampAlertDistanceM,
  defaultSnapshot,
  deleteTrip,
  togglePack,
} from "./models";
import { loadSnapshot, saveSnapshot, clearSnapshot } from "./persist";

interface AppStateValue {
  snap: AppSnapshot;
  completeOnboarding: () => void;
  patchSettings: (patch: Partial<UserSettings>) => void;
  setBuffer: (bufferKmh: SafetyBufferKmh) => void;
  setAlertDistance: (metres: number) => void;
  setUnits: (units: SpeedUnits) => void;
  removeTrip: (id: string) => void;
  clearTrips: () => void;
  toggleOfflinePack: (id: string) => void;
  resetAllData: () => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [snap, setSnap] = useState<AppSnapshot>(() => loadSnapshot());

  useEffect(() => {
    saveSnapshot(snap);
  }, [snap]);

  const completeOnboarding = useCallback(() => {
    setSnap((s) => ({ ...s, onboarded: true }));
  }, []);

  const patchSettings = useCallback((patch: Partial<UserSettings>) => {
    setSnap((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const setBuffer = useCallback((bufferKmh: SafetyBufferKmh) => {
    setSnap((s) => ({ ...s, settings: { ...s.settings, bufferKmh } }));
  }, []);

  const setAlertDistance = useCallback((metres: number) => {
    setSnap((s) => ({
      ...s,
      settings: { ...s.settings, alertDistanceM: clampAlertDistanceM(metres) },
    }));
  }, []);

  const setUnits = useCallback((units: SpeedUnits) => {
    setSnap((s) => ({ ...s, settings: { ...s.settings, units } }));
  }, []);

  const removeTrip = useCallback((id: string) => {
    setSnap((s) => ({ ...s, trips: deleteTrip(s.trips, id) }));
  }, []);

  const clearTrips = useCallback(() => {
    setSnap((s) => ({ ...s, trips: [] }));
  }, []);

  const toggleOfflinePack = useCallback((id: string) => {
    setSnap((s) => ({ ...s, downloadedPackIds: togglePack(s.downloadedPackIds, id) }));
  }, []);

  const resetAllData = useCallback(() => {
    clearSnapshot();
    setSnap(defaultSnapshot());
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({
      snap,
      completeOnboarding,
      patchSettings,
      setBuffer,
      setAlertDistance,
      setUnits,
      removeTrip,
      clearTrips,
      toggleOfflinePack,
      resetAllData,
    }),
    [
      snap,
      completeOnboarding,
      patchSettings,
      setBuffer,
      setAlertDistance,
      setUnits,
      removeTrip,
      clearTrips,
      toggleOfflinePack,
      resetAllData,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
