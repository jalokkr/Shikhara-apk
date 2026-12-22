import { apiRequest } from '@/core/api';
import { useAuthStore } from '@/features/auth/authStore';

export interface GroupMember {
  user_id: string;
  phone: string;
  display_name: string | null;
  role: 'leader' | 'member';
  joined_at: string;
  last_lat: number | null;
  last_lon: number | null;
  last_seen: string | null;
}

export interface GroupSummary {
  id: string;
  name: string;
  owner_id: string;
  trip_id: string | null;
  join_code: string;
  qr_payload: string;
  role: 'leader' | 'member';
  member_count: number;
  created_at: string;
}

export interface GroupDetail {
  id: string;
  name: string;
  owner_id: string;
  trip_id: string | null;
  join_code: string;
  join_token: string;
  qr_payload: string;
  is_active: boolean;
  created_at: string;
  members: GroupMember[];
}

/** Extracts the join token from a scanned `shikhara://join?token=...` QR string. */
export function parseJoinQrPayload(raw: string): { join_token?: string; join_code?: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/[?&]token=([^&\s]+)/i);
  if (match?.[1]) {
    return { join_token: decodeURIComponent(match[1]) };
  }
  if (/^[A-Za-z0-9]{6,12}$/.test(trimmed)) {
    return { join_code: trimmed.toUpperCase() };
  }
  return { join_token: trimmed };
}

export async function listMyGroups(): Promise<GroupSummary[]> {
  const token = useAuthStore.getState().token;
  return apiRequest<GroupSummary[]>('/v1/groups', { token });
}

export async function createGroup(name: string): Promise<GroupDetail> {
  const token = useAuthStore.getState().token;
  return apiRequest<GroupDetail>('/v1/groups', {
    method: 'POST',
    token,
    body: { name: name.trim() },
  });
}

export async function joinGroup(input: {
  join_token?: string;
  join_code?: string;
}): Promise<GroupDetail> {
  const token = useAuthStore.getState().token;
  return apiRequest<GroupDetail>('/v1/groups/join', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function getGroupDetail(groupId: string): Promise<GroupDetail> {
  const token = useAuthStore.getState().token;
  return apiRequest<GroupDetail>(`/v1/groups/${encodeURIComponent(groupId)}`, { token });
}

export async function shareLocationWithGroup(
  groupId: string,
  lat: number,
  lon: number
): Promise<GroupDetail> {
  const token = useAuthStore.getState().token;
  return apiRequest<GroupDetail>(`/v1/groups/${encodeURIComponent(groupId)}/location`, {
    method: 'POST',
    token,
    body: { lat, lon, recorded_at: new Date().toISOString() },
  });
}

export async function leaveGroup(groupId: string): Promise<void> {
  const token = useAuthStore.getState().token;
  await apiRequest(`/v1/groups/${encodeURIComponent(groupId)}/leave`, {
    method: 'POST',
    token,
  });
}
