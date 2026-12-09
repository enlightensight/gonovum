import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { api } from "../lib/api.js"

/* ---------------------------------------------------------------- toast */

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastHost({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, kind = "ok") => {
    const id = Math.random()
    setItems((l) => [...l, { id, text, kind }])
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 3600)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast is-${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------------------------------------------------------------- layout bits */

export function PageHead({ title, sub, children }) {
  return (
    <div className="ph">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="ph-actions">{children}</div>}
    </div>
  )
}

export function Drawer({ title, onClose, children, footer, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const prev = document.activeElement
    ;(ref.current?.querySelector(".drawer-body input:not([type=hidden]), .drawer-body select, .drawer-body textarea") || ref.current?.querySelector("button"))?.focus()
    const esc = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", esc)
    return () => {
      window.removeEventListener("keydown", esc)
      prev?.focus?.()
    }
  }, [onClose])
  return (
    <div className="drawer-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside ref={ref} className={`drawer ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="drawer-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer && <footer className="drawer-foot">{footer}</footer>}
      </aside>
    </div>
  )
}

export function Confirm({ label = "Delete", confirm = "Click again to confirm", onConfirm, className = "btn btn-danger-ghost btn-sm" }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button type="button" className={`${className} ${armed ? "is-armed" : ""}`} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirm : label}
    </button>
  )
}

export function Empty({ title, text, children }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

export function Badge({ children, tone = "neutral" }) {
  return <span className={`badge is-${tone}`}>{children}</span>
}

/* ---------------------------------------------------------------- inputs */

export function Field({ label, help, children, wide }) {
  return (
    <label className={`af ${wide ? "is-wide" : ""}`}>
      <span className="af-label">{label}</span>
      {children}
      {help && <span className="af-help">{help}</span>}
    </label>
  )
}

export function AutoTextarea(props) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight + 2, 640)}px`
  }, [props.value])
  return <textarea ref={ref} rows={2} {...props} />
}

export function ImageInput({ value, onChange }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  const upload = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const r = await api("/api/admin/upload", { method: "POST", body: fd })
      onChange(r.url)
      toast("Image uploaded")
    } catch (e) {
      toast(e.message, "err")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className="img-in"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        upload(e.dataTransfer.files?.[0])
      }}
    >
      <div className="img-prev">{value ? <img src={value} alt="" /> : <span>No image</span>}</div>
      <div className="img-ctl">
        <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "Uploading…" : value ? "Replace image" : "Upload image"}
        </button>
        <span className="af-help">or drop a file here · PNG, JPG, WebP up to 8 MB</span>
        <input value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… or https://…" />
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </div>
  )
}

/** Renders one CMS field (recursively for lists). */
export function FieldEditor({ field, value, onChange }) {
  const v = value ?? (field.type === "list" ? [] : "")
  switch (field.type) {
    case "textarea":
    case "lines":
    case "rich":
      return (
        <Field label={field.label} help={field.help || (field.type === "lines" ? "One item per line." : null)} wide>
          <AutoTextarea value={v} onChange={(e) => onChange(e.target.value)} className={field.type === "rich" ? "is-rich" : ""} />
        </Field>
      )
    case "image":
      return (
        <Field label={field.label} help={field.help} wide>
          <ImageInput value={v} onChange={onChange} />
        </Field>
      )
    case "list":
      return <ListEditor field={field} value={v} onChange={onChange} />
    default:
      return (
        <Field label={field.label} help={field.help}>
          <input type={field.type === "url" ? "url" : field.type === "number" ? "number" : "text"} value={v} onChange={(e) => onChange(e.target.value)} />
        </Field>
      )
  }
}

function ListEditor({ field, value, onChange }) {
  const [open, setOpen] = useState(-1)
  const items = Array.isArray(value) ? value : []
  const update = (i, patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i, d) => {
    const next = [...items]
    const [x] = next.splice(i, 1)
    next.splice(i + d, 0, x)
    onChange(next)
    setOpen(i + d)
  }
  return (
    <div className="list-ed af is-wide">
      <span className="af-label">
        {field.label} <em>{items.length}</em>
      </span>
      {items.map((it, i) => (
        <div className={`li ${open === i ? "is-open" : ""}`} key={i}>
          <div className="li-head">
            <button type="button" className="li-toggle" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              <span className="li-n">{i + 1}</span>
              <span className="li-title">{field.itemLabel?.(it) || `Item ${i + 1}`}</span>
            </button>
            <div className="li-tools">
              <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                ↑
              </button>
              <button type="button" className="icon-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                ↓
              </button>
              <Confirm label="Remove" confirm="Sure?" className="btn btn-danger-ghost btn-xs" onConfirm={() => onChange(items.filter((_, j) => j !== i))} />
            </div>
          </div>
          {open === i && (
            <div className="li-body form-grid">
              {field.fields.map((f) => (
                <FieldEditor key={f.name} field={f} value={it[f.name]} onChange={(x) => update(i, { [f.name]: x })} />
              ))}
            </div>
          )}
        </div>
      ))}
      <button
        type="button"
        className="btn btn-sm add-item"
        onClick={() => {
          onChange([...items, Object.fromEntries(field.fields.map((f) => [f.name, ""]))])
          setOpen(items.length)
        }}
      >
        + Add {field.label.toLowerCase().replace(/s$/, "")}
      </button>
    </div>
  )
}

export const fmtDateTime = (s) => {
  if (!s) return ""
  const d = new Date(s.replace(" ", "T") + (s.includes("Z") ? "" : "Z"))
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
}
