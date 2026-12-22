import { API_URL, DEFAULT_TIMEOUT_MS } from '@/core/config';
import { ApiError } from '@/core/api';

export interface PhotoUploadResult {
  event_id: string;
  photo_url: string;
  bytes: number;
}

function inferMimeAndName(localUri: string): { mime: string; name: string } {
  const lower = localUri.toLowerCase();
  if (lower.endsWith('.png')) return { mime: 'image/png', name: 'photo.png' };
  if (lower.endsWith('.webp')) return { mime: 'image/webp', name: 'photo.webp' };
  return { mime: 'image/jpeg', name: 'photo.jpg' };
}

/**
 * Multipart upload for a hazard report photo attached locally on the phone.
 */
export async function uploadEventPhoto(
  eventId: string,
  localUri: string,
  token: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS * 2
): Promise<PhotoUploadResult> {
  const { mime, name } = inferMimeAndName(localUri);
  const form = new FormData();
  form.append('file', {
    uri: localUri,
    type: mime,
    name,
  } as unknown as Blob);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}/v1/events/${encodeURIComponent(eventId)}/photo`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new ApiError(`Photo upload failed (${res.status})`, res.status);
    }
    return (await res.json()) as PhotoUploadResult;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('Photo upload timed out', null, true, false);
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Photo upload network error',
      null,
      false,
      true
    );
  } finally {
    clearTimeout(timer);
  }
}
