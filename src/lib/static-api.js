// Static build (vite build --mode static): answers the public API from JSON files made by
// `npm run export`, and sends forms to Netlify Forms instead of the Node server.
import { ApiError } from "./api.js"
import { NETLIFY_FORMS, fieldName } from "./netlify-forms.js"

async function getJson(url) {
  const res = await fetch(url)
  if (!res.ok || !res.headers.get("content-type")?.includes("json")) throw new ApiError("Not found", 404, null)
  return res.json()
}

const today = () => new Date().toISOString().slice(0, 10)
// Same rule as the server: a study hides itself after its end date.
const visible = (s) => s.ongoing === 1 || !s.end_date || s.end_date >= today()

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const digits = (v) => String(v || "").replace(/\D/g, "").length

// Same checks as the server's /api/public/submit.
function validate(form, b) {
  const data = b.data || {}
  const errors = {}
  if (!isEmail(String(b.email || "").trim())) errors.email = "Please enter a valid email address."
  if (form === "signup") {
    if (!String(b.first_name || "").trim()) errors.first_name = "First name is required."
    if (!String(b.last_name || "").trim()) errors.last_name = "Last name is required."
    if (digits(b.phone) < 7) errors.phone = "Please enter a phone number."
  }
  if (form === "collaborate") {
    if (!data.business_type) errors.business_type = "Please choose the type of business."
    if (!String(data.business_name || "").trim()) errors.business_name = "Please enter the name of the business."
    if (!String(b.first_name || "").trim()) errors.first_name = "Please enter the contact person's name."
    if (digits(b.phone) < 7) errors.phone = "Please enter a phone number."
  }
  return errors
}

async function submit(b) {
  if (String(b.website || "").trim()) return { ok: true } // honeypot: quietly accept bots
  const form = b.form
  const allowed = NETLIFY_FORMS[form]
  if (!allowed) throw new ApiError("Unknown form", 400, null)
  const errors = validate(form, b)
  if (Object.keys(errors).length) throw new ApiError("Please check the highlighted fields.", 422, { errors })

  let location = String(b.location || "")
  if (!location && form !== "collaborate") location = (await getJson("/data/bootstrap.json").catch(() => null))?.locations?.[0]?.name || ""

  const flat = {
    first_name: b.first_name, last_name: b.last_name, email: String(b.email || "").trim().toLowerCase(), phone: b.phone,
    location, heard_about: b.heard_about, referral_code: b.referral_code, page: b.page,
  }
  for (const [k, v] of Object.entries(b.data || {})) flat[fieldName(k)] = Array.isArray(v) ? v.join(", ") : v

  const body = new URLSearchParams({ "form-name": form })
  for (const f of allowed) if (flat[f] != null && String(flat[f]).trim()) body.append(f, String(flat[f]).trim().slice(0, 1000))

  const res = await fetch("/__forms.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })
  if (!res.ok) throw new ApiError("Sorry, the form could not be sent. Please try again or call us at 702.435.3902.", res.status, null)
  return { ok: true }
}

export async function staticApi(path, { method = "GET", body } = {}) {
  const url = new URL(path, window.location.origin)
  const p = url.pathname
  if (method === "POST" && p === "/api/public/submit") return submit(body || {})
  if (p === "/api/public/bootstrap") return getJson("/data/bootstrap.json")
  if (p === "/api/public/studies") {
    const loc = url.searchParams.get("location")
    return (await getJson("/data/studies.json")).filter((s) => visible(s) && (!loc || s.location_slug === loc))
  }
  const study = p.match(/^\/api\/public\/studies\/([^/]+)$/)
  if (study) return getJson(`/data/studies/${encodeURIComponent(decodeURIComponent(study[1]))}.json`)
  // Referral clinics' names stay private in the static build; the code itself is still sent with forms.
  const ref = p.match(/^\/api\/public\/referral\/([^/]+)$/)
  if (ref) return { code: decodeURIComponent(ref[1]), name: null, known: false }
  throw new ApiError("Not found", 404, null)
}
