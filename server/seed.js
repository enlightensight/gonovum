import { randomBytes } from "node:crypto"
import { writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { DB_PATH, all, get, getContent, run, setContent } from "./db.js"
import { hashPassword } from "./auth.js"
import { content, locations, studies } from "./seed-data.js"
import { CONTENT_VERSION, MERGE_KEYS, contentV2, studyUpdates } from "./content-v2.js"
import { IMAGE_PATCH, V4_KEYS, WHY_PHOTO, applyContentV4, applyContentV5 } from "./content-v3.js"

export function seed({ force = false } = {}) {
  if (!force) migrateContent()
  for (const [key, value] of Object.entries(content)) {
    const current = getContent(key)
    if (force || current === null) setContent(key, value)
    // Add fields introduced in later versions without touching anything staff already edited.
    else if (Object.keys(value).some((f) => !(f in current))) setContent(key, { ...value, ...current })
  }

  if (force || !get("SELECT 1 FROM locations LIMIT 1")) {
    for (const [i, l] of locations.entries()) {
      run(
        `INSERT INTO locations (slug, name, address, map_url, phone_recruit, phone_tollfree, email, transit_url, video_url, image, sort)
         VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING`,
        l.slug, l.name, l.address, l.map_url, l.phone_recruit, l.phone_tollfree, l.email, l.transit_url, l.video_url, l.image, i,
      )
    }
  }

  if (force || !get("SELECT 1 FROM studies LIMIT 1")) {
    const lv = get("SELECT id FROM locations WHERE slug = 'las-vegas'")
    for (const [i, s] of studies.entries()) {
      run(
        `INSERT INTO studies (slug, title, location_id, start_date, end_date, ongoing, compensation, criteria, study_type, drug_type, screening_dates, duration, return_visits, limited, sort, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING`,
        s.slug, s.title, lv?.id ?? null, s.start_date || "", s.end_date || "", s.ongoing || 0, s.compensation,
        JSON.stringify(s.criteria), s.study_type, s.drug_type, s.screening_dates || "", s.duration || "",
        JSON.stringify(s.return_visits || []), s.limited || 0, i, s.notes || "",
      )
    }
  }

  // First admin user. Credentials come from env, or are generated and written to data/ADMIN_LOGIN.txt.
  if (!all("SELECT id FROM users").length) {
    const email = process.env.ADMIN_EMAIL || "admin@gonovum.local"
    const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url")
    run("INSERT INTO users (email, name, pass_hash) VALUES (?, ?, ?)", email, "Administrator", hashPassword(password))
    if (!process.env.ADMIN_PASSWORD) {
      const file = resolve(dirname(DB_PATH), "ADMIN_LOGIN.txt")
      writeFileSync(file, `GoNovum admin (local test)\nURL: /admin\nEmail: ${email}\nPassword: ${password}\n\nChange this password in Admin → Settings.\n`)
      console.log(`[seed] Admin user created. Login details written to ${file}`)
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed({ force: process.argv.includes("--force") })
  console.log("[seed] done")
}

/** One-time update of an existing database to the client's Dec 2026 content (keeps FAQ answers and testimonials). */
function migrateContent() {
  const settings = getContent("settings")
  if (!settings) return // fresh database: the defaults already include this content
  const version = settings.contentVersion || 1
  if (version >= CONTENT_VERSION) return
  if (version >= 4) return migrateV5(settings)
  if (version >= 3) return migrateV4(settings)
  if (version >= 2) return migrateV3(settings)
  for (const [k, v] of Object.entries(contentV2)) {
    setContent(k, MERGE_KEYS.includes(k) ? { ...(getContent(k) || {}), ...v } : v)
  }
  const faq = getContent("home.faq")
  const item = faq?.items?.find((x) => x.q === "How do I get started?")
  if (item) {
    item.a = content["home.faq"].items.find((x) => x.q === "How do I get started?").a
    setContent("home.faq", faq)
  }
  for (const [slug, u] of Object.entries(studyUpdates)) {
    const row = get("SELECT id FROM studies WHERE slug = ?", slug)
    if (!row) continue
    run(
      "UPDATE studies SET criteria = ?, notes = ?, drug_type = ?, title = COALESCE(?, title) WHERE id = ?",
      JSON.stringify(u.criteria), u.notes, u.drug_type, u.title ?? null, row.id,
    )
  }
  run("DELETE FROM pages WHERE key = 'learn-more' AND kind = 'builtin'")
  migrateV3({ ...settings, bizDevEmails: settings.bizDevEmails || "" })
}

/** v3: stock photos for sections and page banners (image fields only). */
function migrateV3(settings) {
  for (const [k, v] of Object.entries(IMAGE_PATCH)) setContent(k, { ...(getContent(k) || {}), ...v })
  const why = getContent("home.why")
  const it = why?.items?.find((x) => WHY_PHOTO.match.test(x.title))
  if (it) {
    it.image = WHY_PHOTO.image
    setContent("home.why", why)
  }
  migrateV4(settings)
}

/** v4: photos for steps, testimonials, hero avatars and the surgeon tile (empty fields only). */
function migrateV4(settings) {
  const c = Object.fromEntries(V4_KEYS.map((k) => [k, getContent(k) || {}]))
  applyContentV4(c)
  for (const k of V4_KEYS) setContent(k, c[k])
  migrateV5(settings)
}

/** v5: wording and photo for the volunteer registration band under the hero (empty fields only). */
function migrateV5(settings) {
  const c = { "home.hero": getContent("home.hero") || {} }
  applyContentV5(c)
  setContent("home.hero", c["home.hero"])
  setContent("settings", { ...settings, contentVersion: CONTENT_VERSION })
  console.log("[seed] Content updated to version", CONTENT_VERSION)
}

