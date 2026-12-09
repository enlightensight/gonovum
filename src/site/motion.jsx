// Scroll animation layer for the public site, built on Framer Motion.
// - useMotionReveal: every `.rv` element inside the ref fades/rises in (with a slight blur) when it scrolls into view.
// - ScrollProgress: thin logo-coloured progress bar under the nav.
// - Parallax: photo that drifts against the scroll inside its frame.
// - Float: gentle idle bob for badges and chips.
// Reduced-motion users and the visual editor get the final state with no movement.
import { useEffect, useRef } from "react"
import { animate, inView, motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion"
import { useEdit } from "./edit.jsx"

const EASE = [0.22, 1, 0.36, 1]
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Reveals `.rv` children of the returned ref as they enter the viewport. Title lines keep their CSS mask animation. */
export function useMotionReveal() {
  const ref = useRef(null)
  const watching = useRef(new Map()) // element -> stop()
  const ed = useEdit()
  // Runs after every render (new sections/cards appear as data loads); each element is watched once.
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const show = (el) => el.classList.add("is-in")
    if (ed || reduced()) return void root.querySelectorAll(".rv").forEach(show)
    const once = (el, fn, margin) => {
      const stop = inView(
        el,
        () => {
          watching.current.get(el)?.()
          fn()
        },
        { margin },
      )
      watching.current.set(el, stop)
    }
    root.querySelectorAll(".rv:not(.is-in)").forEach((el) => {
      if (watching.current.has(el)) return
      if (el.classList.contains("title-line")) return once(el, () => show(el), "0px 0px -8% 0px")
      once(
        el,
        () => {
          const delay = (parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0) / 1000
          animate(
            el,
            { opacity: [0, 1], transform: ["translateY(34px) scale(0.985)", "translateY(0px) scale(1)"], filter: ["blur(6px)", "blur(0px)"] },
            { duration: 0.9, delay, ease: EASE },
          ).then(() => {
            // hand control back to CSS so hover transforms keep working
            el.style.transform = ""
            el.style.filter = ""
            show(el)
          })
        },
        "0px 0px -10% 0px",
      )
    })
  })
  useEffect(() => {
    const map = watching.current
    return () => {
      map.forEach((stop) => stop())
      map.clear()
    }
  }, [])
  return ref
}

/** Progress bar showing how far down the page you are. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 })
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />
}

/** Photo that moves slower than the page (parallax) inside an overflow-hidden frame. */
export function Parallax({ src, alt = "", className = "", strength = 60, children, eager }) {
  const ref = useRef(null)
  const ed = useEdit()
  const still = useReducedMotion() || ed
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength])
  return (
    <div ref={ref} className={`plx ${className}`}>
      {src && <motion.img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" style={still ? undefined : { y, scale: 1.14 }} />}
      {children}
    </div>
  )
}

/** Idle floating motion for small badges. */
export function Float({ children, className = "", delay = 0, distance = 8, as = "div" }) {
  const still = useReducedMotion()
  const Tag = motion[as] || motion.div
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 16, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      <motion.div
        animate={still ? undefined : { y: [0, -distance, 0] }}
        transition={{ duration: 5 + delay * 2, repeat: Infinity, ease: "easeInOut", delay: delay + 0.8 }}
      >
        {children}
      </motion.div>
    </Tag>
  )
}

export { motion, EASE }
