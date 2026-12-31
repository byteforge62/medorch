export class ApiClientError extends Error {
  status: number;
  details?: unknown;
  requestId?: string;

  constructor(
    message: string,
    status: number,
    details?: unknown,
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  details?: unknown;
  requestId?: string;
};

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...options?.headers,
  };

  const config: RequestInit = {
    ...options,
    headers,
  };

  const response = await fetch(url, config);

  let json: ApiResponse<T>;
  try {
    json = await response.json();
  } catch {
    throw new ApiClientError(
      `HTTP Error ${response.status}: ${response.statusText}`,
      response.status,
    );
  }

  if (!response.ok || json.success === false) {
    throw new ApiClientError(
      json.message || 'An unexpected error occurred',
      response.status,
      json.details,
      json.requestId,
    );
  }

  return json.data as T;
}

// Concurrent GETs for the same key share one in-flight request
const inflightGets = new Map<string, Promise<unknown>>();

// Writes invalidate shared reads so no view reuses a pre-change response
function clearInflightGets() {
  inflightGets.clear();
}

function getShared<T>(url: string, options?: RequestInit): Promise<T> {
  const key = `${url}|${JSON.stringify(options?.headers ?? {})}`;
  const existing = inflightGets.get(key);
  if (existing) return existing as Promise<T>;

  const pending = request<T>(url, {
    ...options,
    method: 'GET',
    cache: 'no-store',
  }).finally(() => {
    inflightGets.delete(key);
  });
  inflightGets.set(key, pending);
  return pending;
}

function write<T>(
  url: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  options?: RequestInit,
): Promise<T> {
  clearInflightGets();

  return request<T>(url, {
    ...options,
    method,
    body: body ? JSON.stringify(body) : undefined,
  }).finally(clearInflightGets);
}

export const apiClient = {
  get: <T>(url: string, options?: RequestInit) => getShared<T>(url, options),

  post: <T>(url: string, body?: unknown, options?: RequestInit) =>
    write<T>(url, 'POST', body, options),

  put: <T>(url: string, body?: unknown, options?: RequestInit) =>
    write<T>(url, 'PUT', body, options),

  patch: <T>(url: string, body?: unknown, options?: RequestInit) =>
    write<T>(url, 'PATCH', body, options),

  delete: <T>(url: string, options?: RequestInit) =>
    write<T>(url, 'DELETE', undefined, options),
};
