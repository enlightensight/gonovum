import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { T, getIn, useEdit } from "./edit.jsx"
import { useSite } from "./context.js"
import { CalendarCheck, Gift, Hash, Pill } from "./icons.jsx"

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Scroll reveal for `.rv` elements, powered by Framer Motion (see motion.jsx). */
export { useMotionReveal as useReveal } from "./motion.jsx"

/** Serif headline whose lines rise in one after another. Pass k/p to make it editable in the visual editor. */
export function Title({ text, k, p, as: Tag = "h2", className = "", shown }) {
  const ed = useEdit()
  const { content } = useSite()
  if (ed && k) return <T k={k} p={p} as={Tag} className={`title ${className}`} multiline placeholder="Headline" />
  const value = k ? getIn(content[k], p) ?? "" : text
  return (
    <Tag className={`title ${className}`}>
      {String(value || "")
        .split("\n")
        .map((line, i) => (
          <span className={`title-line ${shown ? "is-in" : "rv"}`} style={{ "--d": `${i * 90}ms` }} key={i}>
            <span>{line}</span>
          </span>
        ))}
    </Tag>
  )
}

export function Kicker({ children, light, k, p }) {
  const ed = useEdit()
  const { content } = useSite()
  if (k && !ed && !getIn(content[k], p)) return null // empty label: hide on the website
  return <div className={`kicker rv ${light ? "is-light" : ""}`}>{k ? <T k={k} p={p} placeholder="Label" /> : children}</div>
}

/** Number that counts up when it scrolls into view. */
export function CountUp({ value, prefix = "", suffix = "" }) {
  const target = parseFloat(String(value).replace(/[^0-9.]/g, "")) || 0
  const decimals = (String(value).split(".")[1] || "").length
  const [n, setN] = useState(reduced() ? target : 0)
  const ref = useRef(null)
  useEffect(() => {
    if (reduced()) return setN(target)
    const el = ref.current
    let raf
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1600)
        setN(target * (1 - Math.pow(1 - p, 4)))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [target])
  return (
    <span ref={ref} className="countup">
      {prefix}
      {n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  )
}

/** A framed photo that opens toward full width as it scrolls through the viewport. */
export function Vista({ src, alt = "", children, className = "", open = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !open || reduced()) return el?.style.setProperty("--open", 1)
    let raf
    const update = () => {
      raf = null
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.75)))
      el.style.setProperty("--open", p.toFixed(3))
    }
    const onScroll = () => raf || (raf = requestAnimationFrame(update))
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [open])
  return (
    <div ref={ref} className={`vista ${className}`}>
      <div className="vista-frame">
        {src && <img src={src} alt={alt} loading="lazy" decoding="async" />}
        <div className="vista-shade" />
        {children}
      </div>
    </div>
  )
}

export function Accordion({ items }) {
  const [open, setOpen] = useState(0)
  const ed = useEdit()
  return (
    <div className="acc">
      {items.map((it, i) => (
        <div className={`acc-item ${open === i ? "is-open" : ""} ${ed ? "ve-item" : ""}`} key={i}>
          {ed ? (
            // In the editor the question is editable text, so only the round icon toggles the answer.
            <div className="acc-q">
              <span>{it.q}</span>
              <button type="button" className="acc-toggle" aria-expanded={open === i} aria-label={open === i ? "Close answer" : "Open answer"} onClick={() => setOpen(open === i ? -1 : i)}>
                <i aria-hidden="true" />
              </button>
              {it.tools}
            </div>
          ) : (
            <button className="acc-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span>{it.q}</span>
              <i aria-hidden="true" />
            </button>
          )}
          <div className="acc-a" role="region">
            <div>{it.a}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function fmtDate(d) {
  if (!d) return ""
  const [y, m, day] = d.split("-").map(Number)
  return new Date(y, m - 1, day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function studyWhen(s) {
  if (s.ongoing) return "Ongoing"
  if (s.start_date && s.end_date) return `${fmtDate(s.start_date)} – ${fmtDate(s.end_date)}`
  return fmtDate(s.start_date || s.end_date) || "Dates to be announced"
}

const today = () => new Date().toISOString().slice(0, 10)

/** "current" (ongoing or already started) or "upcoming" (starts in the future). */
export function studyState(s) {
  if (s.ongoing || !s.start_date || s.start_date <= today()) return "current"
  return "upcoming"
}

const STUDY_COVERS = ["/images/stock/patient-clinician.jpg", "/images/stock/consult-office.jpg", "/images/stock/bp-check.jpg"]
const WOMEN_COVERS = ["/images/stock/study-women.jpg", "/images/stock/hero-consult.jpg", "/images/stock/senior-woman.jpg"]

/** Card photo: the study's own photo, else a stock photo that fits who the study is for. */
export function studyCover(s, i = 0) {
  if (s.image) return s.image
  const text = `${s.title} ${(s.criteria || []).join(" ")}`
  const set = /postmenopausal|female|women|woman/i.test(text) ? WOMEN_COVERS : STUDY_COVERS
  return set[i % set.length]
}

export function StudyCard({ s, i = 0 }) {
  const state = studyState(s)
  return (
    <Link to={`/study/${s.slug}`} className="study rv" style={{ "--d": `${(i % 3) * 110}ms` }}>
      <div className="study-cover">
        <img src={studyCover(s, i)} alt="" loading="lazy" decoding="async" />
        <div className="study-top">
          <span className={`chip ${state === "upcoming" ? "is-up" : "is-now"}`}>
            <i className="chip-dot" />
            {s.ongoing ? "Ongoing" : state === "upcoming" ? "Upcoming" : "Enrolling"}
          </span>
          {s.limited && <span className="chip is-warn">Limited spots</span>}
        </div>
        <div className="study-pay">
          <small>Compensation</small>
          {s.compensation}
        </div>
      </div>
      <div className="study-body">
        <div className="study-when">
          <CalendarCheck size={15} aria-hidden="true" /> {studyWhen(s)}
        </div>
        <div className="study-sub">Eligibility</div>
        <ul className="study-crit">
          {s.criteria.slice(0, 5).map((c, j) => (
            <li key={j}>
              <span className="crit-ico">{Icon.check}</span>
              {c}
            </li>
          ))}
        </ul>
        {s.notes && (
          <p className="study-note">
            <Gift size={18} aria-hidden="true" />
            <span>{s.notes}</span>
          </p>
        )}
        <dl className="study-meta">
          <div>
            <dt>
              <Hash size={13} aria-hidden="true" /> Study number
            </dt>
            <dd>{s.title}</dd>
          </div>
          {s.drug_type && (
            <div>
              <dt>
                <Pill size={13} aria-hidden="true" /> Drug type
              </dt>
              <dd>{s.drug_type}</dd>
            </div>
          )}
        </dl>
        <span className="study-go">
          View Study <Arrow />
        </span>
      </div>
    </Link>
  )
}

export const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const Icon = {
  phone: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="m3 7 9 6 9-6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  ),
  pin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  x: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
}
