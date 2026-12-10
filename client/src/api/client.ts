/** An error from the API, carrying the HTTP status and the server's error code. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  signal?: AbortSignal;
  body?: unknown;
}

type Method = 'GET' | 'POST' | 'DELETE';

/** Call a JSON endpoint under /api. Failures become an ApiError with a user-safe message. */
export async function apiRequest<T>(
  method: Method,
  path: string,
  { signal, body }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      "Can't reach the server. Check your connection and try again.",
    );
  }

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = 'Something went wrong. Please try again.';
    try {
      const data = (await res.json()) as { error?: { code?: string; message?: string } };
      code = data.error?.code ?? code;
      message = data.error?.message ?? message;
    } catch {
      // Non-JSON error body: keep the generic message.
    }
    throw new ApiError(res.status, code, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** GET a JSON endpoint under /api. */
export const apiGet = <T>(path: string, options?: RequestOptions) =>
  apiRequest<T>('GET', path, options);
/** POST a JSON body (or none) to an endpoint under /api. */
export const apiPost = <T>(path: string, body?: unknown) => apiRequest<T>('POST', path, { body });
/** DELETE a resource under /api. */
export const apiDelete = (path: string) => apiRequest<void>('DELETE', path);
