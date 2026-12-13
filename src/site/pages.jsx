import { useEffect, useRef, useState } from "react"
import { AnimatePresence } from "framer-motion"
import { ArrowLeft, CalendarDays, CircleCheck, Gift, Repeat, ChevronLeft, ChevronRight, HeartHandshake, Phone, Pill, ShieldCheck, MapPin, MessagesSquare, Quote, Stethoscope, HandCoins } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { api } from "../lib/api.js"
import { useSite } from "./context.js"
import { AddItem, EditNote, ImageSlot, ItemTools, RichT, T, UrlSlot, itemClass, useEdit } from "./edit.jsx"
import { CollaborateForm, EligibilityForm, NewsletterForm, SignupForm } from "./forms.jsx"
import { StudyGrid, useStudies } from "./studies.jsx"
import { Accordion, Arrow, CountUp, Icon, Kicker, Title, studyCover, studyState, studyWhen, useReveal } from "./ui.jsx"
import { EASE, Float, Parallax, motion } from "./motion.jsx"
import { iconFor, stepIcon } from "./icons.jsx"
import { HomeHero } from "./home-hero.jsx"

function useTitle(t) {
  const ed = useEdit()
  useEffect(() => {
    if (ed) return
    document.title = t ? `${t} · GoNovum` : "GoNovum · Paid clinical research studies in Las Vegas"
  }, [t, ed])
}

const StudiesNote = () => (
  <EditNote>
    Study cards come from the <a href="/admin/studies">Studies list</a>. Edit compensation, dates, eligibility and additional information there.
  </EditNote>
)
const tel = (p) => `tel:${String(p || "").replace(/[^0-9+]/g, "")}`
const useClinic = () => useSite().locations?.[0] || null

/* ===================================================================== Home */

export function Home() {
  useTitle("")
  const { content } = useSite()
  const ed = useEdit()
  const ref = useReveal()
  const studies = useStudies()
  const hero = content["home.hero"] || {}
  const tm = content["home.testimonials"] || {}
  const [activeStep, setActiveStep] = useState(0)

  return (
    <div ref={ref}>
      <HomeHero hero={hero} studies={studies} />

      <Register hero={hero} />

      <WhySection />

      <section className="studies-sec" id="studies">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <Kicker k="home.studies" p="kicker" />
              <Title k="home.studies" p="title" />
            </div>
            <div className="sec-head-side">
              <T k="home.studies" p="text" as="p" className="rv" multiline />
              <Link to="/studies" className="btn btn-primary rv">
                <T k="home.studies" p="ctaLabel" /> <Arrow />
              </Link>
            </div>
          </div>
          {/* The documents give this home section only heading, text and button; the study cards live on /studies. */}
        </div>
      </section>

      <AboutSection />
      <StatsSection />

      <section className="expect wrap" id="how">
        <div className="expect-media rv">
          <StepMedia active={activeStep} fallback={content["home.expect"]?.image} />
          <ImageSlot k="home.expect" p="image" label="Default photo" />
        </div>
        <div className="expect-copy">
          <Kicker k="home.expect" p="kicker" />
          <Title k="home.expect" p="title" />
          <T k="home.expect" p="text" as="p" className="lead rv" multiline />
          <Steps onActive={setActiveStep} />
          <Link to="/understanding-the-process" className="btn btn-ghost rv">
            <T k="home.expect" p="ctaLabel" /> <Arrow />
          </Link>
        </div>
      </section>

      <Partners />
      {(tm.items?.length > 0 || ed) && <Testimonials data={tm} />}
      {/* Order follows the client's content draft: testimonials, Stay in the Loop, FAQ, More questions. */}
      <LoopBand showKicker={false} studiesLink />
      <FaqPreview />
      <ContactBlock showKicker={false} />
    </div>
  )
}

/* Built-in wording for the registration band, used whenever a field is empty (fresh install, older
   content, or a page that loaded before the content update), so the section never renders blank. */
// Label, intro, badge and steps are optional (empty by default): the documents give this section only
// its heading and the form, and the steps already have their own section further down.
const REG_DEFAULTS = {
  regTitle: "Want to Participate\nin a Study?",
  regImage: "/images/stock/step-register.jpg",
  regCallText: "Volunteer Recruiting:",
}

