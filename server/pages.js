// Pages CMS: built-in pages (designed in code, text in the `content` table) plus custom pages built from sections.
// Every page and content key has a published value and an optional draft. Publishing copies the draft live.

import { all, get, run, getContent, setContent, slugify } from "./db.js"
import { content as seedContent } from "./seed-data.js"
import { SECTION_TYPES, RESERVED_SLUGS, templateSections, sectionId } from "../src/shared/sections.js"

export const BUILTIN_PAGES = [
  { key: "home", slug: "", title: "Home", seoTitle: "GoNovum · Paid clinical research studies in Las Vegas", metaDesc: "Take part in paid clinical research studies at Novum in Las Vegas. Free health screening and compensation for your time. Conducting clinical research since 1972." },
  { key: "studies", slug: "studies", title: "Studies", seoTitle: "Clinical Research Studies in Las Vegas · GoNovum", metaDesc: "Current and upcoming paid clinical research studies at Novum in Las Vegas: eligibility, dates and compensation." },
  { key: "process", slug: "understanding-the-process", title: "Understanding the Process", seoTitle: "Understanding the Process · GoNovum", metaDesc: "What happens at each step of taking part in a clinical research study at Novum, from registering to the screening visit." },
  { key: "collaborate", slug: "collaborate-with-novum", title: "Collaborate with Novum", seoTitle: "Collaborate with Novum · GoNovum", metaDesc: "Medical clinics, businesses, academic institutions and government agencies can refer participants to Novum and receive rewards." },
  { key: "faq", slug: "faq", title: "FAQ", seoTitle: "Frequently Asked Questions · GoNovum", metaDesc: "Answers to common questions about taking part in a clinical trial at Novum in Las Vegas." },
  { key: "contact", slug: "contact", title: "Contact", seoTitle: "Contact Us · GoNovum", metaDesc: "Contact the Novum Las Vegas recruitment team: 3760 Pecos McLeod, Las Vegas, NV 89121. 702.435.3902." },
  { key: "packing-list", slug: "learn-more/packing-list", title: "Packing list", seoTitle: "Packing list · GoNovum", metaDesc: "What to bring, and what to leave at home, for your stay at the Novum clinic." },
  { key: "eligibility", slug: "eligibility-form", title: "Eligibility survey", seoTitle: "Eligibility survey · GoNovum", metaDesc: "Answer a few questions to see which Novum studies suit you." },
  { key: "thank-you", slug: "thank-you", title: "Thank you", seoTitle: "Thank you · GoNovum", metaDesc: "" },
]

/** Which content keys belong to which page. "global" = header, footer and form labels shown on every page. */
export const PAGE_CONTENT_KEYS = {
  global: ["site", "forms", "home.cta", "home.contact"],
  home: ["home.hero", "home.why", "home.studies", "home.about", "home.stats", "home.expect", "home.partners", "home.testimonials", "home.faq"],
  studies: ["studiesPage"],
  process: ["processPage", "home.expect"],
  collaborate: ["collaborate", "home.partners"],
  faq: ["faqPage", "home.faq"],
  contact: ["contactPage"],
  "packing-list": ["packingList"],
  eligibility: ["learnMore"],
  "thank-you": ["thankYou"],
}
const CONTENT_KEYS = [...new Set(Object.values(PAGE_CONTENT_KEYS).flat())]

const str = (v, max = 300) => String(v ?? "").trim().slice(0, max)
const parse = (s) => (s == null ? null : JSON.parse(s))
const types = new Set(SECTION_TYPES.map((t) => t.type))

export function seedPages() {
  for (const [i, p] of BUILTIN_PAGES.entries()) {
    if (!get("SELECT 1 FROM pages WHERE key = ?", p.key))
      run(
        "INSERT INTO pages (key, kind, slug, data, status, sort, published_at) VALUES (?, 'builtin', ?, ?, 'live', ?, datetime('now'))",
        p.key,
        p.slug,
        JSON.stringify({ title: p.title, seoTitle: p.seoTitle, metaDesc: p.metaDesc, menu: false, footer: false, sections: [] }),
        i,
      )
    else run("UPDATE pages SET sort = ? WHERE key = ? AND kind = 'builtin'", i, p.key) // keep the list in menu order
  }
}

