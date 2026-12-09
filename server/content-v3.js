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
  regKicker: "Volunteer registration",
  regTitle: "Want to Participate\nin a Study?",
  regText: "Every study is different. Our team will explain the study requirements, procedures and schedule so you can make an informed decision about participating.",
  regImage: "/images/stock/step-register.jpg",
  regBadge: "Free health check during screening",
  regSteps: [
    { title: "Register your interest", text: "Complete the online form or contact our recruitment team to discuss a study." },
    { title: "Initial screening", text: "A recruiter may ask questions about your age, health, medical history and other study-specific criteria to assess whether you may be eligible." },
    { title: "Attend a screening visit", text: "If you meet the initial criteria, you may be invited to the clinic for a screening visit." },
  ],
  regCallText: "Volunteer Recruiting:",
}

export function applyContentV5(content) {
  const hero = (content["home.hero"] = content["home.hero"] || {})
  for (const [k, v] of Object.entries(HERO_REG)) if (hero[k] === undefined || hero[k] === "") hero[k] = structuredClone(v)
  return content
}
