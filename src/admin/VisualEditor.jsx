import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { api } from "../lib/api.js"
import { SiteCtx } from "../site/context.js"
import { EditCtx, getIn, setIn } from "../site/edit.jsx"
import { SiteBody } from "../site/Site.jsx"
import { useToast } from "./kit.jsx"
import "./editor.css"
import "./editor-sections.css"

const BASE = "/admin/editor"
const BUILTIN_PATH = { home: "", studies: "studies", process: "understanding-the-process", collaborate: "collaborate-with-novum", faq: "faq", contact: "contact", "packing-list": "learn-more/packing-list", eligibility: "eligibility-form", "thank-you": "thank-you" }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * The website itself, rendered inside the admin with every text, photo and section editable in place.
 * Edits autosave as a draft on the server; "Preview" shows the draft site; "Publish" makes it live.
 */
export default function VisualEditor() {
  const [state, setState] = useState(null) // { published, pages, locations }
  const [saved, setSaved] = useState(null) // drafts as stored on the server
  const [draft, setDraft] = useState(null) // what is on screen
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const load = useCallback(
    () =>
      api("/api/admin/editor")
        .then((d) => {
          setState({ published: d.published, pages: d.pages, locations: d.locations })
          setSaved(structuredClone(d.content))
          setDraft(structuredClone(d.content))
        })
        .catch((e) => toast(e.message, "err")),
    [toast],
  )
  useEffect(() => {
    document.title = "Website editor · GoNovum Admin"
    load()
  }, [load])

  const unsavedKeys = useMemo(() => (draft && saved ? Object.keys(draft).filter((k) => !same(draft[k], saved[k])) : []), [draft, saved])
  const unpublishedKeys = useMemo(() => (draft && state ? Object.keys(draft).filter((k) => !same(draft[k], state.published[k])) : []), [draft, state])

  // Autosave the draft a moment after typing stops.
  const saveDraft = useCallback(async () => {
    if (!unsavedKeys.length) return true
    const body = Object.fromEntries(unsavedKeys.map((k) => [k, draft[k]]))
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
  }, [unsavedKeys, draft, toast])
  const timer = useRef()
  useEffect(() => {
    if (!unsavedKeys.length) return
    clearTimeout(timer.current)
    timer.current = setTimeout(saveDraft, 1200)
    return () => clearTimeout(timer.current)
  }, [unsavedKeys, saveDraft])

  useEffect(() => {
    const warn = (e) => unsavedKeys.length && (e.preventDefault(), (e.returnValue = ""))
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsavedKeys])

  const editApi = useMemo(() => {
    const list = (d, k, p) => [...(getIn(d[k], p) || [])]
    return {
      set: (k, p, v) => setDraft((d) => ({ ...d, [k]: setIn(d[k] || {}, p, v) })),
      insert: (k, p, item, at) =>
        setDraft((d) => {
          const l = list(d, k, p)
          l.splice(at ?? l.length, 0, item)
          return { ...d, [k]: setIn(d[k] || {}, p, l) }
        }),
      remove: (k, p, i) => setDraft((d) => ({ ...d, [k]: setIn(d[k] || {}, p, list(d, k, p).filter((_, j) => j !== i)) })),
      move: (k, p, i, dir) =>
        setDraft((d) => {
          const l = list(d, k, p)
          const [x] = l.splice(i, 1)
          l.splice(i + dir, 0, x)
          return { ...d, [k]: setIn(d[k] || {}, p, l) }
        }),
      upload: async (file) => {
        const fd = new FormData()
        fd.append("file", file)
        try {
          const r = await api("/api/admin/upload", { method: "POST", body: fd })
          toast("Photo uploaded")
          return r.url
        } catch (e) {
          toast(e.message, "err")
          throw e
        }
      },
    }
  }, [toast])

  const current = pathname.slice(BASE.length).replace(/^\/+|\/+$/g, "")
  const page = useMemo(() => {
    if (!state) return null
    const builtin = Object.entries(BUILTIN_PATH).find(([, p]) => p === current || (p === "eligibility-form" && current === "e-survey1"))
    return state.pages.find((p) => (builtin ? p.key === builtin[0] : p.kind === "custom" && p.slug === current)) || null
  }, [state, current])

  const publish = async () => {
    setBusy(true)
    try {
      if (!(await saveDraft())) return
      const keys = [...unpublishedKeys]
      if (offline && !keys.includes(`page:${page.key}`)) keys.push(`page:${page.key}`) // an offline page goes live on publish
      await api("/api/admin/publish", { method: "POST", body: { keys } })
      toast("Published. The changes are live on the website.")
      await load()
    } catch (e) {
      toast(e.message, "err")
    } finally {
      setBusy(false)
    }
  }
  const discard = async () => {
    if (!window.confirm("Discard all unpublished changes and go back to the live version?")) return
    setBusy(true)
    try {
      await api("/api/admin/discard", { method: "POST", body: { keys: Object.keys(state.published) } })
      toast("Changes discarded")
      await load()
    } finally {
      setBusy(false)
    }
  }
  const preview = async () => {
    await saveDraft()
    window.open(`/${current}?preview=1`, "_blank", "noopener")
  }
  const leave = useCallback(
    async (to) => {
      if (unsavedKeys.length) await saveDraft()
      navigate(to)
    },
    [unsavedKeys, saveDraft, navigate],
  )

  // Links inside the page: clicking editable text edits it; clicking elsewhere on a link moves the editor to that page.
  const onClickCapture = (e) => {
    const a = e.target.closest("a")
    if (!a) return
    e.preventDefault()
    if (e.target.closest("[contenteditable]")) return
    const href = a.getAttribute("href") || ""
    if (href.startsWith("/admin")) return leave(href)
    if (href.startsWith("#")) return document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" })
    if (href.startsWith("/")) navigate(BASE + (href === "/" ? "" : href.replace(/\?.*$/, "")))
  }

  if (!state || !draft) return <div className="ve-loading">Loading the website…</div>

  const offline = !!(page && page.kind === "custom" && page.status !== "live")
  const pageOptions = [
    ...state.pages.map((p) => ({
      path: p.kind === "custom" ? p.slug : BUILTIN_PATH[p.key],
      label: `${p.kind === "custom" ? "◇ " : ""}${draft[`page:${p.key}`]?.title || p.key}${p.kind === "custom" && p.status !== "live" ? " (offline)" : ""}`,
    })),
    ...state.locations.map((l) => ({ path: `location/${l.slug}`, label: `Location: ${l.name}` })),
  ]
  const status = unsavedKeys.length || saving ? "saving" : unpublishedKeys.length ? "draft" : offline ? "offline" : "live"

  return (
    <div className="ve">
      <header className="ve-bar">
        <div className="ve-bar-left">
          <button type="button" className="ve-btn is-ghost" onClick={() => leave("/admin/pages")} title="Back to the page list">
            ← Pages
          </button>
          <span className="ve-brand">Website editor</span>
          <label className="ve-page">
            <span>Page</span>
            <select
              value={pageOptions.some((p) => p.path === current) ? current : ""}
              onChange={(e) => (e.target.value === "__new" ? leave("/admin/pages?new=1") : navigate(`${BASE}/${e.target.value}`.replace(/\/$/, "")))}
            >
              {!pageOptions.some((p) => p.path === current) && <option value="">This page</option>}
              {pageOptions.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.label}
                </option>
              ))}
              <option value="__new">+ New page…</option>
            </select>
          </label>
          {page && (
            <button type="button" className="ve-btn is-ghost" onClick={() => setSettings(true)}>
              ⚙ Page settings
            </button>
          )}
        </div>
        <div className="ve-status" title={unpublishedKeys.join(", ")}>
          <i className={status === "live" ? "" : "is-dirty"} />
          {status === "saving"
            ? "Saving draft…"
            : status === "draft"
              ? `Draft saved · ${unpublishedKeys.length} unpublished${offline ? " · page offline" : ""}`
              : status === "offline"
                ? "This page is offline · publish to put it live"
                : "Everything is live"}
        </div>
        <div className="ve-bar-right">
          <button type="button" className="ve-btn is-ghost" onClick={preview} title="Open the saved draft in a new tab">
            Preview ↗
          </button>
          <button type="button" className="ve-btn" disabled={!unpublishedKeys.length || busy} onClick={discard}>
            Discard
          </button>
          <button type="button" className="ve-btn is-primary" disabled={status === "live" || busy} onClick={publish}>
            {busy ? "Publishing…" : "Publish"}
          </button>
        </div>
      </header>
      <div className="ve-tip">
        Click any text to change it. Hover a photo to replace it. Hover a section for its toolbar, or use <b>+ Add section</b>. Edits save as a draft automatically; visitors see them after <b>Publish</b>.
      </div>
      <div className="ve-canvas" onClickCapture={onClickCapture} onSubmitCapture={(e) => (e.preventDefault(), e.stopPropagation())}>
        <SiteCtx.Provider value={{ content: draft, pages: state.pages, locations: state.locations, referral: {}, preview: false }}>
          <EditCtx.Provider value={editApi}>
            <SiteBody />
          </EditCtx.Provider>
        </SiteCtx.Provider>
      </div>
      {settings && page && (
        <PageSettings
          page={page}
          data={draft[`page:${page.key}`] || {}}
          onChange={(patch) => setDraft((d) => ({ ...d, [`page:${page.key}`]: { ...d[`page:${page.key}`], ...patch } }))}
          onSlug={async (slug) => {
            await saveDraft()
            const r = await api(`/api/admin/pages/${page.key}`, { method: "PATCH", body: { slug } })
            setState((s) => ({ ...s, pages: s.pages.map((p) => (p.key === page.key ? { ...p, slug: r.slug } : p)) }))
            navigate(`${BASE}/${r.slug}`)
            toast("Page address changed")
          }}
          onClose={() => setSettings(false)}
        />
      )}
    </div>
  )
}

