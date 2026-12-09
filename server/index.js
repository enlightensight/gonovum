import express from "express"
import multer from "multer"
import QRCode from "qrcode"
import { existsSync, mkdirSync } from "node:fs"
import { extname, resolve } from "node:path"
import { randomBytes } from "node:crypto"
import { ROOT, all, get, run, getContent, setContent, parseStudy, slugify } from "./db.js"
import { createSession, currentUser, destroySession, hashPassword, requireAuth, verifyPassword } from "./auth.js"
import { seed } from "./seed.js"
import { mountPageRoutes, publicContent, publicPages, seedPages } from "./pages.js"

seed()
seedPages()

const app = express()
// In dev (`--dev`) the API always listens on API_PORT/4000 so it never collides with Vite's PORT.
const DEV = process.argv.includes("--dev")
const PORT = Number((DEV ? process.env.API_PORT : process.env.PORT || process.env.API_PORT) || 4000)
// On a host, point UPLOADS_DIR at the persistent disk so uploaded photos survive redeploys.
const UPLOADS = process.env.UPLOADS_DIR ? resolve(process.env.UPLOADS_DIR) : resolve(ROOT, "uploads")
const DIST = resolve(ROOT, "dist")
mkdirSync(UPLOADS, { recursive: true })

app.set("trust proxy", true)
app.disable("x-powered-by")
app.use(express.json({ limit: "1mb" }))
app.use("/uploads", express.static(UPLOADS, { maxAge: "7d" }))

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
const str = (v, max = 500) => String(v ?? "").trim().slice(0, max)
const bool = (v) => (v === true || v === 1 || v === "1" || v === "true" ? 1 : 0)
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const cleanCode = (v) => str(v, 80).replace(/[^A-Za-z0-9 _.\-]/g, "")
const settings = () => getContent("settings", {})
const referralUrl = (code, base) => {
  const s = settings()
  const root = (base || s.publicBaseUrl || "https://www.gonovum.com").replace(/\/+$/, "")
  return `${root}/?${s.referralParam || "referral"}=${encodeURIComponent(code)}`
}
const siteByCode = (code) => (code ? get("SELECT * FROM referral_sites WHERE code = ?", code) : null)

// Small in-memory rate limiter for public POSTs.
const hits = new Map()
function limit(max, windowMs) {
  return (req, res, next) => {
    const key = `${req.path}|${req.ip}`
    const now = Date.now()
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
    if (list.length >= max) return res.status(429).json({ error: "Too many requests, please try again shortly." })
    list.push(now)
    hits.set(key, list)
    next()
  }
}

/* ------------------------------------------------------------------ public */

const PUBLIC_KEYS = [
  "site", "forms", "home.hero", "home.why", "home.studies", "home.about", "home.stats", "home.expect", "home.partners", "home.testimonials",
  "home.faq", "home.cta", "home.contact", "studiesPage", "processPage", "faqPage", "contactPage", "collaborate", "learnMore", "packingList", "thankYou",
]
const FORMS = ["signup", "eligibility", "newsletter", "collaborate"]

app.get("/api/public/bootstrap", (req, res) => {
  // ?preview=1 shows unpublished drafts, only to a signed-in admin.
  const preview = !!(req.query.preview && currentUser(req))
  const content = Object.fromEntries(PUBLIC_KEYS.map((k) => [k, publicContent(k, preview)]))
  const pages = publicPages(preview)
  for (const p of pages) content[`page:${p.key}`] = p
  const s = settings()
  res.set("Cache-Control", "no-store")
  res.json({
    content,
    preview,
    pages: pages.map(({ key, kind, slug, title, seoTitle, metaDesc, menu, footer, status }) => ({ key, kind, slug, title, seoTitle, metaDesc, menu, footer, status })),
    referral: { param: s.referralParam || "referral", days: Number(s.referralDays) || 30 },
    locations: all("SELECT * FROM locations WHERE active = 1 ORDER BY sort, name"),
  })
})

