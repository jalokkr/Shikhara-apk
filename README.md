# Shikhara-apk

Offline-first React Native (Expo + TypeScript, Android only) trekking safety app for **Shikhara** (Milestone 1).

> **Important:** `@maplibre/maplibre-react-native` is a native module. **Do NOT use Expo Go.** Run with `expo-dev-client` via `npx expo run:android` or an EAS development build.

## Stack

- Expo (dev-client) + React Native + TypeScript (`strict`) + Expo Router
- `expo-sqlite` with Drizzle ORM (local-first `events`, `outbox`, `track_points`, `trips`, `settings`)
- Zustand for app state
- `@maplibre/maplibre-react-native` behind a `TileSource` abstraction (`src/features/map/tileSource.ts`)
- `expo-location` + `expo-task-manager` + `expo-battery` (foreground service tracking while trip is active)
- `expo-secure-store` (JWT storage), `@react-native-community/netinfo`, `expo-file-system` (resumable downloads), `expo-image-picker` (local-only optional photo)
- `uuid` (v7) + `react-native-get-random-values`
- Jest (`jest-expo`) + ESLint

## Setup & Environment

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure backend URL:

   ```bash
   cp .env.example .env
   ```

   - **Android Emulator:** `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000`
   - **Physical Android Phone (same Wi-Fi):** `EXPO_PUBLIC_API_URL=http://<YOUR_LAPTOP_LAN_IP>:8000`

## Building & Running on Android (Dev Client)

### Option A — Local Android Build (requires JDK 17 + Android Studio SDK)

```bash
npx expo prebuild --platform android
npx expo run:android
```

### Option B — EAS Development Build (no local Android SDK needed)

```bash
npm install -g eas-cli
eas login
eas build --profile development --platform android
npx expo start --dev-client
```

## Verification Commands

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint app src tests
npm test            # jest (confidence vectors, sync engine, geo helpers)
```

## Offline Map Tiles & Fallback Notes

Map tiles sit behind `src/features/map/tileSource.ts`:
- `createOsmDevTileSource()`: online OpenStreetMap raster tiles (**dev prototype only** — respect OSM tile policy).
- `createOfflinePackTileSource(localFileUri)`: points MapLibre at a downloaded `.pmtiles` or `.mbtiles` pack file.

If native `pmtiles://` / `mbtiles://` loading fails on your Android device build, fall back to MapLibre's built-in `OfflineManager.createPack()` (downloads a bounded region while online before heading to the trailhead) or serve cached tiles from a local directory template `file://.../{z}/{x}/{y}.png`.

## Android Permissions Used

Explained in-app via `PermissionPrimerModal` before OS prompts:
- `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`: pin hazard reports & show live position on map.
- `ACCESS_BACKGROUND_LOCATION`: continue recording trip GPS points with screen locked.
- `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_LOCATION` / `POST_NOTIFICATIONS`: persistent Android notification while a trip is active.

## Shared Confidence Test Vectors

`tests/vectors/confidence.json` is an exact copy of `Shikhara-server/tests/vectors/confidence.json`. Both `jest` (app) and `pytest` (server) run the same vectors to guarantee identical decay, corroboration, denial penalty, and 150 m matching behavior.

## Milestone 1 Non-Goals

Not built yet: phone-to-phone sharing, QR group joining, advisor, fall detection, photo upload/check, chatbot, signatures/encryption, iOS, payments, group mode.