/** Volunteer registration band under the hero: heading, photo and the three next steps on the left, form on the right. */
function Register({ hero }) {
  const ed = useEdit()
  const clinic = useClinic()
  const pick = (f) => (hero[f] ? hero[f] : REG_DEFAULTS[f] || "")
  const steps = hero.regSteps || []
  const phone = clinic?.phone_recruit
  return (
    <section className="reg" id="register">
      <div className="reg-bg" aria-hidden="true">
        <i />
        <i />
      </div>
      <div className="wrap reg-grid">
        <div className="reg-head">
          <Kicker k="home.hero" p="regKicker" />
          {ed ? <Title k="home.hero" p="regTitle" /> : <Title text={pick("regTitle")} />}
          {(hero.regText || ed) && <T k="home.hero" p="regText" as="p" className="lead rv" multiline placeholder="Short intro (optional)" />}
        </div>

        <div className="reg-media rv">
          <Parallax className="reg-photo" src={pick("regImage")} strength={26}>
            <ImageSlot k="home.hero" p="regImage" label="Registration photo" />
          </Parallax>
          {(hero.regBadge || ed) && (
            <Float className="reg-badge" delay={0.4}>
              <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
              <T k="home.hero" p="regBadge" placeholder="Badge (optional)" />
            </Float>
          )}
          {phone && (
            <a className="reg-call" href={tel(phone)}>
              <span className="reg-call-ico" aria-hidden="true">
                <Phone size={17} strokeWidth={2} />
              </span>
              <span className="reg-call-text">
                <T k="home.hero" p="regCallText" fallback={REG_DEFAULTS.regCallText} placeholder="Call line" />
                <b>{phone}</b>
              </span>
            </a>
          )}
        </div>

        {(steps.length > 0 || ed) && (
        <ol className="reg-steps">
          {steps.map((st, i) => {
            const I = stepIcon(st.title, i)
            return (
              <li key={i} className={`rv ${itemClass(ed)}`} style={{ "--d": `${120 + i * 110}ms` }}>
                <span className="reg-step-ico" aria-hidden="true">
                  <I size={19} strokeWidth={2} />
                  <em>{i + 1}</em>
                </span>
                <T k="home.hero" p={["regSteps", i, "title"]} as="b" fallback={st.title} />
                <T k="home.hero" p={["regSteps", i, "text"]} as="span" className="reg-step-text" fallback={st.text} multiline />
                <ItemTools k="home.hero" p="regSteps" i={i} n={steps.length} noun="step" />
              </li>
            )
          })}
          {ed && (
            <li>
              <AddItem k="home.hero" p="regSteps" item={{ title: "New step", text: "" }} label="Add step" />
            </li>
          )}
        </ol>
        )}

        <div className="reg-form rv" style={{ "--d": "140ms" }}>
          <SignupForm />
        </div>
      </div>
    </section>
  )
}

function WhySection() {
  const { content } = useSite()
  const ed = useEdit()
  const items = content["home.why"]?.items || []
  if (!items.length && !ed) return null
  return (
    <section className="why wrap">
      <div className="why-head">
        <Kicker k="home.why" p="kicker" />
        <Title k="home.why" p="title" />
      </div>
      <div className="bento">
        {items.map((it, i) => {
          const I = iconFor(it.title)
          return (
            <div
              className={`bento-tile rv ${i === 0 ? "is-lead" : ""} ${it.image ? "has-photo" : ""} ${itemClass(ed)}`}
              style={{ "--d": `${(i % 4) * 90}ms` }}
              key={i}
            >
              {it.image && <Parallax className="bento-photo" src={it.image} strength={28} />}
              {!it.image && <I className="bento-mark" aria-hidden="true" strokeWidth={1.1} />}
              <span className={`why-ico c${i % 4}`} aria-hidden="true">
                <I size={i === 0 ? 24 : 20} strokeWidth={1.9} />
              </span>
              <div className="bento-copy">
                <T k="home.why" p={["items", i, "title"]} as="h3" placeholder="Reason" />
                {(it.text || ed) && <T k="home.why" p={["items", i, "text"]} as="p" multiline placeholder="Optional detail" />}
              </div>
              <ImageSlot k="home.why" p={["items", i, "image"]} label={it.image ? "Replace photo" : "Add photo"} />
              <ItemTools k="home.why" p="items" i={i} n={items.length} noun="reason" />
            </div>
          )
        })}
      </div>
      <AddItem k="home.why" p="items" item={{ title: "New reason", text: "" }} label="Add reason" />
    </section>
  )
}

function AboutSection() {
  const { content } = useSite()
  const ed = useEdit()
  const a = content["home.about"] || {}
  return (
    <section className="about-sec">
      <div className="wrap about">
        <div className="about-img rv">
          <div className="about-main">
            <Parallax src={a.image} strength={34}>
              <ImageSlot k="home.about" p="image" />
            </Parallax>
          </div>
          {(a.image2 || ed) && (
            <div className="about-small">
              {a.image2 && <img src={a.image2} alt="" loading="lazy" />}
              <ImageSlot k="home.about" p="image2" label="Small photo" />
            </div>
          )}
        </div>
        <div>
          <Kicker k="home.about" p="kicker" />
          <Title k="home.about" p="title" />
          {(a.subtitle || ed) && <T k="home.about" p="subtitle" as="p" className="about-sub rv" placeholder="Line under the heading" />}
          <div className="rv">
            <RichT k="home.about" p="body" className="rich lead-rich" />
          </div>
        </div>
      </div>
    </section>
  )
}

function StatsSection() {
  const { content } = useSite()
  const ed = useEdit()
  const stats = content["home.stats"] || {}
  return (
    <section className="stats wrap">
      <div className="stats-head">
        <Kicker k="home.stats" p="kicker" />
        <Title k="home.stats" p="title" />
        <T k="home.stats" p="text" as="p" className="lead rv" multiline />
      </div>
      <div>
        <div className="stats-grid">
          {(stats.items || []).map((s, i) => (
            <div className={`stat rv ${itemClass(ed)}`} style={{ "--d": `${i * 80}ms` }} key={i}>
              {(() => {
                const I = iconFor(`${s.label} ${s.prefix || ""} ${stats.footnote || ""}`)
                return (
                  <span className="stat-ico" aria-hidden="true">
                    <I size={20} strokeWidth={1.9} />
                  </span>
                )
              })()}
              <div className="stat-num">
                {ed ? (
                  <>
                    <T k="home.stats" p={["items", i, "prefix"]} placeholder="$" />
                    <T k="home.stats" p={["items", i, "value"]} placeholder="0" />
                    <T k="home.stats" p={["items", i, "suffix"]} placeholder="+" />
                  </>
                ) : (
                  <CountUp value={s.value} prefix={s.prefix} suffix={s.suffix} />
                )}
              </div>
              <T k="home.stats" p={["items", i, "label"]} as="div" className="stat-label" />
              {(s.note || ed) && <T k="home.stats" p={["items", i, "note"]} as="div" className="stat-note" placeholder="Optional small note" />}
              <ItemTools k="home.stats" p="items" i={i} n={stats.items.length} noun="number" />
            </div>
          ))}
        </div>
        {(stats.footnote || ed) && <T k="home.stats" p="footnote" as="p" className="stats-foot rv" placeholder="Note under the numbers" />}
        <AddItem k="home.stats" p="items" item={{ value: "100", prefix: "", suffix: "+", label: "New number" }} label="Add number" />
      </div>
    </section>
  )
}

