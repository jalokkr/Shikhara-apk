import { API_URL, DEFAULT_TIMEOUT_MS } from './config';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
    public readonly isTimeout: boolean = false,
    public readonly isNetwork: boolean = false
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
  baseUrl?: string;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    token,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    baseUrl = API_URL,
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        const errJson = (await response.json()) as { detail?: string };
        if (errJson?.detail) detail = String(errJson.detail);
      } catch {
        // Ignore non-JSON error bodies.
      }
      throw new ApiError(detail, response.status);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('Request timed out', null, true, false);
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Network error',
      null,
      false,
      true
    );
  } finally {
    clearTimeout(timer);
  }
}
