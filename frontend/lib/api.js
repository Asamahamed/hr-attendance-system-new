// Small fetch wrapper: sends the cookie, parses JSON, and turns API errors into ApiError.
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details || [];
  }
  /** Error message for one form field, if the server sent one. */
  field(name) {
    return this.details.find((d) => d.field === name)?.message;
  }
}

export async function api(path, { method = 'GET', body, query } = {}) {
  const qs = query ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null))}` : '';
  let res;
  try {
    res = await fetch(`/api${path}${qs}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = data.error || {};
    const message = res.status >= 500 && !e.message ? 'The server is starting or busy. Please try again in a moment.' : e.message || 'Something went wrong.';
    throw new ApiError(res.status, e.code || 'ERROR', message, e.details);
  }
  return data;
}