/** Clean page data coming from the admin. */
function cleanData(d, fallback = {}) {
  const sections = (Array.isArray(d?.sections) ? d.sections : fallback.sections || [])
    .filter((s) => s && typeof s === "object" && types.has(s.type))
    .slice(0, 60)
    .map((s) => ({ ...s, id: str(s.id, 40) || sectionId(), theme: ["light", "white", "dark"].includes(s.theme) ? s.theme : "light" }))
  return {
    title: str(d?.title ?? fallback.title, 120) || "Untitled page",
    seoTitle: str(d?.seoTitle ?? fallback.seoTitle, 160),
    metaDesc: str(d?.metaDesc ?? fallback.metaDesc, 320),
    menu: !!(d?.menu ?? fallback.menu),
    footer: !!(d?.footer ?? fallback.footer),
    sections,
  }
}

function checkSlug(slug, exceptKey) {
  if (!slug) return "Enter a page address."
  if (RESERVED_SLUGS.includes(slug)) return `“/${slug}” is used by the website. Choose another address.`
  if (get("SELECT 1 FROM pages WHERE slug = ? AND key != ?", slug, exceptKey || "")) return `Another page already uses “/${slug}”.`
  return null
}

const pageRow = (key) => get("SELECT * FROM pages WHERE key = ?", key)
const contentHasDraft = (keys) => keys.some((k) => get("SELECT 1 FROM content WHERE key = ? AND draft IS NOT NULL", k))

function publishKeys({ content = [], pages = [] }) {
  for (const k of content) {
    if (!CONTENT_KEYS.includes(k)) continue
    run("UPDATE content SET value = COALESCE(draft, value), draft = NULL, updated_at = datetime('now') WHERE key = ?", k)
  }
  for (const k of pages) {
    run("UPDATE pages SET data = COALESCE(draft, data), draft = NULL, status = 'live', updated_at = datetime('now'), published_at = datetime('now') WHERE key = ?", k)
  }
}
function discardKeys({ content = [], pages = [] }) {
  for (const k of content) run("UPDATE content SET draft = NULL WHERE key = ?", k)
  for (const k of pages) run("UPDATE pages SET draft = NULL WHERE key = ?", k)
}
const keysForPage = (key) => ({ content: PAGE_CONTENT_KEYS[key] || [], pages: key === "global" ? [] : [key] })

/* ------------------------------------------------------------------ public */

/** Published (or, for previews, draft) page data for the website. */
export function publicPages(preview) {
  return all("SELECT * FROM pages ORDER BY kind = 'custom', sort, created_at")
    .filter((p) => preview || p.status === "live")
    .map((p) => {
      const data = parse(preview ? p.draft ?? p.data : p.data)
      return { key: p.key, kind: p.kind, slug: p.slug, status: p.status, ...data }
    })
}
export const publicContent = (key, preview) => {
  const row = get("SELECT value, draft FROM content WHERE key = ?", key)
  return row ? JSON.parse(preview ? row.draft ?? row.value : row.value) : {}
}

/* ------------------------------------------------------------------- admin */

