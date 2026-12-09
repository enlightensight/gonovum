// Inline ("click to edit") building blocks. On the public site there is no EditCtx, so every
// component here renders plain content. Inside the admin's visual editor they become editable.

import { createContext, useContext, useLayoutEffect, useRef, useState } from "react"
import Rich from "../lib/Rich.jsx"
import { useSite } from "./context.js"

export const EditCtx = createContext(null)
export const useEdit = () => useContext(EditCtx)

const toPath = (p) => (Array.isArray(p) ? p : p == null ? [] : [p])
export function getIn(obj, path) {
  return toPath(path).reduce((o, k) => (o == null ? undefined : o[k]), obj)
}
export function setIn(obj, path, value) {
  const [head, ...rest] = toPath(path)
  if (head === undefined) return value
  const base = Array.isArray(obj) ? [...obj] : { ...(obj || {}) }
  base[head] = rest.length ? setIn(base[head] ?? (typeof rest[0] === "number" ? [] : {}), rest, value) : value
  return base
}

/** Read a CMS value: v("home.hero", "title") or v("home.faq", ["items", 0, "q"]). */
export function useValue(k, p, fallback = "") {
  const { content } = useSite()
  return getIn(content[k], p) ?? fallback
}

/** A contentEditable element that keeps the caret stable while React re-renders. */
function EditableText({ as: Tag = "span", value, onChange, multiline, className = "", placeholder, style }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && document.activeElement !== el && el.innerText !== value) el.innerText = value || ""
  }, [value])
  return (
    <Tag
      ref={ref}
      className={`ve-text ${multiline ? "is-multi" : ""} ${className}`}
      style={style}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder || "Click to add text"}
      onInput={(e) => onChange(e.currentTarget.innerText.replace(/\n$/, ""))}
      onKeyDown={(e) => {
        if (e.key === "Escape" || (e.key === "Enter" && !multiline)) {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === " ") e.stopPropagation()
      }}
      onPaste={(e) => {
        e.preventDefault()
        const text = e.clipboardData.getData("text/plain")
        document.execCommand("insertText", false, multiline ? text : text.replace(/\s*\n\s*/g, " "))
      }}
    />
  )
}

/** Editable text. Renders plain text on the public site. */
export function T({ k, p, as: Tag = "span", className = "", multiline, placeholder, fallback = "", style }) {
  const ed = useEdit()
  const value = useValue(k, p, fallback)
  if (!ed) return Tag === "span" && !className && !style ? value : <Tag className={className} style={style}>{value}</Tag>
  return <EditableText as={Tag} className={className} style={style} value={value} multiline={multiline} placeholder={placeholder} onChange={(v) => ed.set(k, p, v)} />
}

/** Rich text (paragraphs, bullets, sub-headings). Shows the formatted text; click it to edit the source. */
export function RichT({ k, p, className = "" }) {
  const ed = useEdit()
  const value = useValue(k, p)
  const [active, setActive] = useState(false)
  if (!ed) return <Rich text={value} className={className} />
  if (!active)
    return (
      <div className={`ve-rich ${className}`} onClick={() => setActive(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setActive(true)}>
        {value ? <Rich text={value} className={className} /> : <p className="ve-empty">Click to add text</p>}
        <span className="ve-hint">Click to edit</span>
      </div>
    )
  return (
    <div className="ve-rich-edit">
      <AutoFocus>
        <EditableText as="div" multiline className={`${className} ve-rich-src`} value={value} onChange={(v) => ed.set(k, p, v)} />
      </AutoFocus>
      <div className="ve-rich-help">
        Blank line = new paragraph · <b>- </b> bullet · <b>### </b> sub-heading · <b>**bold**</b>
        <button type="button" onClick={() => setActive(false)}>
          Done
        </button>
      </div>
    </div>
  )
}

function AutoFocus({ children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current?.querySelector("[contenteditable]")
    if (!el) return
    el.focus()
    const r = document.createRange()
    r.selectNodeContents(el)
    r.collapse(false)
    const s = window.getSelection()
    s.removeAllRanges()
    s.addRange(r)
  }, [])
  return <div ref={ref}>{children}</div>
}

/** "Replace photo" button laid over an image. Put it inside a positioned container. */
export function ImageSlot({ k, p, label = "Replace photo" }) {
  const ed = useEdit()
  const [busy, setBusy] = useState(false)
  if (!ed) return null
  const pick = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      ed.set(k, p, await ed.upload(file))
    } finally {
      setBusy(false)
    }
  }
  return (
    <label
      className="ve-img"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        pick(e.dataTransfer.files?.[0])
      }}
    >
      <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <span>{busy ? "Uploading…" : `📷 ${label}`}</span>
    </label>
  )
}

/** Button that edits a URL value (e.g. a video embed) through a prompt. */
export function UrlSlot({ k, p, label }) {
  const ed = useEdit()
  const value = useValue(k, p)
  if (!ed) return null
  return (
    <button
      type="button"
      className="ve-url"
      onClick={() => {
        const next = window.prompt(label, value)
        if (next !== null) ed.set(k, p, next.trim())
      }}
    >
      🔗 {label}
    </button>
  )
}

/** Move / delete controls for one item of a CMS list. The parent needs the class from itemClass(). */
export function ItemTools({ k, p, i, n, noun = "item" }) {
  const ed = useEdit()
  if (!ed) return null
  return (
    <span className="ve-tools" onClick={(e) => e.stopPropagation()}>
      <button type="button" disabled={i === 0} onClick={() => ed.move(k, p, i, -1)} title={`Move ${noun} up`} aria-label={`Move ${noun} up`}>
        ↑
      </button>
      <button type="button" disabled={i === n - 1} onClick={() => ed.move(k, p, i, 1)} title={`Move ${noun} down`} aria-label={`Move ${noun} down`}>
        ↓
      </button>
      <button type="button" className="is-del" onClick={() => window.confirm(`Delete this ${noun}?`) && ed.remove(k, p, i)} title={`Delete ${noun}`} aria-label={`Delete ${noun}`}>
        ✕
      </button>
    </span>
  )
}

export function AddItem({ k, p, item, label }) {
  const ed = useEdit()
  if (!ed) return null
  return (
    <button type="button" className="ve-add" onClick={() => ed.insert(k, p, item)}>
      + {label}
    </button>
  )
}

export const itemClass = (ed) => (ed ? "ve-item" : "")

/** Note shown only in the editor, e.g. "Studies are managed in the Studies list". */
export function EditNote({ children }) {
  const ed = useEdit()
  if (!ed) return null
  return <div className="ve-note">{children}</div>
}
