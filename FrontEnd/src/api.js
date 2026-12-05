// Calls the HeatShield API; on failure throws an Error with the server message, status and field details
export async function api(path, { method = "GET", body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "include",
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body && !isForm ? JSON.stringify(body) : body,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error?.message || "The server could not be reached");
    err.status = res.status;
    err.details = data.error?.details || [];
    throw err;
  }
  return data;
}

// Turns the server's field details into { field: message } for the Field component; rename maps API names to form names
export const fieldErrors = (err, rename = {}) =>
  Object.fromEntries((err.details || []).map((d) => [rename[d.field] || d.field, d.message]));