app.get("/api/public/studies", (req, res) => {
  const loc = str(req.query.location, 80)
  const rows = all(
    `SELECT s.*, l.name AS location_name, l.slug AS location_slug FROM studies s
     LEFT JOIN locations l ON l.id = s.location_id
     WHERE s.status = 'active' AND (s.ongoing = 1 OR s.end_date = '' OR s.end_date >= date('now'))
     ${loc ? "AND l.slug = ?" : ""}
     ORDER BY s.sort, s.start_date`,
    ...(loc ? [loc] : []),
  )
  res.json(rows.map(parseStudy))
})

app.get("/api/public/studies/:slug", (req, res) => {
  const s = get(
    `SELECT s.*, l.name AS location_name, l.slug AS location_slug FROM studies s
     LEFT JOIN locations l ON l.id = s.location_id WHERE s.slug = ?`,
    req.params.slug,
  )
  if (!s) return res.status(404).json({ error: "Study not found" })
  res.json(parseStudy(s))
})

app.get("/api/public/locations/:slug", (req, res) => {
  const l = get("SELECT * FROM locations WHERE slug = ? AND active = 1", req.params.slug)
  if (!l) return res.status(404).json({ error: "Location not found" })
  res.json(l)
})

app.get("/api/public/referral/:code", (req, res) => {
  const code = cleanCode(req.params.code)
  const site = siteByCode(code)
  res.json({ code, name: site && site.active ? site.name : null, known: !!(site && site.active) })
})

app.post("/api/public/track", limit(30, 60_000), (req, res) => {
  const code = cleanCode(req.body?.code)
  const session = str(req.body?.sessionId, 64)
  if (!code) return res.json({ ok: false })
  // One visit per browser session per code per day.
  const seen = get(
    "SELECT 1 FROM referral_visits WHERE code = ? AND session_id = ? AND date(created_at) = date('now')",
    code,
    session,
  )
  if (!seen) run("INSERT INTO referral_visits (code, site_id, session_id, path) VALUES (?, ?, ?, ?)", code, siteByCode(code)?.id ?? null, session, str(req.body?.path, 300))
  res.json({ ok: true })
})

