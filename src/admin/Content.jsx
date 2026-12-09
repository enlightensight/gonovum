import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { api } from "../lib/api.js"
import { FieldEditor, PageHead, fmtDateTime, useToast } from "./kit.jsx"
import { SECTIONS } from "./schema.js"

export default function Content() {
  const [all, setAll] = useState(null)
  const [params, setParams] = useSearchParams()
  const key = params.get("section") || SECTIONS[0].key
  const section = SECTIONS.find((s) => s.key === key) || SECTIONS[0]
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  useEffect(() => {
    api("/api/admin/content").then(setAll).catch((e) => toast(e.message, "err"))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (all) setDraft(structuredClone(all[section.key]?.value || {}))
  }, [all, section.key])

  const dirty = useMemo(() => all && draft && JSON.stringify(draft) !== JSON.stringify(all[section.key]?.value || {}), [all, draft, section.key])
  useEffect(() => {
    const warn = (e) => dirty && (e.preventDefault(), (e.returnValue = ""))
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const pick = (k) => {
    if (dirty && !window.confirm("You have unsaved changes in this section. Discard them?")) return
    setParams({ section: k })
  }
  const save = async () => {
    setBusy(true)
    try {
      await api(`/api/admin/content/${section.key}`, { method: "PUT", body: draft })
      setAll((a) => ({ ...a, [section.key]: { value: draft, hasDraft: false, updated_at: new Date().toISOString().replace("T", " ").slice(0, 19) } }))
      toast(`“${section.label}” published`)
    } catch (e) {
      toast(e.message, "err")
    } finally {
      setBusy(false)
    }
  }
  const groups = [...new Set(SECTIONS.map((s) => s.group))]

  return (
    <div className="page">
      <PageHead title="All fields (form view)" sub="Every website setting as a form, including links and options that aren't visible on the page. For most edits, use the visual editor.">
        <Link to="/admin/editor" className="btn btn-primary btn-sm">
          Open visual editor
        </Link>
      </PageHead>
      <div className="cms">
        <nav className="cms-nav" aria-label="Sections">
          {groups.map((g) => (
            <div key={g}>
              <div className="cms-group">{g}</div>
              {SECTIONS.filter((s) => s.group === g).map((s) => (
                <button key={s.key} className={`cms-item ${s.key === section.key ? "is-on" : ""}`} onClick={() => pick(s.key)}>
                  {s.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="cms-main panel">
          <div className="cms-head">
            <div>
              <h2>{section.label}</h2>
              {all?.[section.key]?.updated_at && <p className="muted">Last published {fmtDateTime(all[section.key].updated_at)}</p>}
            </div>
            <div className="cms-actions">
              <a className="btn btn-sm" href={section.page} target="_blank" rel="noreferrer">
                View on site ↗
              </a>
              <button className="btn btn-sm" disabled={!dirty} onClick={() => setDraft(structuredClone(all[section.key]?.value || {}))}>
                Discard
              </button>
              <button className="btn btn-sm btn-primary" disabled={!dirty || busy} onClick={save}>
                {busy ? "Publishing…" : dirty ? "Publish changes" : "Published"}
              </button>
            </div>
          </div>
          {all?.[section.key]?.hasDraft && (
            <div className="alert is-warn" style={{ marginBottom: 16 }}>
              This section has unpublished edits in the <Link to="/admin/pages">visual editor</Link>. The form below shows the live version; publishing from here replaces those edits.
            </div>
          )}
          {!draft ? (
            <div className="skel-rows" />
          ) : (
            <div className="form-grid">
              {section.fields.map((f) => (
                <FieldEditor key={f.name} field={f} value={draft[f.name]} onChange={(x) => setDraft((d) => ({ ...d, [f.name]: x }))} />
              ))}
            </div>
          )}
        </div>
      </div>
      {dirty && (
        <div className="savebar">
          <span>Unsaved changes in “{section.label}”</span>
          <button className="btn btn-sm btn-primary" onClick={save} disabled={busy}>
            Publish changes
          </button>
        </div>
      )}
    </div>
  )
}