function Steps({ big, onActive }) {
  const { content } = useSite()
  const ed = useEdit()
  const steps = content["home.expect"]?.steps || []
  const list = useRef(null)
  const [active, setActive] = useState(0)
  // Active step = the one crossing the middle of the screen (or the closest to it).
  useEffect(() => {
    const ol = list.current
    if (!ol) return
    let raf = null
    const update = () => {
      raf = null
      const mid = window.innerHeight / 2
      let best = 0
      let bestD = Infinity
      ;[...ol.children].forEach((li, k) => {
        const r = li.getBoundingClientRect()
        const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid))
        if (d < bestD) {
          bestD = d
          best = k
        }
      })
      setActive(best)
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
  }, [steps.length])
  useEffect(() => {
    onActive?.(active)
  }, [active, onActive])
  return (
    <>
      <ol ref={list} className={`steps ${big ? "is-big" : ""}`}>
        {steps.map((s, i) => (
          <StepItem key={i} s={s} i={i} n={steps.length} big={big} ed={ed} active={active === i} />
        ))}
      </ol>
      <AddItem k="home.expect" p="steps" item={{ title: "New step", text: "Describe this step." }} label="Add step" />
    </>
  )
}

function StepItem({ s, i, n, big, ed, active }) {
  const I = stepIcon(s.title, i)
  return (
    <li className={`step rv ${active ? "is-active" : ""} ${itemClass(ed)}`} style={{ "--d": `${i * 90}ms` }} id={big ? `step-${i + 1}` : undefined}>
      <span className="step-n" aria-hidden="true">
        <I size={big ? 26 : 19} strokeWidth={1.8} />
      </span>
      <div className="step-body">
        {big && s.image && <img className="step-thumb" src={s.image} alt="" loading="lazy" />}
        <span className="step-label">Step {i + 1}</span>
        <T k="home.expect" p={["steps", i, "title"]} as={big ? "h2" : "h3"} />
        <T k="home.expect" p={["steps", i, "text"]} as="p" multiline />
        {ed && (
          <div className="step-photo-edit">
            {s.image && <img src={s.image} alt="" />}
            <ImageSlot k="home.expect" p={["steps", i, "image"]} label="Step photo" />
          </div>
        )}
        {big && <StepExtra i={i} />}
      </div>
      <ItemTools k="home.expect" p="steps" i={i} n={n} noun="step" />
    </li>
  )
}

/** Photo that cross-fades to the image of the step currently in the middle of the screen. */
function StepMedia({ active, fallback }) {
  const { content } = useSite()
  const steps = content["home.expect"]?.steps || []
  const step = steps[active] || {}
  const I = stepIcon(step.title, active)
  const src = step.image || fallback
  return (
    <div className="step-media">
      <AnimatePresence initial={false}>
        {src && (
          <motion.img
            key={src}
            src={src}
            alt=""
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
          />
        )}
      </AnimatePresence>
      <motion.div
          key={active}
          className="step-media-tag"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <span className="step-media-ico">
            <I size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <small>Step {active + 1} of {steps.length}</small>
            <b>{step.title}</b>
          </div>
        </motion.div>
      <div className="step-media-bar" aria-hidden="true">
        {steps.map((_, k) => (
          <i key={k} className={k <= active ? "is-on" : ""} />
        ))}
      </div>
    </div>
  )
}

/** Extra content under specific steps on the Understanding the Process page. */
function StepExtra({ i }) {
  if (i === 0)
    return (
      <Link to="/studies" className="btn btn-ghost btn-sm step-cta">
        <T k="processPage" p="studiesCta" /> <Arrow />
      </Link>
    )
  if (i === 1)
    return (
      <div className="step-form">
        <SignupForm />
      </div>
    )
  return null
}

function Partners() {
  const { content } = useSite()
  const ed = useEdit()
  const items = content["home.partners"]?.items || []
  const shown = items.filter((x) => x.logo)
  if (!shown.length && !ed) return null
  return (
    <section className="partners wrap">
      <div className="partners-head">
        <Kicker k="home.partners" p="kicker" />
        <Title k="home.partners" p="title" />
      </div>
      <EditNote>Partner logos show in black and white. This section stays hidden on the website until at least one logo is added.</EditNote>
      <div className="partner-grid">
        {items.map((it, i) => (
          <div className={`partner rv ${itemClass(ed)}`} key={i} title={it.name}>
            {it.logo ? <img src={it.logo} alt={it.name || "Partner logo"} loading="lazy" /> : <span className="partner-empty">Add logo</span>}
            <ImageSlot k="home.partners" p={["items", i, "logo"]} label="Logo" />
            {ed && <T k="home.partners" p={["items", i, "name"]} as="span" className="partner-name" placeholder="Company name" />}
            <ItemTools k="home.partners" p="items" i={i} n={items.length} noun="logo" />
          </div>
        ))}
      </div>
      <AddItem k="home.partners" p="items" item={{ name: "", logo: "" }} label="Add partner logo" />
    </section>
  )
}

