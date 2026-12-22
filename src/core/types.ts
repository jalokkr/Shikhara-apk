export type EventType = 'REPORT' | 'CONFIRM' | 'DENY';

export type Category =
  | 'RIVER_LEVEL'
  | 'LANDSLIDE_BLOCKED'
  | 'SNOW_ICE'
  | 'BRIDGE'
  | 'WATER_SOURCE'
  | 'SHELTER_CAMP';

export type ConfidenceBucket = 'Low' | 'Medium' | 'High';

export type EventOrigin = 'local' | 'cloud';

export interface ShikharaEvent {
  id: string;
  type: EventType;
  category: Category;
  author_id: string;
  device_id: string;
  observed_at: string; // ISO-8601 UTC
  lat: number;
  lon: number;
  alt: number | null;
  ref_id: string | null;
  payload: Record<string, unknown>;
  local_photo_uri?: string | null;
  origin: EventOrigin;
  uploaded: boolean;
}

export interface ServerEvent {
  seq: number;
  id: string;
  type: EventType;
  category: Category;
  author_id: string;
  device_id: string;
  observed_at: string;
  received_at: string;
  lat: number;
  lon: number;
  alt: number | null;
  ref_id: string | null;
  payload: Record<string, unknown>;
}

export type OutboxKind = 'sos' | 'checkin' | 'trip_pos' | 'report' | 'confirm' | 'deny';

export interface OutboxItem {
  id: string;
  kind: OutboxKind;
  priority: number; // Lower number = sent first
  payload: string; // JSON string
  attempts: number;
  next_retry_at: number; // epoch ms
  created_at: number; // epoch ms
}

export interface EmergencyContact {
  name: string;
  phone?: string | null;
  email?: string | null;
}

export type TripStatus = 'planned' | 'active' | 'overdue' | 'safe' | 'ended';

export interface LocalTrip {
  id: string;
  route_name: string;
  expected_return: string;
  grace_minutes: number;
  status: TripStatus;
  share_token: string;
  family_link: string;
  contacts: EmergencyContact[];
  last_lat: number | null;
  last_lon: number | null;
  last_seen: string | null;
  started_at: string | null;
}

export interface RegionSummary {
  id: string;
  name: string;
  bbox: [number, number, number, number];
  version: string;
  description: string;
}

export interface RegionManifestFile {
  name: string;
  url: string;
  bytes: number;
}

export interface RegionManifest {
  version: string;
  files: RegionManifestFile[];
}

export interface UserProfile {
  id: string;
  phone: string;
  display_name: string | null;
}
