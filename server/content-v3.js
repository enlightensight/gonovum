// Content update v3 (Dec 2026 redesign): stock photography for each section and page banner.
// Only image fields are set, so wording edits made in the CMS are kept.

export const IMAGE_PATCH = {
  "home.hero": { image: "/images/stock/hero-consult.jpg" },
  "home.about": { image: "/images/stock/research-team.jpg", image2: "/images/stock/consult-office.jpg" },
  "home.expect": { image: "/images/stock/screening-bp.jpg" },
  studiesPage: { image: "/images/stock/patient-clinician.jpg" },
  processPage: { image: "/images/stock/screening-bp.jpg" },
  faqPage: { image: "/images/stock/bp-check.jpg" },
  contactPage: { image: "/images/stock/consult-office.jpg" },
  collaborate: { image: "/images/stock/clinicians-tablet.jpg" },
}

/** The Las Vegas reason in "Why choose Novum" gets the skyline photo (bento photo tile). */
export const WHY_PHOTO = { match: /las vegas/i, image: "/images/stock/las-vegas.jpg" }

export function applyContentV3(content) {
  for (const [k, v] of Object.entries(IMAGE_PATCH)) content[k] = { ...(content[k] || {}), ...v }
  const it = content["home.why"]?.items?.find((x) => WHY_PHOTO.match.test(x.title))
  if (it) it.image = WHY_PHOTO.image
  return content
}

// Content update v4 (Dec 2026, image-rich pass): photos for the steps, testimonials, hero avatars
// and the surgeon tile. Only fills fields that are still empty, so CMS edits are kept.
export const V4_KEYS = ["home.hero", "home.expect", "home.testimonials", "home.why"]
const STEP_PHOTOS = [
  "/images/stock/patient-clinician.jpg",
  "/images/stock/step-register.jpg",
  "/images/stock/step-phone.jpg",
  "/images/stock/screening-bp.jpg",
  "/images/stock/research-team.jpg",
]

export function applyContentV4(content) {
  const hero = (content["home.hero"] = content["home.hero"] || {})
  if (!hero.avatars?.length)
    hero.avatars = ["senior-woman", "smiling-couple", "study-women", "step-phone"].map((n) => ({ image: `/images/stock/${n}.jpg` }))
  if (!hero.avatarText) hero.avatarText = "Our clinical research teams work with study participants throughout the research process."
  const steps = content["home.expect"]?.steps || []
  steps.forEach((s, i) => {
    if (!s.image && STEP_PHOTOS[i]) s.image = STEP_PHOTOS[i]
  })
  const tm = (content["home.testimonials"] = content["home.testimonials"] || {})
  if (!tm.image) tm.image = "/images/stock/bp-check.jpg"
  const surgeon = content["home.why"]?.items?.find((x) => /surgeon|investigator/i.test(x.title))
  if (surgeon && !surgeon.image) surgeon.image = "/images/stock/clinicians-tablet.jpg"
  return content
}

// Content update v5 (Dec 2026): the home hero is a full photo panel and the sign-up form moved to its
// own "volunteer registration" band below it. Only fills fields that are still empty.
export const HERO_REG = {
  registerLabel: "Register as a volunteer",
  // The documents give this section only its heading and the form, so label, intro, badge and steps start empty.
  regKicker: "",
  regTitle: "", // the form card carries the heading ("Interested in Participating in a Study?")
  regText: "",
  regImage: "/images/stock/step-register.jpg",
  regBadge: "",
  regSteps: [],
  regCallText: "Volunteer Recruiting:",
}

// Home page aligned with the client's documents (Dec 2026): no small labels above section headings
// that only repeat the heading or are not in the documents.
export const HOME_DOC_BLANK_KICKERS = ["home.why", "home.studies", "home.stats", "home.expect", "home.testimonials"]
// Wording and emphasis exactly as in the documents.
export const HOME_DOC_TEXT = {
  "home.about": { kicker: "", title: "About Novum", subtitle: "Clinical Research Experience Since 1972" },
  "home.contact": { title: "Have More Questions About\nParticipating in Clinical Trial?" },
  "home.hero": { regTitle: "" },
}
export function applyHomeDocAlignment(content) {
  for (const k of HOME_DOC_BLANK_KICKERS) if (content[k]) content[k].kicker = ""
  for (const [k, v] of Object.entries(HOME_DOC_TEXT)) content[k] = { ...(content[k] || {}), ...v }
  if (content["home.cta"]) delete content["home.cta"].studiesLabel
  // Figures as in the document: "4.7M in the US", "5.7M in Canada" (no dollar sign).
  for (const it of content["home.stats"]?.items || []) it.prefix = ""
  return content
}

export function applyContentV5(content) {
  const hero = (content["home.hero"] = content["home.hero"] || {})
  for (const [k, v] of Object.entries(HERO_REG)) if (hero[k] === undefined || hero[k] === "") hero[k] = structuredClone(v)
  return content
}
