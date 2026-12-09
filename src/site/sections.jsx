// Renders a page's CMS sections (custom pages, and extra sections added to built-in pages).
// In the admin's visual editor each section gets a toolbar and "+ Add section" opens a layout gallery.

import { useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import { useSite } from "./context.js"
import { AddItem, ImageSlot, ItemTools, RichT, T, UrlSlot, itemClass, useEdit, useValue } from "./edit.jsx"
import { SignupForm } from "./forms.jsx"
import { StudyGrid, useStudies } from "./studies.jsx"
import { Accordion, Arrow, CountUp, Icon, Kicker, Title, Vista, useReveal } from "./ui.jsx"
import { SECTION_GROUPS, SECTION_TYPES, makeSection, sectionId } from "../shared/sections.js"
import "./sections.css"

const BUILTIN_PATHS = { "": "home", studies: "studies", "understanding-the-process": "process", "collaborate-with-novum": "collaborate", faq: "faq", contact: "contact", "learn-more/packing-list": "packing-list", "packing-list": "packing-list", "eligibility-form": "eligibility", "e-survey1": "eligibility", "thank-you": "thank-you" }

/** The CMS page record for the current address, if any. */
export function useCurrentPage() {
  const { pages = [] } = useSite()
  const { pathname } = useLocation()
  const path = pathname.replace(/^\/admin\/editor/, "").replace(/^\/+|\/+$/g, "")
  const builtin = BUILTIN_PATHS[path]
  if (builtin) return pages.find((p) => p.key === builtin) || null
  return pages.find((p) => p.kind === "custom" && p.slug === path) || null
}

/** Sets the browser title and meta description from the page's SEO fields. */
export function PageMeta() {
  const page = useCurrentPage()
  const { content } = useSite()
  const ed = useEdit()
  const data = page ? content[`page:${page.key}`] : null
  useEffect(() => {
    if (ed || !data) return
    document.title = data.seoTitle || `${data.title} · GoNovum`
    let m = document.querySelector('meta[name="description"]')
    if (!m) {
      m = document.createElement("meta")
      m.name = "description"
      document.head.appendChild(m)
    }
    if (data.metaDesc) m.content = data.metaDesc
  }, [data, ed])
  return null
}

/** Extra sections below a built-in page's own design. */
export function BuiltinExtras() {
  const page = useCurrentPage()
  if (!page || page.kind !== "builtin") return null
  return <Sections pageKey={page.key} />
}

export function CustomPage({ fallback }) {
  const page = useCurrentPage()
  const ref = useReveal()
  if (!page || page.kind !== "custom") return fallback
  return (
    <div ref={ref} className="cpage">
      <Sections pageKey={page.key} />
    </div>
  )
}

/* ----------------------------------------------------------------- list */

export function Sections({ pageKey }) {
  const { content } = useSite()
  const ed = useEdit()
  const ref = useReveal()
  const [gallery, setGallery] = useState(null) // index to insert at
  const k = `page:${pageKey}`
  const sections = content[k]?.sections || []
  if (!ed && !sections.length) return null

  return (
    <div ref={ref} className="cs-list">
      {ed && <AddSectionBar onClick={() => setGallery(0)} first={!sections.length} />}
      {sections.map((s, i) => (
        <div key={s.id || i} className={ed ? "ve-section" : undefined}>
          {ed && <SectionTools k={k} i={i} n={sections.length} s={s} />}
          <Section k={k} i={i} s={s} />
          {ed && <AddSectionBar onClick={() => setGallery(i + 1)} />}
        </div>
      ))}
      {gallery !== null && (
        <LayoutGallery
          onClose={() => setGallery(null)}
          onPick={(type) => {
            ed.insert(k, "sections", makeSection(type), gallery)
            setGallery(null)
          }}
        />
      )}
    </div>
  )
}

function AddSectionBar({ onClick, first }) {
  return (
    <div className={`ve-addsec ${first ? "is-first" : ""}`}>
      <button type="button" onClick={onClick}>
        + Add section
      </button>
    </div>
  )
}

const typeName = (t) => SECTION_TYPES.find((x) => x.type === t)?.name || t

function SectionTools({ k, i, n, s }) {
  const ed = useEdit()
  const themes = [
    ["light", "Light"],
    ["white", "White"],
    ["dark", "Dark"],
  ]
  return (
    <div className="ve-sectools">
      <span className="ve-sectype">{typeName(s.type)}</span>
      <span className="ve-themes" role="group" aria-label="Background">
        {themes.map(([t, l]) => (
          <button key={t} type="button" className={s.theme === t ? "is-on" : ""} onClick={() => ed.set(k, ["sections", i, "theme"], t)} title={`${l} background`}>
            <i className={`sw-${t}`} />
          </button>
        ))}
      </span>
      <button type="button" disabled={i === 0} onClick={() => ed.move(k, "sections", i, -1)} title="Move section up">
        ↑
      </button>
      <button type="button" disabled={i === n - 1} onClick={() => ed.move(k, "sections", i, 1)} title="Move section down">
        ↓
      </button>
      <button type="button" onClick={() => ed.insert(k, "sections", { ...structuredClone(s), id: sectionId() }, i + 1)} title="Duplicate section">
        ⧉
      </button>
      <button type="button" className="is-del" onClick={() => window.confirm(`Delete this “${typeName(s.type)}” section?`) && ed.remove(k, "sections", i)} title="Delete section">
        ✕
      </button>
    </div>
  )
}

/** Small "link" chip next to a button in the editor. */
function LinkEdit({ k, p }) {
  const ed = useEdit()
  const value = useValue(k, p)
  if (!ed) return null
  return (
    <button
      type="button"
      className="ve-link"
      onClick={() => {
        const next = window.prompt("Button link (e.g. /#signup, /learn-more or https://…)", value)
        if (next !== null) ed.set(k, p, next.trim())
      }}
      title="Change where this button goes"
    >
      🔗 {value || "add link"}
    </button>
  )
}

function Btn({ k, base, className = "btn btn-primary" }) {
  const label = useValue(k, [...base, "buttonLabel"])
  const link = useValue(k, [...base, "buttonLink"])
  const ed = useEdit()
  if (!label && !ed) return null
  const href = link || "#"
  return (
    <span className="cs-btn">
      <a className={className} href={href}>
        <T k={k} p={[...base, "buttonLabel"]} placeholder="Button text" /> <Arrow />
      </a>
      <LinkEdit k={k} p={[...base, "buttonLink"]} />
    </span>
  )
}

/* -------------------------------------------------------------- sections */

function Section({ k, i, s }) {
  const ed = useEdit()
  const base = ["sections", i]
  const f = (name) => [...base, name]
  const theme = `cs cs-${s.theme || "light"} cs-t-${s.type}`
  const light = s.theme === "dark"

  switch (s.type) {
    case "hero":
      return (
        <section className={theme}>
          <div className="wrap cs-hero">
            <div>
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title as={i === 0 ? "h1" : "h2"} k={k} p={f("title")} className={`is-lg ${light ? "is-light" : ""}`} />
              <T k={k} p={f("text")} as="p" className="lead rv" multiline />
              <div className="rv">
                <Btn k={k} base={base} />
              </div>
            </div>
            {(s.image || ed) && (
              <div className="cs-img rv">
                {s.image && <img src={s.image} alt="" />}
                <ImageSlot k={k} p={f("image")} />
              </div>
            )}
          </div>
        </section>
      )
    case "richText":
      return (
        <section className={theme}>
          <div className="wrap cs-narrow">
            <Kicker k={k} p={f("kicker")} light={light} />
            <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
            <div className="rv">
              <RichT k={k} p={f("body")} className="rich cs-rich" />
            </div>
          </div>
        </section>
      )
    case "split":
      return (
        <section className={theme}>
          <div className={`wrap cs-split ${s.imageSide === "right" ? "is-right" : ""}`}>
            <div className="cs-img rv">
              {s.image && <img src={s.image} alt="" />}
              <ImageSlot k={k} p={f("image")} />
              {ed && (
                <button type="button" className="ve-flip" onClick={() => ed.set(k, f("imageSide"), s.imageSide === "right" ? "left" : "right")}>
                  ⇄ Photo on the {s.imageSide === "right" ? "left" : "right"}
                </button>
              )}
            </div>
            <div>
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
              <div className="rv">
                <RichT k={k} p={f("body")} className="rich cs-rich" />
              </div>
              <div className="rv">
                <Btn k={k} base={base} className="btn btn-ghost" />
              </div>
            </div>
          </div>
        </section>
      )
    case "cards":
      return (
        <section className={theme}>
          <div className="wrap">
            <div className="cs-head">
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
              {(s.intro || ed) && <T k={k} p={f("intro")} as="p" className="lead rv" multiline placeholder="Optional intro" />}
            </div>
            <div className="cs-cards">
              {(s.items || []).map((it, j) => (
                <div className={`cs-card rv ${itemClass(ed)}`} style={{ "--d": `${(j % 3) * 80}ms` }} key={j}>
                  <span className="cs-card-dot" />
                  <T k={k} p={[...base, "items", j, "title"]} as="h3" placeholder="Card title" />
                  <T k={k} p={[...base, "items", j, "text"]} as="p" multiline placeholder="Card text" />
                  <ItemTools k={k} p={[...base, "items"]} i={j} n={s.items.length} noun="card" />
                </div>
              ))}
            </div>
            <AddItem k={k} p={[...base, "items"]} item={{ title: "New card", text: "Card text." }} label="Add card" />
          </div>
        </section>
      )
    case "steps":
      return (
        <section className={theme}>
          <div className="wrap cs-split is-text">
            <div>
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
            </div>
            <div>
              <ol className="steps">
                {(s.items || []).map((it, j) => (
                  <li className={`step rv ${itemClass(ed)}`} key={j}>
                    <span className="step-n">{String(j + 1).padStart(2, "0")}</span>
                    <div>
                      <T k={k} p={[...base, "items", j, "title"]} as="h3" />
                      <T k={k} p={[...base, "items", j, "text"]} as="p" multiline />
                    </div>
                    <ItemTools k={k} p={[...base, "items"]} i={j} n={s.items.length} noun="step" />
                  </li>
                ))}
              </ol>
              <AddItem k={k} p={[...base, "items"]} item={{ title: "New step", text: "Describe this step." }} label="Add step" />
            </div>
          </div>
        </section>
      )
    case "stats":
      return (
        <section className={theme}>
          <div className="wrap stats">
            <div className="stats-head">
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
            </div>
            <div>
              <div className="stats-grid">
                {(s.items || []).map((it, j) => (
                  <div className={`stat rv ${itemClass(ed)}`} key={j}>
                    <div className="stat-num">
                      {ed ? (
                        <>
                          <T k={k} p={[...base, "items", j, "prefix"]} placeholder="$" />
                          <T k={k} p={[...base, "items", j, "value"]} placeholder="0" />
                          <T k={k} p={[...base, "items", j, "suffix"]} placeholder="+" />
                        </>
                      ) : (
                        <CountUp value={it.value} prefix={it.prefix} suffix={it.suffix} />
                      )}
                    </div>
                    <T k={k} p={[...base, "items", j, "label"]} as="div" className="stat-label" />
                    <ItemTools k={k} p={[...base, "items"]} i={j} n={s.items.length} noun="number" />
                  </div>
                ))}
              </div>
              <AddItem k={k} p={[...base, "items"]} item={{ value: "100", prefix: "", suffix: "+", label: "New number" }} label="Add number" />
            </div>
          </div>
        </section>
      )
    case "faq":
      return (
        <section className={theme}>
          <div className="wrap faq cs-faq">
            <div className="faq-head">
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
            </div>
            <div className="rv">
              <Accordion
                items={(s.items || []).map((x, j) => ({
                  q: <T k={k} p={[...base, "items", j, "q"]} placeholder="Question" />,
                  a: <RichT k={k} p={[...base, "items", j, "a"]} className="rich" />,
                  tools: <ItemTools k={k} p={[...base, "items"]} i={j} n={s.items.length} noun="question" />,
                }))}
              />
              <AddItem k={k} p={[...base, "items"]} item={{ q: "New question?", a: "Answer." }} label="Add question" />
            </div>
          </div>
        </section>
      )
    case "studies":
      return <StudiesSection k={k} base={base} theme={theme} light={light} />
    case "quote":
      return (
        <section className={`${theme} cs-quote-wrap`}>
          <div className="wrap">
            <div className="quotes-in">
              <Kicker light k={k} p={f("kicker")} />
              <blockquote className="quote">
                <p>
                  “<T k={k} p={f("quote")} multiline placeholder="Quote" />”
                </p>
                <T k={k} p={f("name")} as="footer" placeholder="Name" />
              </blockquote>
            </div>
          </div>
        </section>
      )
    case "image":
      return (
        <section className={theme}>
          <Vista src={s.image} className="cs-vista">
            <ImageSlot k={k} p={f("image")} />
          </Vista>
          {(s.caption || ed) && (
            <div className="wrap">
              <T k={k} p={f("caption")} as="p" className="cs-caption" placeholder="Optional caption" />
            </div>
          )}
        </section>
      )
    case "video":
      return (
        <section className={theme}>
          <div className="wrap video">
            <div className="video-copy">
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
              <T k={k} p={f("text")} as="p" className="rv" multiline />
            </div>
            <div className="video-frame rv">
              {s.videoUrl && <iframe src={s.videoUrl} title={s.title || "Video"} allow="fullscreen; picture-in-picture" loading="lazy" />}
              <UrlSlot k={k} p={f("videoUrl")} label="Change video (Vimeo / YouTube embed link)" />
            </div>
          </div>
        </section>
      )
    case "cta":
      return (
        <section className={theme}>
          <div className="wrap">
            <div className="cs-cta">
              <div>
                <Title k={k} p={f("title")} className="is-light" />
                <T k={k} p={f("text")} as="p" className="rv" multiline />
              </div>
              <div className="rv">
                <Btn k={k} base={base} className="btn btn-sun" />
              </div>
            </div>
          </div>
        </section>
      )
    case "signup":
      return (
        <section className={theme} id={i === 0 ? undefined : "signup-section"}>
          <div className="wrap cs-signup">
            <div>
              <Kicker k={k} p={f("kicker")} light={light} />
              <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
              <T k={k} p={f("text")} as="p" className="lead rv" multiline />
              <ul className="hero-ticks rv">
                <li>{Icon.check} Free health screening</li>
                <li>{Icon.check} Meals provided</li>
                <li>{Icon.check} Paid for your time</li>
              </ul>
            </div>
            <div className="rv">
              <SignupForm />
            </div>
          </div>
        </section>
      )
    default:
      return null
  }
}

function StudiesSection({ k, base, theme, light }) {
  const studies = useStudies()
  const ed = useEdit()
  const f = (name) => [...base, name]
  return (
    <section className={theme}>
      <div className="wrap">
        <div className="sec-head">
          <div>
            <Kicker k={k} p={f("kicker")} light={light} />
            <Title k={k} p={f("title")} className={light ? "is-light" : ""} />
          </div>
          {(useValue(k, f("text")) || ed) && <T k={k} p={f("text")} as="p" className="rv" multiline placeholder="Optional text" />}
        </div>
        <StudyGrid studies={studies} />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- gallery */

function LayoutGallery({ onPick, onClose }) {
  const [group, setGroup] = useState("all")
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [onClose])
  const list = SECTION_TYPES.filter((t) => group === "all" || t.group === group)
  return (
    <div className="ve-gallery-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ve-gallery" role="dialog" aria-modal="true" aria-label="Add a section">
        <header>
          <div>
            <h2>Add a section</h2>
            <p>Pick a layout. You can edit every word and photo after adding it.</p>
          </div>
          <button type="button" className="ve-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="ve-gtabs">
          {SECTION_GROUPS.map((g) => (
            <button key={g.id} type="button" className={group === g.id ? "is-on" : ""} onClick={() => setGroup(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
        <div className="ve-glist">
          {list.map((t) => (
            <button key={t.type} type="button" className="ve-gitem" onClick={() => onPick(t.type)}>
              <Schematic type={t.type} />
              <b>{t.name}</b>
              <span>{t.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Tiny wireframe of each layout for the gallery. */
function Schematic({ type }) {
  const L = ({ w = 100, h = 6, c = "" }) => <i className={`sl ${c}`} style={{ width: `${w}%`, height: h }} />
  const box = (cls, kids) => <div className={`sch sch-${cls}`}>{kids}</div>
  switch (type) {
    case "hero":
      return box("row", [<div key="a"><L w={40} h={4} c="k" /><L w={90} h={10} /><L w={70} h={10} /><L w={80} h={4} c="m" /><L w={35} h={9} c="b" /></div>, <div key="b" className="ph" />])
    case "split":
      return box("row", [<div key="b" className="ph" />, <div key="a"><L w={40} h={4} c="k" /><L w={85} h={9} /><L w={90} h={4} c="m" /><L w={80} h={4} c="m" /></div>])
    case "richText":
      return box("col narrow", [<L key="1" w={30} h={4} c="k" />, <L key="2" w={70} h={10} />, <L key="3" h={4} c="m" />, <L key="4" h={4} c="m" />, <L key="5" w={80} h={4} c="m" />])
    case "cards":
      return box("col", [<L key="1" w={50} h={9} />, <div key="2" className="grid3">{[0, 1, 2].map((x) => <div key={x} className="card" />)}</div>])
    case "steps":
      return box("row", [<div key="a"><L w={80} h={10} /></div>, <div key="b">{[0, 1, 2, 3].map((x) => <L key={x} h={5} c="m line" />)}</div>])
    case "stats":
      return box("col", [<L key="1" w={45} h={9} />, <div key="2" className="grid3">{[0, 1, 2].map((x) => <div key={x}><L w={70} h={14} /><L w={90} h={4} c="m" /></div>)}</div>])
    case "faq":
      return box("row", [<div key="a"><L w={80} h={10} /></div>, <div key="b">{[0, 1, 2, 3].map((x) => <L key={x} h={6} c="m line" />)}</div>])
    case "studies":
      return box("col", [<L key="1" w={50} h={9} />, <div key="2" className="grid3">{[0, 1, 2].map((x) => <div key={x} className="card"><L w={50} h={10} /></div>)}</div>])
    case "quote":
      return box("col dark", [<L key="1" w={25} h={4} c="k" />, <L key="2" w={90} h={9} c="w" />, <L key="3" w={60} h={9} c="w" />])
    case "image":
      return box("col", [<div key="1" className="ph wide" />])
    case "video":
      return box("row", [<div key="a"><L w={80} h={9} /><L w={90} h={4} c="m" /></div>, <div key="b" className="ph play" />])
    case "cta":
      return box("col dark center", [<L key="1" w={60} h={10} c="w" />, <L key="2" w={30} h={9} c="b y" />])
    case "signup":
      return box("row", [<div key="a"><L w={80} h={10} /><L w={70} h={4} c="m" /></div>, <div key="b" className="form">{[0, 1, 2].map((x) => <L key={x} h={6} c="m" />)}<L h={7} c="b" /></div>])
    default:
      return box("col", [])
  }
}
