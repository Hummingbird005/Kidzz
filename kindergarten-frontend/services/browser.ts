export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string[]> = {}) {
    super(message);
  }
}

async function csrfToken() {
  const response = await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
  if (!response.ok) throw new ApiError(response.status, "Serverul nu răspunde.");
  return ((await response.json()) as { token: string }).token;
}

/** Browser calls. A fresh antiforgery token is fetched for every write, so it always matches the session. */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const form = body instanceof FormData;
  if (method !== "GET" && path !== "contact") headers["X-CSRF-TOKEN"] = await csrfToken();
  if (body !== undefined && !form) headers["Content-Type"] = "application/json";
  const response = await fetch(`/api/v1/${path}`, {
    method, headers, credentials: "same-origin",
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const fallback = response.status === 429 ? "Prea multe încercări. Reveniți peste câteva minute."
      : response.status === 403 ? "Nu aveți permisiunea pentru această operațiune."
      : response.status === 413 ? "Fișierul este prea mare." : "A apărut o eroare.";
    throw new ApiError(response.status, problem?.title ?? problem?.detail ?? fallback, problem?.errors ?? {});
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
