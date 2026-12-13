/* Home hero: light editorial layout with a photo collage (chosen Dec 2026 from three previews).
   Every text and photo here is editable in the visual editor and in Admin → Home page → Hero. */
import { Link } from "react-router-dom"
import { Phone } from "lucide-react"
import { useSite } from "./context.js"
import { ImageSlot, T } from "./edit.jsx"
import { Arrow, Title } from "./ui.jsx"
import { EASE, motion } from "./motion.jsx"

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

// Dec 2026: only the documents' content stays (headline, intro, two buttons) plus the recruiting
// phone the client asked for and the photo collage. Label, figures, study card, badge, round photos
// and reassurance line were removed.
export function HomeHero({ hero }) {
  const clinic = useSite().locations?.[0]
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
                <div className="hv-calls">
                  <a className="hv-call" href={`tel:${clinic.phone_recruit.replace(/[^0-9+]/g, "")}`}>
                    <span className="hv-call-ico" aria-hidden="true">
                      <Phone size={17} strokeWidth={2.2} />
                    </span>
                    <span>
                      Or call Volunteer Recruiting: <b>{clinic.phone_recruit}</b>
                    </span>
                  </a>
                  {clinic.phone_tollfree && (
                    <a className="hv-call" href={`tel:${clinic.phone_tollfree.replace(/[^0-9+]/g, "")}`}>
                      <span className="hv-call-ico is-alt" aria-hidden="true">
                        <Phone size={17} strokeWidth={2.2} />
                      </span>
                      <span>
                        Toll Free: <b>{clinic.phone_tollfree}</b>
                      </span>
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>

        <div className="hv-a-collage">
          <Photo className="hv-a-main" p="image" src={hero.image || "/images/stock/hero-consult.jpg"} label="Large photo" delay={0.1} priority />
          <Photo className="hv-a-side is-top" p="photo2" src={hero.photo2 || PHOTO_2} label="Top photo" delay={0.3} />
          <Photo className="hv-a-side is-bottom" p="photo3" src={hero.photo3 || PHOTO_3} label="Bottom photo" delay={0.45} />
        </div>
      </div>
    </section>
  )
}
