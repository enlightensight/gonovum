import { MotionConfig } from "framer-motion"
import { ScrollProgress } from "./motion.jsx"
import { useEffect, useState } from "react"
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { api } from "../lib/api.js"
import { captureReferral } from "../lib/referral.js"
import "./site.css"
import "./pages-v2.css"
import "./theme-v3.css"
import "./motion.css"
import "./hero.css"
import "./study.css"
import "./home-hero.css"
import "./type.css"
import { SiteCtx, useSite } from "./context.js"
import { T, useEdit } from "./edit.jsx"
import { LoopBand, Home, StudiesPage, ProcessPage, FaqPage, ContactPage, CollaboratePage, PackingList, Eligibility, ThankYou, StudyPage, NotFound } from "./pages.jsx"
import { Icon } from "./ui.jsx"
import { BuiltinExtras, CustomPage, PageMeta } from "./sections.jsx"

export { useSite }

/** Public website: loads content, captures the referral code, renders the pages. */
const PREVIEW = "gn_preview"
function previewWanted() {
  const q = new URLSearchParams(window.location.search)
  try {
    if (q.has("preview")) sessionStorage.setItem(PREVIEW, "1")
    return q.has("preview") || sessionStorage.getItem(PREVIEW) === "1"
  } catch {
    return q.has("preview")
  }
}
function exitPreview() {
  try {
    sessionStorage.removeItem(PREVIEW)
  } catch {
    /* ignore */
  }
  window.location.href = window.location.pathname
}

export default function Site() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api(`/api/public/bootstrap${previewWanted() ? "?preview=1" : ""}`)
      .then((d) => {
        captureReferral(d.referral)
        setData(d)
      })
      .catch(() => {
        captureReferral()
        setFailed(true)
      })
  }, [])

  if (failed) return <div className="boot boot-fail">The site is temporarily unavailable. Please call us at 1.866.668.8659.</div>
  if (!data) return <div className="boot" aria-busy="true"><img src="/novum-mark.svg" alt="" /></div>
  return (
    <SiteCtx.Provider value={data}>
      {data.preview && (
        <div className="preview-bar">
          <b>Preview</b> You are seeing unpublished drafts. Visitors still see the live version.
          <button type="button" onClick={exitPreview}>
            Exit preview
          </button>
        </div>
      )}
      <SiteBody />
    </SiteCtx.Provider>
  )
}

/** Header, routed pages and footer. Used by the public site and by the admin's visual editor. */
export function SiteBody() {
  const { pathname, hash } = useLocation()
  const ed = useEdit()

  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 60)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <MotionConfig reducedMotion="user">
    <div className={`gn ${ed ? "is-editing" : ""}`}>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <ScrollProgress />
      <main id="main">
        <Routes>
          <Route index element={<Home />} />
          <Route path="studies" element={<StudiesPage />} />
          <Route path="understanding-the-process" element={<ProcessPage />} />
          <Route path="collaborate-with-novum" element={<CollaboratePage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="learn-more/packing-list" element={<PackingList />} />
          <Route path="packing-list" element={<PackingList />} />
          <Route path="eligibility-form" element={<Eligibility />} />
          <Route path="e-survey1" element={<Eligibility />} />
          <Route path="thank-you" element={<ThankYou />} />
          <Route path="study/:slug" element={<StudyPage />} />
          {/* Old addresses from the previous site structure */}
          <Route path="learn-more" element={<Navigate to="/understanding-the-process" replace />} />
          <Route path="location/:slug" element={<Navigate to="/studies" replace />} />
          <Route path="*" element={<CustomPage fallback={<NotFound />} />} />
        </Routes>
        <BuiltinExtras />
        <PageMeta />
      </main>
      <Footer />
    </div>
    </MotionConfig>
  )
}

const telHref = (p) => `tel:${String(p || "").replace(/[^0-9+]/g, "")}`

function Nav() {
  const { content, locations } = useSite()
  const clinic = locations?.[0]
  const ed = useEdit()
  const site = content.site || {}
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    const esc = (e) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [open])

  const links = [
    { to: "/", label: "Home" },
    { to: "/studies", label: "Studies" },
    { to: "/understanding-the-process", label: "Understanding the Process" },
    { to: "/collaborate-with-novum", label: "Collaborate with Novum" },
    { to: "/faq", label: "FAQ" },
    { to: "/contact", label: "Contact" },
    ...customLinks(useSite(), "menu"),
  ]
  return (
    <>
      {(site.announcement || ed) && (
        <Link to={site.announcementLink || "/"} className={`announce ${!site.announcement ? "is-empty" : ""}`}>
          <span className="announce-dot" />
          <T k="site" p="announcement" placeholder="Announcement bar (leave empty to hide it)" />
          <span aria-hidden="true">→</span>
        </Link>
      )}
      {clinic?.phone_recruit && (
        <div className="topbar">
          <a href={telHref(clinic.phone_recruit)} className="topbar-call">
            {Icon.phone}
            <span>
              Volunteer Recruiting: <b>{clinic.phone_recruit}</b>
            </span>
          </a>
          {clinic.phone_tollfree && (
            <a href={telHref(clinic.phone_tollfree)} className="topbar-alt">
              Toll Free: <b>{clinic.phone_tollfree}</b>
            </a>
          )}
        </div>
      )}
      <header className={`nav ${scrolled ? "is-scrolled" : ""}`}>
        <Link to="/" className="nav-logo" aria-label="GoNovum home">
          <img src="/novum-logo-bold.svg" alt="Novum Pharmaceutical Research Services" />
        </Link>
        <nav className="nav-links" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link" end>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-right">
          <Link to="/#signup" className="btn btn-primary btn-sm">
            Sign up
          </Link>
          <button className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <i />
            <i />
          </button>
        </div>
      </header>
      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="sheet-top">
            <img src="/novum-logo-bold.svg" alt="Novum" />
            <button className="sheet-close" aria-label="Close menu" onClick={() => setOpen(false)}>
              {Icon.x}
            </button>
          </div>
          <nav className="sheet-links">
            {links.map((l, i) => (
              <Link key={l.to} to={l.to} style={{ animationDelay: `${i * 50}ms` }} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
          </nav>
          <Link to="/#signup" className="btn btn-primary btn-block" onClick={() => setOpen(false)}>
            Sign up for a study
          </Link>
          {clinic?.phone_recruit && (
            <a href={telHref(clinic.phone_recruit)} className="btn btn-ghost btn-block sheet-call">
              {Icon.phone} Volunteer Recruiting: {clinic.phone_recruit}
            </a>
          )}
        </div>
      )}
    </>
  )
}

