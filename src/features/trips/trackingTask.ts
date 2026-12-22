import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { newId } from '@/core/uuid';
import { ensureDatabaseReady } from '@/db/migrations';
import { getActiveTrip, insertTrackPoint } from '@/db/repos/tripsRepo';

export const LOCATION_TASK_NAME = 'shikhara-background-trip-tracking';

const MOVING_INTERVAL_MS = 12_000; // 10–15s when moving
const LOW_BATTERY_INTERVAL_MS = 60_000; // slower when battery < 20%
const STILL_INTERVAL_MS = 45_000;
const LOW_BATTERY_THRESHOLD = 0.2;

export function selectSamplingIntervalMs(
  batteryLevel: number,
  speedMps: number | null
): number {
  if (batteryLevel >= 0 && batteryLevel < LOW_BATTERY_THRESHOLD) {
    return LOW_BATTERY_INTERVAL_MS;
  }
  if (speedMps !== null && speedMps < 0.4) {
    return STILL_INTERVAL_MS;
  }
  return MOVING_INTERVAL_MS;
}

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[trackingTask] Location error:', error.message);
    return;
  }
  if (!data) return;

  const { locations } = data as { locations: Location.LocationObject[] };
  if (!locations || locations.length === 0) return;

  try {
    ensureDatabaseReady();
    const activeTrip = getActiveTrip();
    if (!activeTrip) return;

    for (const loc of locations) {
      insertTrackPoint({
        id: newId(),
        trip_id: activeTrip.id,
        recorded_at: new Date(loc.timestamp).toISOString(),
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        alt: loc.coords.altitude ?? null,
        accuracy_m: loc.coords.accuracy ?? null,
      });
    }
  } catch (err) {
    console.warn('[trackingTask] Failed saving track points:', err);
  }
});

export async function startTripBackgroundTracking(): Promise<boolean> {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return false;

  const bg = await Location.getBackgroundPermissionsAsync();
  if (!bg.granted) return false;

  let batteryLevel = 1;
  try {
    batteryLevel = await Battery.getBatteryLevelAsync();
  } catch {
    batteryLevel = 1;
  }

  const timeInterval = selectSamplingIntervalMs(batteryLevel, null);
  const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (alreadyStarted) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }

  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy:
      batteryLevel < LOW_BATTERY_THRESHOLD
        ? Location.Accuracy.Balanced
        : Location.Accuracy.High,
    timeInterval,
    distanceInterval: batteryLevel < LOW_BATTERY_THRESHOLD ? 50 : 10,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Shikhara trip tracking active',
      notificationBody: 'Recording trail position offline for your safety check-in.',
      notificationColor: '#0f766e',
    },
  });
  return true;
}

export async function stopTripBackgroundTracking(): Promise<void> {
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (started) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
  } catch {
    // Task may not be registered on non-native test environments.
  }
}