function FaqPreview() {
  const { content } = useSite()
  const faq = content["home.faq"] || {}
  const n = Number(faq.homeCount) || 5
  const items = (faq.items || []).slice(0, n)
  return (
    <section className="faq wrap" id="faq">
      <div className="faq-head">
        <Kicker k="home.faq" p="kicker" />
        <Title k="home.faq" p="title" />
        <T k="home.faq" p="text" as="p" className="rv" multiline />
        <Link to="/faq" className="btn btn-ghost rv">
          <T k="home.faq" p="allLabel" fallback="See all FAQs" /> <Arrow />
        </Link>
      </div>
      <div className="rv">
        <Accordion
          items={items.map((x, i) => ({
            q: <T k="home.faq" p={["items", i, "q"]} placeholder="Question" />,
            a: <RichT k="home.faq" p={["items", i, "a"]} className="rich" />,
          }))}
        />
        <EditNote>The home page shows the first {n} questions. Add, remove and reorder questions on the FAQ page.</EditNote>
      </div>
    </section>
  )
}

/** "Have more questions?" band with the clinic's contact details. Used on several pages. */
export function ContactBlock({ k = "home.contact", titleKey = "title", ctaKey = "ctaLabel", showCta = true, showKicker = true }) {
  const clinic = useClinic()
  const { content } = useSite()
  const site = content.site || {}
  return (
    <section className="contact-band">
      <div className="wrap contact-band-in">
        <div>
          {showKicker && <Kicker k="home.contact" p="kicker" />}
          <Title k={k} p={titleKey} />
          <T k="home.contact" p="text" as="p" className="lead rv" multiline />
          {showCta && (
            <Link to="/contact" className="btn btn-primary rv">
              <T k={k} p={ctaKey} /> <Arrow />
            </Link>
          )}
        </div>
        {clinic && <ClinicDetails clinic={clinic} orgName={site.orgName} />}
      </div>
    </section>
  )
}

