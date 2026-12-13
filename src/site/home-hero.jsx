/* Home hero: light editorial layout with a photo collage (chosen Dec 2026 from three previews).
   Every text and photo here is editable in the visual editor and in Admin → Home page → Hero. */
import { Link } from "react-router-dom"
import { HeartHandshake, Phone, Pill, ShieldCheck } from "lucide-react"
import { useSite } from "./context.js"
import { ImageSlot, T, useEdit } from "./edit.jsx"
import { Arrow, Kicker, Title } from "./ui.jsx"
import { EASE, Float, motion } from "./motion.jsx"

const K = "home.hero"
const PHOTO_2 = "/images/stock/screening-bp.jpg"
const PHOTO_3 = "/images/stock/smiling-couple.jpg"

const rise = (d = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: EASE, delay: d },
})

function Photo({ p, src, label, className, delay, priority }) {
  return (
    <motion.figure className={className} {...rise(delay)}>
      <img src={src} alt="" fetchpriority={priority ? "high" : undefined} decoding="async" />
      <ImageSlot k={K} p={p} label={label} />
    </motion.figure>
  )
}

export function HomeHero({ hero, studies }) {
  const ed = useEdit()
  const clinic = useSite().locations?.[0]
  const pics = (hero.avatars || []).filter((a) => a.image).slice(0, 4)
  const open = studies?.length
  return (
    <section className="hv-a">
      <div className="hv-a-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="wrap hv-a-grid">
        <div className="hv-a-left">
          <div className="hv-a-copy">
            <Kicker k={K} p="kicker" />
            <Title as="h1" k={K} p="title" className="is-xl" />
            <motion.div {...rise(0.25)}>
              <T k={K} p="subtitle" as="p" className="lead" multiline />
              <div className="hero-actions hv-actions">
                <Link to="/studies" className="btn btn-primary">
                  <T k={K} p="primaryLabel" /> <Arrow />
                </Link>
                <Link to="/understanding-the-process" className="btn btn-ghost">
                  <T k={K} p="secondaryLabel" />
                </Link>
              </div>
              {clinic?.phone_recruit && (
                <a className="hv-call" href={`tel:${clinic.phone_recruit.replace(/[^0-9+]/g, "")}`}>
                  <span className="hv-call-ico" aria-hidden="true">
                    <Phone size={17} strokeWidth={2.2} />
                  </span>
                  <span>
                    Or call Volunteer Recruiting: <b>{clinic.phone_recruit}</b>
                  </span>
                </a>
              )}
            </motion.div>
          </div>
          <motion.ul className="hv-a-stats" {...rise(0.4)}>
            <li>
              <T k={K} p="stat1Value" as="b" fallback="1972" />
              <T k={K} p="stat1Label" as="span" className="hv-a-stat-label" fallback="Clinical research since" />
            </li>
            <li>
              <b>{open ?? "—"}</b>
              <T k={K} p="stat2Label" as="span" className="hv-a-stat-label" fallback="Studies enrolling now" />
            </li>
            <li>
              <T k={K} p="stat3Value" as="b" fallback="3,000+" />
              <T k={K} p="stat3Label" as="span" className="hv-a-stat-label" fallback="Studies completed" />
            </li>
          </motion.ul>
        </div>

        <div className="hv-a-collage">
          <Photo className="hv-a-main" p="image" src={hero.image || "/images/stock/hero-consult.jpg"} label="Large photo" delay={0.1} priority />
          <Photo className="hv-a-side is-top" p="photo2" src={hero.photo2 || PHOTO_2} label="Top photo" delay={0.3} />
          <Photo className="hv-a-side is-bottom" p="photo3" src={hero.photo3 || PHOTO_3} label="Bottom photo" delay={0.45} />
          {open > 0 && (
            <Float className="hv-a-chip" delay={0.9}>
              <Link to="/studies">
                <span className="live" /> {open} {open === 1 ? "study" : "studies"} enrolling now
              </Link>
            </Float>
          )}
          <Float className="hv-a-ticket" delay={0.7}>
            <div className="hv-ticket">
              <span className="hv-ticket-ico" aria-hidden="true">
                <Pill size={19} strokeWidth={2} />
              </span>
              <div>
                <T k={K} p="floatTitle" as="b" />
                <T k={K} p="floatText" as="span" className="hv-ticket-text" />
              </div>
              <T k={K} p="floatValue" as="strong" />
            </div>
          </Float>
        </div>
      </div>

      <div className="wrap hv-a-foot">
        {(pics.length > 0 || ed) && (
          <div className="hv-people">
            <div className="avatar-stack" aria-hidden="true">
              {pics.map((a, i) => (
                <img key={i} src={a.image} alt="" />
              ))}
              <span className="avatar-more">
                <HeartHandshake size={18} strokeWidth={2} />
              </span>
            </div>
            <T k={K} p="avatarText" as="p" placeholder="Short line next to the photos" />
          </div>
        )}
        <span className="hv-a-safe">
          <ShieldCheck size={17} strokeWidth={2} aria-hidden="true" />
          <T k={K} p="trustLine" fallback="Free health check during screening" />
        </span>
      </div>
    </section>
  )
}
