import { staticApi } from "./static-api.js"

// `vite build --mode static` makes a site with no server: see src/lib/static-api.js.
const STATIC = import.meta.env.MODE === "static"

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.status = status
    this.body = body
  }
}

export async function api(path, { method = "GET", body, raw } = {}) {
  if (STATIC && path.startsWith("/api/public/")) return staticApi(path, { method, body })
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (raw) return res
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : null
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data)
  return data
}
