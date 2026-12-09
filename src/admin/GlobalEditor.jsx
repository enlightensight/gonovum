import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "../lib/api.js"
import { FieldEditor, useToast } from "./kit.jsx"
import { SECTIONS } from "./schema.js"

const KEYS = ["site", "forms", "home.cta", "home.contact"]
const field = (key, name, extra) => ({ ...SECTIONS.find((s) => s.key === key).fields.find((f) => f.name === name), ...extra })

// What appears on every page, grouped the way staff see it on the website.
const GROUPS = [
  {
    id: "announcement",
    title: "Announcement bar",
    desc: "The dark strip above the menu. Leave the text empty to hide it.",
    fields: [
      ["site", field("site", "announcement")],
      ["site", field("site", "announcementLink", { help: "Where the bar goes when clicked, e.g. /location/las-vegas or /#studies" })],
    ],
  },
  {
    id: "newsletter",
    title: "Newsletter band",
    desc: "The dark “Stay in the loop” band above the footer on every page.",
    fields: [
      ["home.cta", field("home.cta", "kicker")],
      ["home.cta", field("home.cta", "title")],
      ["home.cta", field("home.cta", "text")],
      ["forms", field("forms", "newsletterSuccess")],
    ],
  },
  {
    id: "questions",
    title: "Questions band",
    desc: "“Have more questions?” with the clinic's contact details, near the bottom of several pages.",
    fields: [
      ["home.contact", field("home.contact", "kicker")],
      ["home.contact", field("home.contact", "title")],
      ["home.contact", field("home.contact", "text")],
      ["home.contact", field("home.contact", "ctaLabel")],
    ],
  },
  {
    id: "footer",
    title: "Footer",
    desc: "Clinic addresses and phone numbers in the footer come from Locations.",
    link: { to: "/admin/locations", label: "Edit locations" },
    fields: [
      ["site", field("site", "footerText")],
      ["site", field("site", "tagline", { help: "Small text at the bottom right of the footer." })],
      ["site", field("site", "mainSiteUrl")],
      ["site", field("site", "privacyUrl")],
      ["site", field("site", "facebook")],
      ["site", field("site", "instagram")],
      ["site", field("site", "linkedin")],
    ],
  },
  {
    id: "signup",
    title: "Sign-up form",
    desc: "The form on the home page, study pages and sign-up sections.",
    fields: [
      ["forms", field("forms", "signupTitle")],
      ["forms", field("forms", "signupText")],
      ["forms", field("forms", "hearPlaceholder")],
      ["forms", field("forms", "submitLabel")],
      ["site", field("site", "consentText")],
    ],
  },
  {
    id: "eligibility",
    title: "Eligibility survey",
    desc: "Answer options of the survey on Learn more and the eligibility page.",
    fields: [
      ["forms", field("forms", "eligibilityTitle")],
      ["forms", field("forms", "eligibilitySources")],
      ["forms", field("forms", "referralSourceOption")],
    ],
  },
]

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Edit page for the "Header, footer & forms" row: draft → preview → publish, like every other page. */
export default function GlobalEditor() {
  const [live, setLive] = useState(null)
  const [saved, setSaved] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const load = useCallback(
    () =>
      api("/api/admin/editor")
        .then((d) => {
          const pick = (o) => Object.fromEntries(KEYS.map((k) => [k, structuredClone(o[k] || {})]))
          setLive(pick(d.published))
          setSaved(pick(d.content))
          setDraft(pick(d.content))
        })
        .catch((e) => toast(e.message, "err")),
    [toast],
  )
  useEffect(() => {
    load()
  }, [load])

  const unsaved = useMemo(() => (draft && saved ? KEYS.filter((k) => !same(draft[k], saved[k])) : []), [draft, saved])
  const unpublished = useMemo(() => (draft && live ? KEYS.filter((k) => !same(draft[k], live[k])) : []), [draft, live])

  const saveDraft = useCallback(async () => {
    if (!unsaved.length) return true
    const body = Object.fromEntries(unsaved.map((k) => [k, draft[k]]))
    setSaving(true)
    try {
      await api("/api/admin/drafts", { method: "PUT", body })
      setSaved((s) => ({ ...s, ...structuredClone(body) }))
      return true
    } catch (e) {
      toast(`Couldn't save the draft: ${e.message}`, "err")
      return false
    } finally {
      setSaving(false)
    }
  }, [unsaved, draft, toast])
  const timer = useRef()
  useEffect(() => {
    if (!unsaved.length) return
    clearTimeout(timer.current)
    timer.current = setTimeout(saveDraft, 1000)
    return () => clearTimeout(timer.current)
  }, [unsaved, saveDraft])
  useEffect(() => {
    const warn = (e) => unsaved.length && (e.preventDefault(), (e.returnValue = ""))
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  const publish = async () => {
    setBusy(true)
    try {
      if (!(await saveDraft())) return
      await api("/api/admin/pages/global/publish", { method: "POST" })
      toast("Published. Header, footer and forms are updated on every page.")
      await load()
    } catch (e) {
      toast(e.message, "err")
    } finally {
      setBusy(false)
    }
  }
  const discard = async () => {
    if (!window.confirm("Discard the unpublished changes to the header, footer and forms?")) return
    await api("/api/admin/pages/global/discard", { method: "POST" })
    toast("Changes discarded")
    await load()
  }
  const preview = async () => {
    await saveDraft()
    window.open("/?preview=1", "_blank", "noopener")
  }

  const status = unsaved.length || saving ? "Saving draft…" : unpublished.length ? "Draft saved · not live yet" : "Everything is live"

  return (
    <div className="page">
      <Link to="/admin/pages" className="back-link">
        ← Pages
      </Link>
      <div className="ph ge-head">
        <div>
          <h1>Header, footer & forms</h1>
          <p>Shown on every page of the website. Changes save as a draft; visitors see them after you publish.</p>
        </div>
        <div className="ph-actions">
          <span className={`ge-status ${unpublished.length || unsaved.length ? "is-dirty" : ""}`}>
            <i /> {status}
          </span>
          <button className="btn btn-sm" onClick={preview}>
            Preview ↗
          </button>
          <button className="btn btn-sm" disabled={!unpublished.length || busy} onClick={discard}>
            Discard
          </button>
          <button className="btn btn-sm btn-primary" disabled={!unpublished.length || busy} onClick={publish}>
            {busy ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>

      {!draft ? (
        <div className="skel-rows" />
      ) : (
        <div className="ge">
          <nav className="ge-nav" aria-label="Sections">
            {GROUPS.map((g) => (
              <a key={g.id} href={`#ge-${g.id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`ge-${g.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }))}>
                {g.title}
                {g.fields.some(([k, f]) => !same(draft[k]?.[f.name], live[k]?.[f.name])) && <i title="Unpublished change" />}
              </a>
            ))}
            <Link to="/admin/editor" className="ge-visual">
              ✎ Edit visually on the page
            </Link>
          </nav>
          <div>
            {GROUPS.map((g) => (
              <section className="panel" id={`ge-${g.id}`} key={g.id}>
                <div className="panel-head">
                  <div>
                    <h2>{g.title}</h2>
                    <p>{g.desc}</p>
                  </div>
                  {g.link && (
                    <Link to={g.link.to} className="btn btn-sm">
                      {g.link.label}
                    </Link>
                  )}
                </div>
                <div className="form-grid">
                  {g.fields.map(([k, f]) => (
                    <FieldEditor key={`${k}.${f.name}`} field={f} value={draft[k]?.[f.name]} onChange={(v) => setDraft((d) => ({ ...d, [k]: { ...d[k], [f.name]: v } }))} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
