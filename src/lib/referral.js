// Referral tracking: a QR code at a clinic opens https://www.gonovum.com/?referral=CODE.
// We remember the code in this browser for N days (last referral wins), log one visit per
// session, and attach the code to every form the visitor submits.

const KEY = "gn_referral"
const SESSION = "gn_session"
let memory = null // fallback when storage is blocked

const clean = (v) => String(v || "").trim().slice(0, 80).replace(/[^A-Za-z0-9 _.\-]/g, "")

function read(store, key) {
  try {
    return window[store].getItem(key)
  } catch {
    return null
  }
}
function write(store, key, value) {
  try {
    window[store].setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}

export function sessionId() {
  let id = read("sessionStorage", SESSION)
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36)
    write("sessionStorage", SESSION, id)
  }
  return id
}

export function captureReferral({ param = "referral", days = 30 } = {}) {
  const params = new URLSearchParams(window.location.search)
  let code = params.get(param)
  if (code == null) {
    for (const [k, v] of params) if (k.toLowerCase() === param.toLowerCase()) code = v
  }
  code = clean(code)
  if (!code) return getReferral()

  const entry = { code, at: Date.now(), expires: Date.now() + days * 864e5 }
  memory = entry
  write("localStorage", KEY, JSON.stringify(entry))
  document.cookie = `${KEY}=${encodeURIComponent(code)}; Path=/; Max-Age=${days * 86400}; SameSite=Lax`

  // The static build has no server to count visits; the code is still sent with each form.
  if (import.meta.env.MODE !== "static")
  fetch("/api/public/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, sessionId: sessionId(), path: window.location.pathname }),
    keepalive: true,
  }).catch(() => {})
  return code
}

export function getReferral() {
  let entry = memory
  try {
    entry = JSON.parse(read("localStorage", KEY)) || entry
  } catch {
    /* ignore */
  }
  if (!entry) {
    const m = document.cookie.match(new RegExp(`(?:^|; )${KEY}=([^;]*)`))
    if (m) entry = { code: clean(decodeURIComponent(m[1])), expires: Date.now() + 1 }
  }
  if (!entry?.code || entry.expires < Date.now()) return null
  return entry.code
}
