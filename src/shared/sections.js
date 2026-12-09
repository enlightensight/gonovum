// Section layouts for CMS-built pages, shared by the server (page templates) and the admin (layout gallery).
// Every section is { id, type, theme, ...fields }. theme: "light" | "white" | "dark".

export const SECTION_TYPES = [
  {
    type: "hero",
    name: "Hero banner",
    group: "content",
    desc: "Large headline, intro, button and photo.",
    make: () => ({
      kicker: "Clinical research",
      title: "A clear headline\nfor this page.",
      text: "One or two sentences that explain what this page is about.",
      buttonLabel: "Sign up for a study",
      buttonLink: "/#signup",
      image: "/images/stock/hero-consult.jpg",
    }),
  },
  {
    type: "richText",
    name: "Text block",
    group: "content",
    desc: "Heading with paragraphs, bullets and sub-headings.",
    make: () => ({
      kicker: "",
      title: "Section heading",
      body: "Write your text here.\n\n- A bullet point\n- Another bullet point",
    }),
  },
  {
    type: "split",
    name: "Photo & text",
    group: "content",
    desc: "Photo on one side, text and button on the other.",
    make: () => ({
      kicker: "About",
      title: "Photo and text,\nside by side.",
      body: "Describe the topic. Blank lines start new paragraphs.",
      image: "/images/stock/clinicians-tablet.jpg",
      imageSide: "left",
      buttonLabel: "Learn more",
      buttonLink: "/learn-more",
    }),
  },
  {
    type: "cards",
    name: "Cards grid",
    group: "content",
    desc: "Three or more cards with a title and short text.",
    make: () => ({
      kicker: "Why take part",
      title: "Benefits of participating.",
      intro: "",
      items: [
        { title: "Free health screening", text: "A physical exam and lab work at no cost to you." },
        { title: "Compensation", text: "Paid for your time, based on study length and complexity." },
        { title: "Meals provided", text: "Breakfast, lunch, dinner and an evening snack during stays." },
      ],
    }),
  },
  {
    type: "steps",
    name: "Numbered steps",
    group: "content",
    desc: "A process explained step by step.",
    make: () => ({
      kicker: "How it works",
      title: "Four simple steps.",
      items: [
        { title: "Sign up", text: "Tell us a little about yourself." },
        { title: "Quick call", text: "A recruiter calls with a few questions." },
        { title: "Free screening", text: "Visit our clinic for a screening." },
        { title: "Take part", text: "Complete the study and get paid." },
      ],
    }),
  },
  {
    type: "stats",
    name: "Numbers",
    group: "data",
    desc: "Big figures that count up on screen.",
    make: () => ({
      kicker: "By the numbers",
      title: "Trusted since 1972.",
      items: [
        { value: "3000", prefix: "", suffix: "+", label: "Studies completed" },
        { value: "300", prefix: "", suffix: "+", label: "Pharmaceutical partners" },
        { value: "50", prefix: "", suffix: "+", label: "Years of research" },
      ],
    }),
  },
  {
    type: "faq",
    name: "FAQ accordion",
    group: "data",
    desc: "Questions that open to show the answer.",
    make: () => ({
      kicker: "FAQs",
      title: "Common questions.",
      items: [
        { q: "Who can take part?", a: "Most studies need healthy adults aged 18 or older." },
        { q: "Will I be paid?", a: "Yes. Compensation depends on the length and complexity of the study." },
      ],
    }),
  },
  {
    type: "studies",
    name: "Open studies",
    group: "data",
    desc: "Live list of studies from the Studies admin.",
    make: () => ({ kicker: "Open studies", title: "Studies enrolling now.", text: "" }),
  },
  {
    type: "quote",
    name: "Testimonial",
    group: "media",
    desc: "One large quote on a dark band.",
    make: () => ({ kicker: "From our volunteers", quote: "Kind, courteous and respectful staff.", name: "Las Vegas Volunteer" }),
  },
  {
    type: "image",
    name: "Wide photo",
    group: "media",
    desc: "Full-width photo with an optional caption.",
    make: () => ({ image: "/images/stock/consult-office.jpg", caption: "" }),
  },
  {
    type: "video",
    name: "Video",
    group: "media",
    desc: "Embedded Vimeo or YouTube video with text.",
    make: () => ({ title: "Watch how it works.", text: "A short video about taking part in a clinical trial.", videoUrl: "https://player.vimeo.com/video/703868930?dnt=1" }),
  },
  {
    type: "cta",
    name: "Call-to-action banner",
    group: "conversion",
    desc: "Dark banner with a headline and button.",
    make: () => ({ title: "Ready to get started?", text: "Sign up and a recruiter will call you within one business day.", buttonLabel: "Sign up now", buttonLink: "/#signup" }),
  },
  {
    type: "signup",
    name: "Sign-up form",
    group: "conversion",
    desc: "The study sign-up form (with referral tracking) beside your text.",
    make: () => ({ kicker: "Join a study", title: "Interested?\nLeave your details.", text: "A Novum recruiter will contact you within one business day." }),
  },
]

export const SECTION_GROUPS = [
  { id: "all", label: "All layouts" },
  { id: "content", label: "Content" },
  { id: "data", label: "Lists & data" },
  { id: "media", label: "Photo & video" },
  { id: "conversion", label: "Sign-ups" },
]

let n = 0
export const sectionId = () => `s${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function makeSection(type, theme) {
  const def = SECTION_TYPES.find((s) => s.type === type)
  if (!def) throw new Error(`Unknown section type ${type}`)
  return { id: sectionId(), type, theme: theme || (["quote", "cta"].includes(type) ? "dark" : "light"), ...def.make() }
}

export const PAGE_TEMPLATES = [
  { id: "blank", name: "Blank page", desc: "A heading and one text block.", sections: ["hero", "richText"] },
  { id: "info", name: "Information page", desc: "Hero, photo & text, cards, FAQ and a call to action.", sections: ["hero", "split", "cards", "faq", "cta"] },
  { id: "campaign", name: "Recruitment campaign", desc: "Landing page for a study or QR campaign, with the sign-up form.", sections: ["hero", "cards", "studies", "steps", "signup"] },
  { id: "faq", name: "FAQ page", desc: "Hero and a questions list.", sections: ["hero", "faq", "cta"] },
]

export function templateSections(templateId) {
  const t = PAGE_TEMPLATES.find((x) => x.id === templateId) || PAGE_TEMPLATES[0]
  return t.sections.map((type, i) => makeSection(type, i % 2 && type !== "cta" ? "white" : undefined))
}

// Public addresses that a custom page may not use.
export const RESERVED_SLUGS = ["admin", "api", "uploads", "images", "studies", "understanding-the-process", "collaborate-with-novum", "faq", "contact", "learn-more", "packing-list", "eligibility-form", "e-survey1", "thank-you", "location", "study", "favicon.png", "novum-logo.svg", "novum-logo-white.svg", "novum-mark.svg", "assets", "src", "node_modules"]