function PageSettings({ page, data, onChange, onSlug, onClose }) {
  const [slug, setSlug] = useState(page.slug)
  const [err, setErr] = useState("")
  const custom = page.kind === "custom"
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [onClose])
  const set = (k) => (e) => onChange({ [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })
  return (
    <div className="ve-drawer-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="ve-drawer" role="dialog" aria-modal="true" aria-label="Page settings">
        <header>
          <h2>Page settings</h2>
          <button type="button" className="ve-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="ve-dbody">
          <label>
            Page name
            <input value={data.title || ""} onChange={set("title")} />
            <small>Used in the menu, footer and the admin page list.</small>
          </label>
          {custom && (
            <label>
              Address
              <span style={{ display: "flex", gap: 6 }}>
                <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
                <button
                  type="button"
                  className="ve-btn"
                  disabled={slug === page.slug}
                  onClick={() =>
                    onSlug(slug)
                      .then(() => setErr(""))
                      .catch((e) => setErr(e.message))
                  }
                >
                  Change
                </button>
              </span>
              <small>gonovum.com/{slug}. Changing it breaks links and QR codes that use the old address.</small>
              {err && <small style={{ color: "#c2412d" }}>{err}</small>}
            </label>
          )}
          <label>
            Search engine title
            <input value={data.seoTitle || ""} onChange={set("seoTitle")} maxLength={160} />
            <small>{(data.seoTitle || "").length}/60 characters recommended</small>
          </label>
          <label>
            Meta description
            <textarea rows={3} value={data.metaDesc || ""} onChange={set("metaDesc")} maxLength={320} />
            <small>{(data.metaDesc || "").length}/160 characters recommended</small>
          </label>
          <div className="ve-serp" aria-label="Search result preview">
            <b>{data.seoTitle || data.title}</b>
            <em>www.gonovum.com/{page.slug}</em>
            <span>{data.metaDesc || "Add a meta description to control the text under the title in Google."}</span>
          </div>
          {custom && (
            <>
              <label className="ve-check">
                <input type="checkbox" checked={!!data.menu} onChange={set("menu")} /> Show in the top menu
              </label>
              <label className="ve-check">
                <input type="checkbox" checked={!!data.footer} onChange={set("footer")} /> Show in the footer
              </label>
            </>
          )}
        </div>
        <footer>
          <small style={{ color: "#7c8794", flex: 1 }}>Saved as a draft. Goes live with Publish.</small>
          <button type="button" className="ve-btn is-primary" onClick={onClose}>
            Done
          </button>
        </footer>
      </aside>
    </div>
  )
}