app.post("/api/public/submit", limit(8, 60_000), (req, res) => {
  const b = req.body || {}
  if (str(b.website)) return res.json({ ok: true }) // honeypot: silently accept bots
  const form = FORMS.includes(b.form) ? b.form : null
  if (!form) return res.status(400).json({ error: "Unknown form" })

  const rec = {
    first_name: str(b.first_name, 80),
    last_name: str(b.last_name, 80),
    email: str(b.email, 160).toLowerCase(),
    phone: str(b.phone, 40),
    location: str(b.location, 80),
    heard_about: str(b.heard_about, 200),
    referral_code: cleanCode(b.referral_code),
  }
  // There is one clinic, so sign-ups and newsletter subscriptions are filed under it when no location is given.
  if (!rec.location && form !== "collaborate") rec.location = get("SELECT name FROM locations WHERE active = 1 ORDER BY sort, name LIMIT 1")?.name || ""

  const data = {}
  for (const [k, v] of Object.entries(b.data || {}).slice(0, 30)) data[str(k, 60)] = Array.isArray(v) ? v.slice(0, 20).map((x) => str(x, 200)) : str(v, 1000)

  const errors = {}
  if (!isEmail(rec.email)) errors.email = "Please enter a valid email address."
  if (form === "signup") {
    if (!rec.first_name) errors.first_name = "First name is required."
    if (!rec.last_name) errors.last_name = "Last name is required."
    if (rec.phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a phone number."
  }
  if (form === "collaborate") {
    if (!data.business_type) errors.business_type = "Please choose the type of business."
    if (!data.business_name) errors.business_name = "Please enter the name of the business."
    if (!rec.first_name) errors.first_name = "Please enter the contact person's name."
    if (rec.phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a phone number."
  }
  if (Object.keys(errors).length) return res.status(422).json({ error: "Please check the highlighted fields.", errors })

  const site = siteByCode(rec.referral_code)
  run(
    `INSERT INTO submissions (form, first_name, last_name, email, phone, location, heard_about, referral_code, referral_site_id, data, page)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    form, rec.first_name, rec.last_name, rec.email, rec.phone, rec.location, rec.heard_about, rec.referral_code, site?.id ?? null,
    JSON.stringify(data), str(b.page, 300),
  )
  res.json({ ok: true })
})

/* ------------------------------------------------------------------- auth */

app.post("/api/auth/login", limit(10, 5 * 60_000), (req, res) => {
  const user = get("SELECT * FROM users WHERE email = ?", str(req.body?.email, 160))
  if (!user || !verifyPassword(str(req.body?.password, 200), user.pass_hash)) return res.status(401).json({ error: "Email or password is incorrect." })
  run("DELETE FROM sessions WHERE expires_at < ?", new Date().toISOString())
  createSession(res, user.id, req.secure)
  res.json({ id: user.id, email: user.email, name: user.name })
})
app.post("/api/auth/logout", (req, res) => {
  destroySession(req, res)
  res.json({ ok: true })
})
app.get("/api/auth/me", (req, res) => {
  const u = currentUser(req)
  if (!u) return res.status(401).json({ error: "Not signed in" })
  res.json(u)
})

/* ------------------------------------------------------------------ admin */

const admin = express.Router()
admin.use(requireAuth)

admin.post("/password", (req, res) => {
  const user = get("SELECT * FROM users WHERE id = ?", req.user.id)
  if (!verifyPassword(str(req.body?.current, 200), user.pass_hash)) return res.status(400).json({ error: "Current password is incorrect." })
  const next = str(req.body?.next, 200)
  if (next.length < 10) return res.status(400).json({ error: "New password must be at least 10 characters." })
  run("UPDATE users SET pass_hash = ? WHERE id = ?", hashPassword(next), user.id)
  res.json({ ok: true })
})

admin.get("/users", (req, res) => res.json(all("SELECT id, email, name, created_at FROM users ORDER BY id")))
admin.post("/users", (req, res) => {
  const email = str(req.body?.email, 160)
  const pw = str(req.body?.password, 200)
  if (!isEmail(email)) return res.status(400).json({ error: "Enter a valid email." })
  if (pw.length < 10) return res.status(400).json({ error: "Password must be at least 10 characters." })
  if (get("SELECT 1 FROM users WHERE email = ?", email)) return res.status(400).json({ error: "That email already has an account." })
  run("INSERT INTO users (email, name, pass_hash) VALUES (?,?,?)", email, str(req.body?.name, 80), hashPassword(pw))
  res.json({ ok: true })
})
admin.delete("/users/:id", (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "You can't delete your own account." })
  run("DELETE FROM users WHERE id = ?", Number(req.params.id))
  res.json({ ok: true })
})

// Content (CMS)
admin.get("/content", (req, res) => {
  const rows = all("SELECT key, value, draft, updated_at FROM content")
  res.json(Object.fromEntries(rows.map((r) => [r.key, { value: JSON.parse(r.value), hasDraft: r.draft != null, updated_at: r.updated_at }])))
})
admin.put("/content/:key", (req, res) => {
  const key = str(req.params.key, 60)
  if (![...PUBLIC_KEYS, "settings"].includes(key)) return res.status(400).json({ error: "Unknown section" })
  if (typeof req.body !== "object" || Array.isArray(req.body)) return res.status(400).json({ error: "Invalid content" })
  setContent(key, req.body)
  res.json({ ok: true })
})

// Uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${randomBytes(4).toString("hex")}${extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "")}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif|svg\+xml|avif)$/.test(file.mimetype)),
})
admin.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Please upload an image (PNG, JPG, WebP, GIF, SVG or AVIF, max 8 MB)." })
  res.json({ url: `/uploads/${req.file.filename}` })
})

// Locations
const LOC_FIELDS = ["slug", "name", "address", "map_url", "phone_recruit", "phone_tollfree", "email", "transit_url", "video_url", "image", "active", "sort"]
const locValues = (b) => LOC_FIELDS.map((f) => (f === "active" ? bool(b.active ?? 1) : f === "sort" ? Number(b.sort) || 0 : f === "slug" ? slugify(b.slug || b.name) : str(b[f])))
admin.get("/locations", (req, res) => res.json(all("SELECT * FROM locations ORDER BY sort, name")))
admin.post("/locations", (req, res) => {
  if (!str(req.body?.name)) return res.status(400).json({ error: "Name is required." })
  const r = run(`INSERT INTO locations (${LOC_FIELDS.join(",")}) VALUES (${LOC_FIELDS.map(() => "?").join(",")})`, ...locValues(req.body))
  res.json({ id: Number(r.lastInsertRowid) })
})
admin.put("/locations/:id", (req, res) => {
  run(`UPDATE locations SET ${LOC_FIELDS.map((f) => `${f} = ?`).join(",")} WHERE id = ?`, ...locValues(req.body), Number(req.params.id))
  res.json({ ok: true })
})
admin.delete("/locations/:id", (req, res) => {
  run("DELETE FROM locations WHERE id = ?", Number(req.params.id))
  res.json({ ok: true })
})

// Studies
const STUDY_FIELDS = ["slug", "title", "location_id", "start_date", "end_date", "ongoing", "compensation", "criteria", "study_type", "drug_type", "screening_dates", "duration", "return_visits", "limited", "status", "sort", "notes", "image"]
const lines = (v) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((x) => str(x, 300)).filter(Boolean)
const studyValues = (b) => [
  slugify(b.slug || b.title),
  str(b.title, 200),
  b.location_id ? Number(b.location_id) : null,
  str(b.start_date, 10),
  str(b.end_date, 10),
  bool(b.ongoing),
  str(b.compensation, 40),
  JSON.stringify(lines(b.criteria)),
  str(b.study_type, 80),
  str(b.drug_type, 80),
  str(b.screening_dates, 1000),
  str(b.duration, 80),
  JSON.stringify(lines(b.return_visits)),
  bool(b.limited),
  ["active", "closed", "draft"].includes(b.status) ? b.status : "active",
  Number(b.sort) || 0,
  str(b.notes, 600),
  str(b.image, 400),
]
admin.get("/studies", (req, res) =>
  res.json(all("SELECT s.*, l.name AS location_name FROM studies s LEFT JOIN locations l ON l.id = s.location_id ORDER BY s.status, s.sort, s.start_date DESC").map(parseStudy)),
)
admin.post("/studies", (req, res) => {
  if (!str(req.body?.title)) return res.status(400).json({ error: "Title is required." })
  const v = studyValues(req.body)
  if (get("SELECT 1 FROM studies WHERE slug = ?", v[0])) v[0] = `${v[0]}-${Date.now().toString(36)}`
  const r = run(`INSERT INTO studies (${STUDY_FIELDS.join(",")}) VALUES (${STUDY_FIELDS.map(() => "?").join(",")})`, ...v)
  res.json({ id: Number(r.lastInsertRowid) })
})
admin.put("/studies/:id", (req, res) => {
  const v = studyValues(req.body)
  if (get("SELECT 1 FROM studies WHERE slug = ? AND id != ?", v[0], Number(req.params.id))) return res.status(400).json({ error: "Another study already uses that URL slug." })
  run(`UPDATE studies SET ${STUDY_FIELDS.map((f) => `${f} = ?`).join(",")} WHERE id = ?`, ...v, Number(req.params.id))
  res.json({ ok: true })
})
admin.delete("/studies/:id", (req, res) => {
  run("DELETE FROM studies WHERE id = ?", Number(req.params.id))
  res.json({ ok: true })
})

// Referral sites
const REF_FIELDS = ["code", "name", "type", "contact_name", "contact_email", "phone", "address", "location_id", "notes", "active"]
const refValues = (b) => [
  cleanCode(b.code) || slugify(b.name),
  str(b.name, 120),
  str(b.type, 60) || "Medical clinic",
  str(b.contact_name, 120),
  str(b.contact_email, 160),
  str(b.phone, 40),
  str(b.address, 300),
  b.location_id ? Number(b.location_id) : null,
  str(b.notes, 2000),
  bool(b.active ?? 1),
]
admin.get("/referrals", (req, res) => {
  const rows = all(`
    SELECT r.*, l.name AS location_name,
      (SELECT COUNT(*) FROM referral_visits v WHERE v.code = r.code) AS visits,
      (SELECT COUNT(*) FROM submissions s WHERE s.referral_code = r.code) AS submissions,
      (SELECT MAX(created_at) FROM submissions s WHERE s.referral_code = r.code) AS last_submission
    FROM referral_sites r LEFT JOIN locations l ON l.id = r.location_id ORDER BY r.active DESC, r.name`)
  res.json(rows.map((r) => ({ ...r, url: referralUrl(r.code) })))
})
admin.post("/referrals", (req, res) => {
  if (!str(req.body?.name)) return res.status(400).json({ error: "Name is required." })
  const v = refValues(req.body)
  if (!v[0]) return res.status(400).json({ error: "Referral code is required." })
  if (get("SELECT 1 FROM referral_sites WHERE code = ?", v[0])) return res.status(400).json({ error: `The code "${v[0]}" is already used.` })
  const r = run(`INSERT INTO referral_sites (${REF_FIELDS.join(",")}) VALUES (${REF_FIELDS.map(() => "?").join(",")})`, ...v)
  // Link any earlier visits/submissions that used this code before the site existed.
  run("UPDATE submissions SET referral_site_id = ? WHERE referral_code = ? AND referral_site_id IS NULL", r.lastInsertRowid, v[0])
  run("UPDATE referral_visits SET site_id = ? WHERE code = ? AND site_id IS NULL", r.lastInsertRowid, v[0])
  res.json({ id: Number(r.lastInsertRowid) })
})
admin.put("/referrals/:id", (req, res) => {
  const id = Number(req.params.id)
  const v = refValues(req.body)
  if (get("SELECT 1 FROM referral_sites WHERE code = ? AND id != ?", v[0], id)) return res.status(400).json({ error: `The code "${v[0]}" is already used.` })
  run(`UPDATE referral_sites SET ${REF_FIELDS.map((f) => `${f} = ?`).join(",")} WHERE id = ?`, ...v, id)
  run("UPDATE submissions SET referral_site_id = ? WHERE referral_code = ?", id, v[0])
  res.json({ ok: true })
})
admin.delete("/referrals/:id", (req, res) => {
  run("DELETE FROM referral_sites WHERE id = ?", Number(req.params.id))
  res.json({ ok: true })
})
admin.get(
  "/referrals/:id/qr",
  wrap(async (req, res) => {
    const site = get("SELECT * FROM referral_sites WHERE id = ?", Number(req.params.id))
    if (!site) return res.status(404).end()
    const url = referralUrl(site.code, str(req.query.base, 200) || undefined)
    const opts = { margin: 2, errorCorrectionLevel: "M", color: { dark: "#313f55", light: "#ffffff" } }
    const name = `gonovum-qr-${site.code}`
    if (req.query.format === "svg") {
      res.type("image/svg+xml")
      if (req.query.download) res.attachment(`${name}.svg`)
      return res.send(await QRCode.toString(url, { ...opts, type: "svg" }))
    }
    res.type("image/png")
    if (req.query.download) res.attachment(`${name}.png`)
    res.send(await QRCode.toBuffer(url, { ...opts, width: Math.min(Number(req.query.size) || 1024, 2048) }))
  }),
)

// Submissions
function submissionFilter(q) {
  const where = []
  const p = []
  if (FORMS.includes(q.form)) where.push("s.form = ?") && p.push(q.form)
  if (q.site === "any") where.push("s.referral_code != ''")
  else if (q.site === "none") where.push("s.referral_code = ''")
  else if (q.site === "unknown") where.push("s.referral_code != '' AND s.referral_site_id IS NULL")
  else if (q.site) where.push("s.referral_site_id = ?") && p.push(Number(q.site))
  if (q.status) where.push("s.status = ?") && p.push(str(q.status, 20))
  if (q.from) where.push("s.created_at >= ?") && p.push(str(q.from, 10))
  if (q.to) where.push("s.created_at < date(?, '+1 day')") && p.push(str(q.to, 10))
  if (q.q) {
    where.push("(s.first_name || ' ' || s.last_name || ' ' || s.email || ' ' || s.phone || ' ' || s.heard_about || ' ' || s.referral_code) LIKE ?")
    p.push(`%${str(q.q, 80)}%`)
  }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", p }
}
const SUB_SELECT = `SELECT s.*, r.name AS referral_name FROM submissions s LEFT JOIN referral_sites r ON r.id = s.referral_site_id`

admin.get("/submissions", (req, res) => {
  const { sql, p } = submissionFilter(req.query)
  const page = Math.max(1, Number(req.query.page) || 1)
  const per = 50
  const total = get(`SELECT COUNT(*) AS n FROM submissions s ${sql}`, ...p).n
  const rows = all(`${SUB_SELECT} ${sql} ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`, ...p, per, (page - 1) * per)
  res.json({ total, page, per, rows: rows.map((r) => ({ ...r, data: JSON.parse(r.data) })) })
})
admin.patch("/submissions/:id", (req, res) => {
  const status = ["new", "contacted", "screened", "enrolled", "not-eligible"].includes(req.body?.status) ? req.body.status : null
  if (!status) return res.status(400).json({ error: "Unknown status" })
  run("UPDATE submissions SET status = ? WHERE id = ?", status, Number(req.params.id))
  res.json({ ok: true })
})
admin.delete("/submissions/:id", (req, res) => {
  run("DELETE FROM submissions WHERE id = ?", Number(req.params.id))
  res.json({ ok: true })
})
admin.get("/submissions.csv", (req, res) => {
  const { sql, p } = submissionFilter(req.query)
  const rows = all(`${SUB_SELECT} ${sql} ORDER BY s.created_at DESC`, ...p)
  const cols = ["id", "created_at", "form", "status", "first_name", "last_name", "email", "phone", "location", "heard_about", "referral_code", "referral_name", "page", "data"]
  const esc = (v) => {
    const s = v == null ? "" : String(v)
    return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s
  }
  res.type("text/csv").attachment(`gonovum-submissions-${new Date().toISOString().slice(0, 10)}.csv`)
  res.send([cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n"))
})

// Dashboard stats
admin.get("/stats", (req, res) => {
  const from = str(req.query.from, 10) || new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)
  const to = str(req.query.to, 10) || new Date().toISOString().slice(0, 10)
  const range = "created_at >= ? AND created_at < date(?, '+1 day')"
  const totals = get(
    `SELECT COUNT(*) AS submissions,
       SUM(form = 'signup') AS signup, SUM(form = 'eligibility') AS eligibility, SUM(form = 'newsletter') AS newsletter,
       SUM(referral_code != '') AS referred
     FROM submissions WHERE ${range}`,
    from,
    to,
  )
  const visits = get(`SELECT COUNT(*) AS n FROM referral_visits WHERE ${range}`, from, to).n
  const bySource = all(
    `SELECT r.id, r.name, r.code, r.active,
       (SELECT COUNT(*) FROM referral_visits v WHERE v.code = r.code AND v.${range}) AS visits,
       (SELECT COUNT(*) FROM submissions s WHERE s.referral_code = r.code AND s.${range}) AS submissions
     FROM referral_sites r ORDER BY submissions DESC, visits DESC, r.name`,
    from, to, from, to,
  )
  const unknown = all(
    `SELECT referral_code AS code, COUNT(*) AS submissions FROM submissions
     WHERE referral_code != '' AND referral_site_id IS NULL AND ${range} GROUP BY referral_code ORDER BY submissions DESC LIMIT 20`,
    from,
    to,
  )
  const byDay = all(
    `SELECT date(created_at) AS day, COUNT(*) AS total, SUM(referral_code != '') AS referred
     FROM submissions WHERE ${range} GROUP BY day ORDER BY day`,
    from,
    to,
  )
  const recent = all(`${SUB_SELECT} WHERE s.referral_code != '' ORDER BY s.created_at DESC LIMIT 8`)
  res.json({ from, to, totals: { ...totals, visits, sites: bySource.filter((s) => s.active).length }, bySource, unknown, byDay, recent })
})

mountPageRoutes(admin)
app.use("/api/admin", admin)
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }))

/* ------------------------------------------------------- production build */

if (existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: "1h" }))
  app.get("*", (req, res) => res.sendFile(resolve(DIST, "index.html")))
}

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: "Something went wrong." })
})

app.listen(PORT, () => console.log(`[api] GoNovum server on http://localhost:${PORT}`))