export function mountPageRoutes(admin) {
  // List for the Pages dashboard.
  admin.get("/pages", (req, res) => {
    const rows = all("SELECT * FROM pages ORDER BY kind = 'custom', sort, created_at")
    const list = rows.map((p) => {
      const data = parse(p.draft ?? p.data)
      return {
        key: p.key,
        kind: p.kind,
        slug: p.slug,
        path: `/${p.slug}`,
        title: data.title,
        seoTitle: data.seoTitle,
        metaDesc: data.metaDesc,
        menu: data.menu,
        footer: data.footer,
        sections: data.sections.length,
        status: p.status,
        hasDraft: p.draft != null || contentHasDraft(PAGE_CONTENT_KEYS[p.key] || []),
        neverPublished: !p.published_at,
        updated_at: p.updated_at,
        published_at: p.published_at,
      }
    })
    list.splice(1, 0, {
      key: "global",
      kind: "global",
      slug: "",
      path: "/",
      title: "Header, footer & forms",
      metaDesc: "Announcement bar, footer, newsletter band, form titles and consent text. Shown on every page.",
      status: "live",
      hasDraft: contentHasDraft(PAGE_CONTENT_KEYS.global),
      sections: 0,
    })
    res.json(list)
  })

  // Create a custom page from a template.
  admin.post("/pages", (req, res) => {
    const b = req.body || {}
    const title = str(b.title, 120)
    if (!title) return res.status(400).json({ error: "Enter a page title." })
    const slug = slugify(b.slug || title)
    const bad = checkSlug(slug)
    if (bad) return res.status(400).json({ error: bad })
    const data = cleanData({ title, seoTitle: b.seoTitle || `${title} · GoNovum`, metaDesc: b.metaDesc, menu: b.menu, footer: b.footer, sections: templateSections(b.template) })
    data.sections[0] && data.sections[0].type === "hero" && (data.sections[0].title = title)
    const sort = (get("SELECT MAX(sort) AS m FROM pages")?.m || 0) + 1
    run("INSERT INTO pages (key, kind, slug, data, status, sort) VALUES (?, 'custom', ?, ?, 'offline', ?)", slug, slug, JSON.stringify(data), sort)
    res.json({ key: slug, slug })
  })

  // Page settings (title, address, SEO, menu). Saved as a draft like any other edit; the address changes at once.
  admin.patch("/pages/:key", (req, res) => {
    const p = pageRow(req.params.key)
    if (!p) return res.status(404).json({ error: "Page not found" })
    const current = parse(p.draft ?? p.data)
    const data = cleanData({ ...current, ...req.body, sections: current.sections }, current)
    let slug = p.slug
    if (p.kind === "custom" && req.body?.slug !== undefined) {
      slug = slugify(req.body.slug)
      const bad = checkSlug(slug, p.key)
      if (bad) return res.status(400).json({ error: bad })
    }
    run("UPDATE pages SET draft = ?, slug = ?, updated_at = datetime('now') WHERE key = ?", JSON.stringify(data), slug, p.key)
    res.json({ ok: true, slug })
  })

  admin.post("/pages/:key/publish", (req, res) => {
    const key = req.params.key
    if (key !== "global" && !pageRow(key)) return res.status(404).json({ error: "Page not found" })
    publishKeys(keysForPage(key))
    res.json({ ok: true })
  })
  admin.post("/pages/:key/unpublish", (req, res) => {
    const p = pageRow(req.params.key)
    if (!p) return res.status(404).json({ error: "Page not found" })
    if (p.kind !== "custom") return res.status(400).json({ error: "Built-in pages can't be taken offline." })
    run("UPDATE pages SET status = 'offline', updated_at = datetime('now') WHERE key = ?", p.key)
    res.json({ ok: true })
  })
  admin.post("/pages/:key/discard", (req, res) => {
    discardKeys(keysForPage(req.params.key))
    res.json({ ok: true })
  })
  admin.post("/pages/:key/duplicate", (req, res) => {
    const p = pageRow(req.params.key)
    if (!p || p.kind !== "custom") return res.status(400).json({ error: "Only custom pages can be duplicated." })
    const data = parse(p.draft ?? p.data)
    let slug = `${p.slug}-copy`
    for (let i = 2; get("SELECT 1 FROM pages WHERE slug = ?", slug); i++) slug = `${p.slug}-copy-${i}`
    const copy = { ...data, title: `${data.title} (copy)`, sections: data.sections.map((s) => ({ ...s, id: sectionId() })) }
    const sort = (get("SELECT MAX(sort) AS m FROM pages")?.m || 0) + 1
    run("INSERT INTO pages (key, kind, slug, data, status, sort) VALUES (?, 'custom', ?, ?, 'offline', ?)", slug, slug, JSON.stringify(copy), sort)
    res.json({ key: slug, slug })
  })
  // Delete a custom page; reset a built-in page to its original content.
  admin.delete("/pages/:key", (req, res) => {
    const p = pageRow(req.params.key)
    if (!p) return res.status(404).json({ error: "Page not found" })
    if (p.kind === "custom") {
      run("DELETE FROM pages WHERE key = ?", p.key)
      return res.json({ ok: true, deleted: true })
    }
    const def = BUILTIN_PAGES.find((x) => x.key === p.key)
    run(
      "UPDATE pages SET data = ?, draft = NULL, status = 'live', updated_at = datetime('now'), published_at = datetime('now') WHERE key = ?",
      JSON.stringify({ title: def.title, seoTitle: def.seoTitle, metaDesc: def.metaDesc, menu: false, footer: false, sections: [] }),
      p.key,
    )
    for (const k of PAGE_CONTENT_KEYS[p.key] || []) if (seedContent[k]) setContent(k, seedContent[k])
    res.json({ ok: true, reset: true })
  })

  // Visual editor: everything with drafts applied, plus the published copy to compare against.
  admin.get("/editor", (req, res) => {
    const content = {}
    const published = {}
    for (const k of CONTENT_KEYS) {
      const row = get("SELECT value, draft FROM content WHERE key = ?", k)
      published[k] = row ? JSON.parse(row.value) : {}
      content[k] = row ? JSON.parse(row.draft ?? row.value) : {}
    }
    const pages = all("SELECT * FROM pages ORDER BY kind = 'custom', sort, created_at").map((p) => {
      published[`page:${p.key}`] = parse(p.data)
      content[`page:${p.key}`] = parse(p.draft ?? p.data)
      return { key: p.key, kind: p.kind, slug: p.slug, status: p.status, neverPublished: !p.published_at }
    })
    res.json({ content, published, pages, locations: all("SELECT * FROM locations WHERE active = 1 ORDER BY sort, name") })
  })

  // Save drafts: { "home.hero": {...}, "page:home": {...} }. A draft equal to the live value is cleared.
  admin.put("/drafts", (req, res) => {
    const body = req.body || {}
    for (const [k, v] of Object.entries(body)) {
      if (k.startsWith("page:")) {
        const p = pageRow(k.slice(5))
        if (!p) continue
        const data = cleanData(v, parse(p.data))
        run("UPDATE pages SET draft = ?, updated_at = datetime('now') WHERE key = ?", JSON.stringify(data) === p.data ? null : JSON.stringify(data), p.key)
      } else if (CONTENT_KEYS.includes(k) && v && typeof v === "object") {
        const live = JSON.stringify(getContent(k, {}))
        run("UPDATE content SET draft = ? WHERE key = ?", JSON.stringify(v) === live ? null : JSON.stringify(v), k)
      }
    }
    res.json({ ok: true })
  })
  admin.post("/publish", (req, res) => {
    const keys = Array.isArray(req.body?.keys) ? req.body.keys : []
    publishKeys({ content: keys.filter((k) => !k.startsWith("page:")), pages: keys.filter((k) => k.startsWith("page:")).map((k) => k.slice(5)) })
    res.json({ ok: true })
  })
  admin.post("/discard", (req, res) => {
    const keys = Array.isArray(req.body?.keys) ? req.body.keys : []
    discardKeys({ content: keys.filter((k) => !k.startsWith("page:")), pages: keys.filter((k) => k.startsWith("page:")).map((k) => k.slice(5)) })
    res.json({ ok: true })
  })
}
