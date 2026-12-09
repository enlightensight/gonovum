import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { api } from "../lib/api.js"
import { PAGE_TEMPLATES } from "../shared/sections.js"
import "./pages.css"
import { Badge, Confirm, Drawer, Empty, Field, PageHead, fmtDateTime, useToast } from "./kit.jsx"

const editorPath = (p) => (p.kind === "global" ? "/admin/pages/global" : `/admin/editor${p.path === "/" ? "" : p.path}`)

function Status({ p }) {
  if (p.kind === "custom" && p.status !== "live") return <Badge>{p.neverPublished ? "Draft only" : "Offline"}</Badge>
  if (p.hasDraft) return <Badge tone="warn">Live · unpublished edits</Badge>
  return <Badge tone="good">Live</Badge>
}

export default function Pages() {
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState("")
  const [tab, setTab] = useState("all")
  const [params, setParams] = useSearchParams()
  const [busy, setBusy] = useState("")
  const toast = useToast()
  const creating = params.get("new") === "1"

  const load = () => api("/api/admin/pages").then(setRows).catch((e) => toast(e.message, "err"))
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const act = async (p, action, done) => {
    setBusy(`${p.key}:${action}`)
    try {
      if (action === "delete") await api(`/api/admin/pages/${p.key}`, { method: "DELETE" })
      else await api(`/api/admin/pages/${p.key}/${action}`, { method: "POST" })
      toast(done)
      await load()
    } catch (e) {
      toast(e.message, "err")
    } finally {
      setBusy("")
    }
  }

  const inTab = (p) =>
    tab === "all" ||
    (tab === "custom" && p.kind === "custom") ||
    (tab === "builtin" && p.kind !== "custom") ||
    (tab === "drafts" && (p.hasDraft || p.status !== "live"))
  const list = (rows || []).filter((p) => inTab(p) && (!q.trim() || `${p.title} ${p.path} ${p.metaDesc || ""}`.toLowerCase().includes(q.toLowerCase())))
  const counts = {
    all: rows?.length || 0,
    builtin: rows?.filter((p) => p.kind !== "custom").length || 0,
    custom: rows?.filter((p) => p.kind === "custom").length || 0,
    drafts: rows?.filter((p) => p.hasDraft || p.status !== "live").length || 0,
  }

  return (
    <div className="page">
      <PageHead title="Pages" sub="Every page of the website. Edit a page to change its text, photos and sections; changes stay as a draft until you publish.">
        <Link to="/admin/editor" className="btn btn-sm">
          Open visual editor
        </Link>
        <button className="btn btn-primary btn-sm" onClick={() => setParams({ new: "1" })}>
          + Create new page
        </button>
      </PageHead>

      <div className="filters">
        <div className="seg" role="tablist">
          {[
            ["all", "All"],
            ["builtin", "Built-in"],
            ["custom", "Custom"],
            ["drafts", "Unpublished"],
          ].map(([k, l]) => (
            <button key={k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>
              {l} <span className="muted">{counts[k]}</span>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search pages…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="panel is-flush">
        {!rows ? (
          <div className="skel-rows" />
        ) : !list.length ? (
          <Empty title="No pages match" text={q ? `Nothing matched “${q}”.` : "Create a page to get started."}>
            <button className="btn btn-primary btn-sm" onClick={() => setParams({ new: "1" })}>
              Create new page
            </button>
          </Empty>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last change</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const custom = p.kind === "custom"
                  const live = p.status === "live"
                  return (
                    <tr key={p.key}>
                      <td>
                        <Link to={editorPath(p)} className="pg-title">
                          {p.title}
                        </Link>
                        <div className="muted mono">{p.kind === "global" ? "on every page" : p.path}</div>
                        {custom && (p.menu || p.footer) && (
                          <div className="pg-flags">
                            {p.menu && <Badge tone="blue">In menu</Badge>}
                            {p.footer && <Badge tone="blue">In footer</Badge>}
                          </div>
                        )}
                      </td>
                      <td>
                        {p.kind === "global" ? "Site-wide" : custom ? `Custom · ${p.sections} sections` : `Built-in${p.sections ? ` · +${p.sections} sections` : ""}`}
                      </td>
                      <td>
                        <Status p={p} />
                      </td>
                      <td className="nowrap muted">{p.updated_at ? fmtDateTime(p.updated_at) : "—"}</td>
                      <td>
                        <div className="row-actions">
                          {(p.hasDraft || (custom && !live)) && (
                            <button className="btn btn-xs btn-primary" disabled={!!busy} onClick={() => act(p, "publish", `“${p.title}” is live`)}>
                              {busy === `${p.key}:publish` ? "Publishing…" : "Publish"}
                            </button>
                          )}
                          <Link className="btn btn-xs" to={editorPath(p)}>
                            Edit
                          </Link>
                          <a className="btn btn-xs" href={`${p.path}?preview=1`} target="_blank" rel="noreferrer" title="Open the draft in a new tab">
                            Preview
                          </a>
                          {(live || !custom) && (
                            <a className="btn btn-xs" href={p.path} target="_blank" rel="noreferrer" title="Open the live page">
                              View ↗
                            </a>
                          )}
                          <details className="more">
                            <summary className="btn btn-xs" aria-label="More actions">
                              ⋯
                            </summary>
                            <div className="more-menu">
                              {p.hasDraft && <button onClick={() => act(p, "discard", "Unpublished edits discarded")}>Discard unpublished edits</button>}
                              {custom && live && <button onClick={() => act(p, "unpublish", `“${p.title}” is offline`)}>Take offline (unpublish)</button>}
                              {custom && <button onClick={() => act(p, "duplicate", "Page duplicated (offline)")}>Duplicate</button>}
                              {custom && (
                                <Confirm
                                  label="Delete page…"
                                  confirm="Click again to delete for good"
                                  className="danger"
                                  onConfirm={() => act(p, "delete", `“${p.title}” deleted`)}
                                />
                              )}
                              {p.kind === "builtin" && (
                                <Confirm
                                  label="Reset to original content…"
                                  confirm="Click again: this replaces all edits"
                                  className="danger"
                                  onConfirm={() => act(p, "delete", `“${p.title}” reset to the original content`)}
                                />
                              )}
                              {p.kind === "global" && !p.hasDraft && <span className="muted">No other actions</span>}
                            </div>
                          </details>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && <CreatePage onClose={() => setParams({})} />}
    </div>
  )
}

function CreatePage({ onClose }) {
  const [v, setV] = useState({ title: "", slug: "", seoTitle: "", metaDesc: "", template: "info", menu: false, footer: true })
  const [slugTouched, setSlugTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const slugify = (s) =>
    s
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const r = await api("/api/admin/pages", { method: "POST", body: v })
      toast("Page created as a draft. Edit it, then publish.")
      navigate(`/admin/editor/${r.slug}`)
    } catch (err) {
      toast(err.message, "err")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      wide
      title="Create new page"
      onClose={onClose}
      footer={
        <>
          <span className="grow muted">The page starts offline. Nobody sees it until you publish.</span>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-sm btn-primary" form="create-page" disabled={busy}>
            {busy ? "Creating…" : "Create & open editor"}
          </button>
        </>
      }
    >
      <form id="create-page" className="form-grid" onSubmit={submit}>
        <Field label="Page title" wide>
          <input
            value={v.title}
            required
            autoFocus
            placeholder="e.g. Women's Health Studies"
            onChange={(e) => {
              const title = e.target.value
              setV((s) => ({ ...s, title, slug: slugTouched ? s.slug : slugify(title), seoTitle: s.seoTitle && slugTouched ? s.seoTitle : title ? `${title} · GoNovum` : "" }))
            }}
          />
        </Field>
        <Field label="Address" help={`www.gonovum.com/${v.slug || "your-page"}`} wide>
          <input
            value={v.slug}
            className="mono"
            onChange={(e) => {
              setSlugTouched(true)
              setV((s) => ({ ...s, slug: slugify(e.target.value) }))
            }}
            placeholder="womens-health-studies"
          />
        </Field>
        <Field label="Search engine title" wide>
          <input value={v.seoTitle} onChange={set("seoTitle")} maxLength={160} />
        </Field>
        <Field label="Meta description" help="One or two sentences shown under the title in Google (150–160 characters)." wide>
          <textarea rows={2} value={v.metaDesc} onChange={set("metaDesc")} maxLength={320} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={v.menu} onChange={set("menu")} /> Show in the top menu
        </label>
        <label className="check">
          <input type="checkbox" checked={v.footer} onChange={set("footer")} /> Show in the footer
        </label>
        <div className="af is-wide">
          <span className="af-label">Starter layout</span>
          <div className="tpl-grid">
            {PAGE_TEMPLATES.map((t) => (
              <label key={t.id} className={`tpl ${v.template === t.id ? "is-on" : ""}`}>
                <input type="radio" name="template" value={t.id} checked={v.template === t.id} onChange={set("template")} />
                <b>{t.name}</b>
                <span>{t.desc}</span>
                <em>{t.sections.length} sections</em>
              </label>
            ))}
          </div>
        </div>
      </form>
    </Drawer>
  )
}
