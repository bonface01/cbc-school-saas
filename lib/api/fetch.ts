export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Thin fetch wrapper shared by every React Query hook: sends JSON,
 * parses JSON, and turns a non-ok response into a thrown ApiError
 * carrying the backend's own error message — so mutation/query error
 * states in the UI show the real reason (e.g. a 409 conflict message)
 * instead of a generic "request failed".
 */
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(body?.error ?? `Request failed with status ${res.status}`, res.status);
  }

  return body as T;
}
