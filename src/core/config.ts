export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://10.0.2.2:8000';

export const DEFAULT_TIMEOUT_MS = 10_000;
export const SYNC_BATCH_SIZE = 50;
export const SYNC_TIMER_INTERVAL_MS = 60_000;
export const NEARBY_PROMPT_RADIUS_METERS = 100;
export const MATCH_RADIUS_METERS = 150;
export const DEFAULT_SAMPLE_REGION_ID = 'sample-valley';

export const DEV_OTP_HINT = '123456';

export const SAMPLE_CENTER: { latitude: number; longitude: number } = {
  latitude: 32.2432,
  longitude: 76.3213,
};

export const SAMPLE_REGION_BBOX: [number, number, number, number] = [
  76.28, 32.22, 76.38, 32.28,
];