function ClinicDetails({ clinic, orgName }) {
  return (
    <div className="card clinic rv">
      <b className="clinic-org">{orgName || "Novum Pharmaceutical Research Services"}</b>
      <p className="clinic-addr">
        {Icon.pin} {clinic.address}
      </p>
      <dl className="clinic-list">
        {clinic.phone_recruit && (
          <div>
            <dt>Volunteer Recruiting</dt>
            <dd>
              <a href={tel(clinic.phone_recruit)}>{clinic.phone_recruit}</a>
            </dd>
          </div>
        )}
        {clinic.phone_tollfree && (
          <div>
            <dt>Toll Free</dt>
            <dd>
              <a href={tel(clinic.phone_tollfree)}>{clinic.phone_tollfree}</a>
            </dd>
          </div>
        )}
        {clinic.email && (
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${clinic.email}`}>{clinic.email}</a>
            </dd>
          </div>
        )}
      </dl>
      <EditNote>
        Address, phones and email are edited in <a href="/admin/locations">Locations</a>.
      </EditNote>
    </div>
  )
}

/* ============================================================ Page banner */

/** Inner-page header: copy on the left, banner photo on the right (editable), optional card over the photo. */
function PageHero({ k, children, overlay, badge }) {
  const { content } = useSite()
  const ed = useEdit()
  const img = content[k]?.image
  return (
    <section className={`wrap page-hero ${img || ed ? "" : "no-photo"}`}>
      <div className="page-hero-copy">
        <Kicker k={k} p="kicker" />
        <Title as="h1" k={k} p="title" className="is-lg" />
        <T k={k} p="text" as="p" className="lead rv" multiline />
        {children}
      </div>
      {(img || ed) && (
        <div className="page-hero-media rv" style={{ "--d": "160ms" }}>
          <Parallax className="page-hero-photo" src={img} strength={34} eager>
            <ImageSlot k={k} p="image" label="Banner photo" />
          </Parallax>
          {badge && (
            <Float className="page-hero-badge" delay={0.5}>
              <span className="badge-ico">{badge.icon}</span>
              {badge.text}
            </Float>
          )}
          {overlay && <div className="page-hero-overlay">{overlay}</div>}
        </div>
      )}
    </section>
  )
}

/* ================================================================== Studies */

const FILTERS = [
  ["all", "All studies"],
  ["current", "Current"],
  ["upcoming", "Upcoming"],
]

export function StudiesPage() {
  useTitle("Clinical Research Studies in Las Vegas")
  const ref = useReveal()
  const studies = useStudies()
  const clinic = useClinic()
  const { content } = useSite()
  const [filter, setFilter] = useState("all")
  const count = (f) => (studies || []).filter((s) => f === "all" || studyState(s) === f).length
  const list = studies && studies.filter((s) => filter === "all" || studyState(s) === filter)
  return (
    <div ref={ref}>
      <PageHero k="studiesPage" overlay={clinic && <ClinicDetails clinic={clinic} orgName={content.site?.orgName} />} />
      <section className="wrap studies-list">
        <div className="filters-bar rv" role="tablist" aria-label="Filter studies">
          {FILTERS.map(([f, label]) => (
            <button key={f} role="tab" aria-selected={filter === f} className={`filter ${filter === f ? "is-on" : ""}`} onClick={() => setFilter(f)}>
              {label}
              {studies && <span>{count(f)}</span>}
            </button>
          ))}
        </div>
        <StudiesNote />
        <StudyGrid studies={list} emptyText={content.studiesPage?.emptyText} />
      </section>
      <ContactBlock k="studiesPage" titleKey="contactTitle" ctaKey="contactCta" />
    </div>
  )
}

/* ======================================================= Understanding the process */

export function ProcessPage() {
  useTitle("Understanding the Process")
  const ref = useReveal()
  const { content } = useSite()
  const [activeStep, setActiveStep] = useState(0)
  return (
    <div ref={ref}>
      <PageHero k="processPage" badge={{ icon: <Stethoscope size={18} />, text: "Step-by-step guidance" }} />
      <section className="wrap process">
        <div className="process-steps">
          <Steps big onActive={setActiveStep} />
        </div>
        <aside className="process-media" aria-hidden="true">
          <StepMedia active={activeStep} fallback={content.processPage?.image} />
        </aside>
      </section>
      <section className="wrap">
        <div className="card callout rv">
          <div>
            <T k="processPage" p="packingTitle" as="h3" />
            <T k="processPage" p="packingText" as="p" multiline />
          </div>
          <Link to="/learn-more/packing-list" className="btn btn-ghost">
            <T k="processPage" p="packingCta" /> <Arrow />
          </Link>
        </div>
      </section>
      <ContactBlock />
    </div>
  )
}

/* ====================================================================== FAQ */

export function FaqPage() {
  useTitle("Frequently Asked Questions")
  const { content } = useSite()
  const ed = useEdit()
  const ref = useReveal()
  const faq = content["home.faq"] || {}
  const fp = content.faqPage || {}
  return (
    <div ref={ref}>
      <PageHero k="faqPage" badge={{ icon: <MessagesSquare size={18} />, text: "Answers from our recruitment team" }} />
      <section className="wrap faq-full rv">
        <Accordion
          items={(faq.items || []).map((x, i) => ({
            q: <T k="home.faq" p={["items", i, "q"]} placeholder="Question" />,
            a: <RichT k="home.faq" p={["items", i, "a"]} className="rich" />,
            tools: <ItemTools k="home.faq" p="items" i={i} n={faq.items.length} noun="question" />,
          }))}
        />
        <AddItem k="home.faq" p="items" item={{ q: "New question?", a: "Answer." }} label="Add question" />
      </section>
      {(fp.videoUrl || ed) && (
        <section className="video wrap">
          <div className="video-copy">
            <Title k="faqPage" p="videoTitle" />
            {(fp.videoText || ed) && <T k="faqPage" p="videoText" as="p" className="rv" multiline />}
          </div>
          <div className="video-frame rv">
            {fp.videoUrl && <iframe src={fp.videoUrl} title={fp.videoTitle || "Video"} allow="fullscreen; picture-in-picture" loading="lazy" />}
            <UrlSlot k="faqPage" p="videoUrl" label="Change video (Vimeo / YouTube embed link)" />
          </div>
        </section>
      )}
      <ContactBlock />
    </div>
  )
}

/* ================================================================== Contact */

export function ContactPage() {
  useTitle("Contact Us")
  const ref = useReveal()
  const clinic = useClinic()
  const { content } = useSite()
  const map = clinic?.address ? `https://maps.google.com/maps?q=${encodeURIComponent(`Novum Pharmaceutical Research Services, ${clinic.address}`)}&z=15&output=embed` : null
  return (
    <div ref={ref}>
      <PageHero k="contactPage" badge={{ icon: <MapPin size={18} />, text: "Las Vegas clinic" }} />
      <section className="wrap contact-grid">
        <div>
          {clinic && <ClinicDetails clinic={clinic} orgName={content.site?.orgName} />}
          <div className="contact-actions rv">
            {clinic?.phone_recruit && (
              <a className="btn btn-primary" href={tel(clinic.phone_recruit)}>
                {Icon.phone} Call us
              </a>
            )}
            {clinic?.email && (
              <a className="btn btn-ghost" href={`mailto:${clinic.email}`}>
                {Icon.mail} Email us
              </a>
            )}
            {clinic?.map_url && (
              <a className="btn btn-ghost" href={clinic.map_url} target="_blank" rel="noreferrer">
                {Icon.pin} Directions
              </a>
            )}
          </div>
        </div>
        {map && (
          <div className="map-frame rv">
            <iframe src={map} title="Map: Novum Las Vegas clinic" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        )}
      </section>
      <section className="wrap contact-signup">
        <SignupForm />
      </section>
    </div>
  )
}

/* ============================================================== Collaborate */

export function CollaboratePage() {
  useTitle("Collaborate with Novum")
  const { content } = useSite()
  const ed = useEdit()
  const ref = useReveal()
  const c = content.collaborate || {}
  const inc = c.incentives || []
  return (
    <div ref={ref}>
      <PageHero k="collaborate" badge={{ icon: <HandCoins size={18} />, text: "Referral incentives" }}>
        <a href="#collaborate-form" className="btn btn-primary rv">
          Get in touch <Arrow />
        </a>
      </PageHero>
      <section className="wrap incentives">
        <T k="collaborate" p="incentivesTitle" as="h2" className="sub-title rv" />
        <div className="inc-grid">
          {inc.map((it, i) => (
            <div className={`inc rv ${itemClass(ed)}`} style={{ "--d": `${i * 80}ms` }} key={i}>
              <span className={`why-ico c${i % 4}`} aria-hidden="true">
                {i + 1}
              </span>
              <T k="collaborate" p={["incentives", i, "text"]} as="p" multiline />
              <ItemTools k="collaborate" p="incentives" i={i} n={inc.length} noun="incentive" />
            </div>
          ))}
        </div>
        <AddItem k="collaborate" p="incentives" item={{ text: "New incentive." }} label="Add incentive" />
      </section>
      <Partners />
      <section className="wrap collab-form-sec" id="collaborate-form">
        <div>
          <T k="collaborate" p="formTitle" as="h2" className="sub-title rv" />
          <T k="collaborate" p="formText" as="p" className="lead rv" multiline />
        </div>
        <CollaborateForm />
      </section>
    </div>
  )
}

/* ============================================================ Stay in the Loop */

/** Yellow newsletter band. In the footer on every page except Home, where it sits between the
    testimonials and the FAQ as in the client's content draft. The Studies page has its own wording. */
export function LoopBand({ onStudies = false, showKicker = true, studiesLink = false }) {
  const k = onStudies ? "studiesPage" : "home.cta"
  return (
    <section className="foot-cta">
      <div className="wrap foot-cta-in">
        <div>
          {showKicker && (
            <div className="kicker is-light">
              <T k="home.cta" p="kicker" />
            </div>
          )}
          <Title k={k} p={onStudies ? "loopTitle" : "title"} className="is-light" shown />
          <T k={k} p={onStudies ? "loopText" : "text"} as="p" className="foot-cta-text" multiline />
          {studiesLink && (
            <Link to="/studies" className="foot-cta-link">
              <T k="home.cta" p="studiesLabel" fallback="View All Studies in Las Vegas" /> <Arrow />
            </Link>
          )}
        </div>
        <NewsletterForm />
      </div>
    </section>
  )
}

/* ============================================================ Testimonials */

const initials = (n) =>
  String(n || "?")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

function Testimonials({ data }) {
  const ed = useEdit()
  const items = data.items || []
  const n = items.length
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (ed || paused || n < 2) return
    const t = setTimeout(() => setI((x) => (x + 1) % n), 7000)
    return () => clearTimeout(t)
  }, [i, ed, paused, n])
  const cur = items[Math.min(i, Math.max(0, n - 1))] || {}
  const go = (d) => setI((x) => (x + d + n) % n)
  return (
    <section className="quotes">
      <div className="wrap quotes-split">
        <div className="quotes-media rv">
          <Parallax className="quotes-photo" src={data.image} strength={40}>
            <ImageSlot k="home.testimonials" p="image" />
          </Parallax>
          <Float className="quotes-badge" delay={0.4}>
            <span className="badge-ico">
              <HeartHandshake size={18} />
            </span>
            <span>
              <b>{n} volunteer comments</b> from Novum clinics
            </span>
          </Float>
        </div>
        <div className="quotes-side">
          <Kicker k="home.testimonials" p="kicker" />
          <Title k="home.testimonials" p="title" />
          <T k="home.testimonials" p="text" as="p" className="lead rv" multiline />
          {ed ? (
            <div className="tcards">
              {items.map((it, k) => (
                <figure className={`tcard t${k % 3} ${itemClass(ed)}`} key={k}>
                  <blockquote>
                    <T k="home.testimonials" p={["items", k, "quote"]} as="p" multiline placeholder="Quote" />
                  </blockquote>
                  <figcaption>
                    <span className="tcard-avatar" aria-hidden="true">
                      {initials(it.name)}
                    </span>
                    <T k="home.testimonials" p={["items", k, "name"]} as="b" placeholder="Name" />
                  </figcaption>
                  <ItemTools k="home.testimonials" p="items" i={k} n={n} noun="testimonial" />
                </figure>
              ))}
              <AddItem k="home.testimonials" p="items" item={{ quote: "New testimonial", name: "Volunteer" }} label="Add testimonial" />
            </div>
          ) : (
            n > 0 && (
              <div className="quote-stage rv" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
                <Quote className="quote-ico" size={44} strokeWidth={1.4} aria-hidden="true" />
                <div className="quote-window" aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.figure
                      key={i}
                      className={`quote-card t${i % 3}`}
                      initial={{ opacity: 0, x: 40, filter: "blur(6px)" }}
                      animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, x: -30, filter: "blur(4px)" }}
                      transition={{ duration: 0.55, ease: EASE }}
                    >
                      <blockquote>
                        <p>{cur.quote}</p>
                      </blockquote>
                      <figcaption>
                        <span className="tcard-avatar" aria-hidden="true">
                          {initials(cur.name)}
                        </span>
                        <b>{cur.name}</b>
                      </figcaption>
                    </motion.figure>
                  </AnimatePresence>
                </div>
                {n > 1 && (
                  <div className="quote-controls">
                    <button type="button" className="quote-arrow" aria-label="Previous comment" onClick={() => go(-1)}>
                      <ChevronLeft size={20} />
                    </button>
                    <div className="quote-dots">
                      {items.map((_, k) => (
                        <button type="button" key={k} aria-label={`Show comment ${k + 1}`} aria-current={k === i} className={k === i ? "is-on" : ""} onClick={() => setI(k)}>
                          {k === i && !paused && (
                            <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 7, ease: "linear" }} />
                          )}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="quote-arrow" aria-label="Next comment" onClick={() => go(1)}>
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </section>
  )
}

/* ============================================================ Packing list */

function PackGroups({ field, tone }) {
  const { content } = useSite()
  const ed = useEdit()
  const groups = content.packingList?.[field] || []
  const items = (s) => String(s || "").split("\n").filter((x) => x.trim())
  return (
    <>
      {groups.map((g, i) => (
        <div className={`pack-group ${itemClass(ed)}`} key={i}>
          <T k="packingList" p={[field, i, "title"]} as="h3" placeholder="Group title" />
          {ed ? (
            <T k="packingList" p={[field, i, "items"]} as="div" className={`pack-list is-${tone} ve-lines`} multiline placeholder="One item per line" />
          ) : (
            <ul className={`pack-list is-${tone}`}>
              {items(g.items).map((x, j) => (
                <li key={j}>{x}</li>
              ))}
            </ul>
          )}
          <ItemTools k="packingList" p={field} i={i} n={groups.length} noun="group" />
        </div>
      ))}
      <AddItem k="packingList" p={field} item={{ title: "New group", items: "Item one\nItem two" }} label="Add group" />
    </>
  )
}

export function PackingList() {
  useTitle("Packing list")
  const ref = useReveal()
  return (
    <div ref={ref} className="wrap packing">
      <div className="page-head">
        <Kicker k="packingList" p="kicker" />
        <Title as="h1" k="packingList" p="title" className="is-lg" />
        <T k="packingList" p="intro" as="p" className="lead rv" multiline />
      </div>
      <EditNote>Each group's items are one per line.</EditNote>
      <div className="pack-cols">
        <div className="pack-col rv">
          <h2 className="pack-h is-yes">{Icon.check} Bring with you</h2>
          <PackGroups field="allowed" tone="yes" />
        </div>
        <div className="pack-col is-no rv" style={{ "--d": "120ms" }}>
          <h2 className="pack-h is-no">{Icon.x} Leave at home</h2>
          <PackGroups field="notAllowed" tone="no" />
        </div>
      </div>
      <div className="pack-foot rv">
        <button className="btn btn-ghost" onClick={() => window.print()}>
          Print this list
        </button>
        <Link to="/understanding-the-process" className="btn btn-ghost">
          Back to Understanding the Process
        </Link>
      </div>
    </div>
  )
}

/* ============================================================== Eligibility */

export function Eligibility() {
  useTitle("Eligibility survey")
  const ref = useReveal()
  return (
    <div ref={ref} className="wrap survey-sec is-page">
      <div className="survey-head">
        <Kicker>Eligibility survey</Kicker>
        <Title as="h1" k="learnMore" p="formTitle" className="is-lg" />
        <T k="learnMore" p="formText" as="p" className="rv" multiline />
      </div>
      <EditNote>
        The answer options (e.g. “What brought you to this form?”) are edited in <a href="/admin/content?section=forms">Form labels</a>.
      </EditNote>
      <EligibilityForm />
    </div>
  )
}

/* ================================================================ Thank you */

export function ThankYou() {
  useTitle("Thank you")
  const ref = useReveal()
  return (
    <div ref={ref} className="wrap thanks">
      <span className="done-icon rv">{Icon.check}</span>
      <Title as="h1" k="thankYou" p="title" className="is-lg" />
      <T k="thankYou" p="text" as="p" className="lead rv" multiline />
      <div className="card thanks-card rv">
        <T k="thankYou" p="surveyText" as="p" multiline />
        <Link to="/e-survey1" className="btn btn-primary">
          <T k="thankYou" p="ctaLabel" /> <Arrow />
        </Link>
      </div>
    </div>
  )
}


function ContactCard({ loc }) {
  const tel = (p) => `tel:${p.replace(/[^0-9+]/g, "")}`
  return (
    <div className="card contact rv">
      <p className="contact-addr">
        {Icon.pin} {loc.address}
      </p>
      <div className="contact-links">
        {loc.phone_recruit && (
          <a href={tel(loc.phone_recruit)}>
            <small>Volunteer recruiting</small>
            {loc.phone_recruit}
          </a>
        )}
        {loc.phone_tollfree && (
          <a href={tel(loc.phone_tollfree)}>
            <small>Toll free</small>
            {loc.phone_tollfree}
          </a>
        )}
        {loc.email && (
          <a href={`mailto:${loc.email}`}>
            <small>Email</small>
            {loc.email}
          </a>
        )}
      </div>
      <div className="contact-actions">
        {loc.map_url && (
          <a className="btn btn-ghost btn-sm" href={loc.map_url} target="_blank" rel="noreferrer">
            Google Maps
          </a>
        )}
        {loc.transit_url && (
          <a className="btn btn-ghost btn-sm" href={loc.transit_url} target="_blank" rel="noreferrer">
            Mass transit (Moovit)
          </a>
        )}
      </div>
    </div>
  )
}


/* ==================================================================== Study */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "Thu 12/10, Mon 12/14" -> [{ dow: "Thu", mon: "Dec", day: "10" }]; anything else stays as plain text. */
function parseDates(text) {
  return String(text || "")
    .split(/[,;]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^([A-Za-z]{2,3})\.?\s+(\d{1,2})\/(\d{1,2})/)
      return m && MONTHS[+m[2] - 1] ? { dow: m[1], mon: MONTHS[+m[2] - 1], day: m[3], raw } : { raw }
    })
}

/** "Period 1: Jan 13" -> { label: "Period 1", date: "Jan 13" } */
const splitVisit = (v) => {
  const i = String(v).indexOf(":")
  return i > 0 ? { label: v.slice(0, i).trim(), date: v.slice(i + 1).trim() } : { label: "", date: v }
}

export function StudyPage() {
  const { slug } = useParams()
  const [s, setS] = useState(undefined)
  const { locations } = useSite()
  const ref = useReveal()
  useEffect(() => {
    api(`/api/public/studies/${slug}`).then(setS).catch(() => setS(null))
  }, [slug])
  useTitle(s?.title)
  if (s === undefined) return <div className="wrap page-loading" />
  if (!s) return <NotFound />
  const loc = locations.find((l) => l.id === s.location_id)
  const closed = s.status !== "active" || (!s.ongoing && s.end_date && s.end_date < new Date().toISOString().slice(0, 10))
  const dates = parseDates(s.screening_dates)
  const visits = (s.return_visits || []).map(splitVisit)
  const facts = [
    { icon: CalendarDays, label: "Study dates", value: studyWhen(s) },
    { icon: Repeat, label: "Duration", value: s.duration },
    { icon: Stethoscope, label: "Study type", value: s.study_type },
    { icon: Pill, label: "Drug type", value: s.drug_type },
  ].filter((f) => f.value)
  const tagline = [s.location_name, s.study_type, s.drug_type && `${s.drug_type} study`].filter(Boolean).join(" · ")
  const phone = loc?.phone_recruit

  return (
    <div ref={ref} className="sv">
      <section className="sv-hero">
        <div className="sv-frame">
          <Parallax className="sv-photo" src={studyCover(s)} strength={30} eager />
          <div className="sv-shade" aria-hidden="true" />
          <div className="sv-inner">
            <Link to="/studies" className="sv-back">
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> All studies in Las Vegas
            </Link>
            <div className="sv-chips">
              {closed ? (
                <span className="sv-chip is-closed">No longer enrolling</span>
              ) : (
                <span className="sv-chip">
                  <span className="live" /> Now enrolling
                </span>
              )}
              {!closed && s.limited && <span className="sv-chip is-warn">Limited spots</span>}
            </div>
            {tagline && <div className="kicker is-light">{tagline}</div>}
            <Title as="h1" text={s.title} className="is-lg" shown />
            {s.criteria?.[0] && <p className="sv-for">For: {s.criteria[0]}</p>}
          </div>
          {s.compensation && (
            <Float className="sv-pay" delay={0.4}>
              <small>Compensation</small>
              <strong>{s.compensation}</strong>
            </Float>
          )}
        </div>
      </section>

      <div className="wrap study-page sv-body">
        <div className="study-main">
          <EditNote>
            Study details are edited in the <a href="/admin/studies">Studies list</a>.
          </EditNote>
          {closed && <div className="notice rv">This study is no longer enrolling. Sign up and we will contact you about new studies.</div>}

          <div className="sv-facts">
            {facts.map((f, i) => (
              <div key={f.label} className="sv-fact rv" style={{ "--d": `${i * 70}ms` }}>
                <span className="sv-fact-ico" aria-hidden="true">
                  <f.icon size={19} strokeWidth={2} />
                </span>
                <small>{f.label}</small>
                <b>{f.value}</b>
              </div>
            ))}
          </div>

          {s.notes && (
            <div className="sv-perk rv">
              <span className="sv-perk-ico" aria-hidden="true">
                <Gift size={20} strokeWidth={2} />
              </span>
              <div>
                <b>Additional information</b>
                <p>{s.notes}</p>
              </div>
            </div>
          )}

          {s.criteria?.length > 0 && (
            <div className="sv-block rv">
              <h2>Eligibility</h2>
              <ul className="sv-crit">
                {s.criteria.map((c, i) => (
                  <li key={i}>
                    <CircleCheck size={20} strokeWidth={2} aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {dates.length > 0 && (
            <div className="sv-block rv">
              <h2>Screening dates</h2>
              <ul className="sv-dates">
                {dates.map((d, i) =>
                  d.mon ? (
                    <li key={i}>
                      <small>{d.dow}</small>
                      <b>{d.day}</b>
                      <span>{d.mon}</span>
                    </li>
                  ) : (
                    <li key={i} className="is-text">
                      {d.raw}
                    </li>
                  ),
                )}
              </ul>
              {(s.limited || phone) && (
                <div className="sv-call">
                  <span className="sv-call-ico" aria-hidden="true">
                    <Phone size={18} strokeWidth={2} />
                  </span>
                  <p>
                    <b>{s.limited ? "Limited appointments available." : "Questions about screening?"}</b> Call now to book your visit.
                  </p>
                  {phone && (
                    <a className="btn btn-primary btn-sm" href={tel(phone)}>
                      Call {phone}
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {visits.length > 0 && (
            <div className="sv-block rv">
              <h2>Return visits</h2>
              <ol className="sv-visits">
                {visits.map((v, i) => (
                  <li key={i}>
                    <em>{i + 1}</em>
                    <div>
                      <small>{v.label || `Visit ${i + 1}`}</small>
                      <b>{v.date}</b>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {loc && (
            <div className="sv-loc rv">
              <div className="sv-loc-photo">
                <img src={loc.image || "/images/stock/las-vegas.jpg"} alt="" loading="lazy" decoding="async" />
                <span className="sv-loc-tag">
                  <MapPin size={15} strokeWidth={2} aria-hidden="true" /> {loc.name} clinic
                </span>
              </div>
              <ContactCard loc={loc} />
            </div>
          )}
        </div>
        <aside className="study-side">
          <SignupForm />
        </aside>
      </div>
    </div>
  )
}

export function NotFound() {
  useTitle("Page not found")
  return (
    <div className="wrap thanks">
      <h1 className="title is-lg">
        <span className="title-line is-in">
          <span>Page not found.</span>
        </span>
      </h1>
      <p className="lead">The page you were looking for has moved or no longer exists.</p>
      <Link to="/" className="btn btn-primary">
        Go to the home page <Arrow />
      </Link>
    </div>
  )
}