/** Custom pages the editor ticked "Show in menu" / "Show in footer" for. */
function customLinks({ pages = [], content }, flag) {
  return pages
    .filter((p) => p.kind === "custom" && content[`page:${p.key}`]?.[flag])
    .map((p) => ({ to: `/${p.slug}`, label: content[`page:${p.key}`].title }))
}

function Footer() {
  const { content, locations } = useSite()
  const extra = customLinks(useSite(), "footer")
  const { pathname } = useLocation()
  const site = content.site || {}
  const clinic = locations[0]
  const year = new Date().getFullYear()
  // Home shows this band inside the page (before the FAQ); the Studies page has its own wording.
  return (
    <footer className="foot">
      {pathname !== "/" && <LoopBand onStudies={pathname.endsWith("/studies")} />}
      <div className="foot-main">
        <FootArt />
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-brand">
              <img src="/novum-logo-bold.svg" alt="Novum Pharmaceutical Research Services" width="240" height="60" />
              <T k="site" p="footerText" as="p" multiline />
            </div>
          </div>
          <div className="foot-grid">
            {clinic && (
              <div>
                <h4>Contact</h4>
                <p className="foot-addr">
                  <b>{site.orgName || "Novum Pharmaceutical Research Services"}</b>
                  <br />
                  {clinic.address}
                </p>
                {clinic.phone_recruit && (
                  <a href={`tel:${clinic.phone_recruit.replace(/[^0-9+]/g, "")}`}>
                    {Icon.phone} Volunteer Recruiting: {clinic.phone_recruit}
                  </a>
                )}
                {clinic.phone_tollfree && (
                  <a href={`tel:${clinic.phone_tollfree.replace(/[^0-9+]/g, "")}`}>
                    {Icon.phone} Toll Free: {clinic.phone_tollfree}
                  </a>
                )}
                {clinic.email && (
                  <a href={`mailto:${clinic.email}`}>
                    {Icon.mail} Email: {clinic.email}
                  </a>
                )}
              </div>
            )}
            <div>
              <h4>Explore</h4>
              <Link to="/">Home</Link>
              <Link to="/studies">Studies</Link>
              <Link to="/understanding-the-process">Understanding the Process</Link>
              <Link to="/collaborate-with-novum">Collaborate with Novum</Link>
              <Link to="/faq">FAQ</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/learn-more/packing-list">Packing list</Link>
              {extra.map((l) => (
                <Link key={l.to} to={l.to}>
                  {l.label}
                </Link>
              ))}
            </div>
            <div>
              <h4>Novum</h4>
              {site.privacyUrl && (
                <a href={site.privacyUrl} target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>
              )}
              {site.mainSiteUrl && (
                <a href={site.mainSiteUrl} target="_blank" rel="noreferrer">
                  Visit Novum Website
                </a>
              )}
              {site.linkedin && (
                <a href={site.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              )}
              {site.instagram && (
                <a href={site.instagram} target="_blank" rel="noreferrer">
                  Instagram
                </a>
              )}
              {site.facebook && (
                <a href={site.facebook} target="_blank" rel="noreferrer">
                  Facebook
                </a>
              )}
            </div>
          </div>
          <div className="foot-base">
            <span>© {year} Novum Pharmaceutical Research Services</span>
            <T k="site" p="tagline" />
          </div>
        </div>
      </div>
    </footer>
  )
}

/** Decorative circles in the logo's colours, top-right of the footer card. */
function FootArt() {
  return (
    <svg className="foot-art" viewBox="0 0 420 320" aria-hidden="true" focusable="false">
      <circle className="fa fa-1" cx="300" cy="70" r="150" fill="#396887" />
      <circle className="fa fa-2" cx="150" cy="78" r="78" fill="#5397b5" opacity="0.85" />
      <circle className="fa fa-3" cx="214" cy="150" r="62" fill="#a9d5d3" opacity="0.45" />
      <circle className="fa fa-4" cx="248" cy="226" r="46" fill="#fbd03b" />
      <circle className="fa fa-5" cx="352" cy="232" r="70" fill="#313f55" />
    </svg>
  )
}
