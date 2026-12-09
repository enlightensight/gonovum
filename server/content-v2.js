// Content update from the client's documents (Dec 2026):
// - "GoNovum Revised Homepage and Las Vegas Studies" (wording)
// - "Gonovum Website Modifications - Sergey Suggestions" (page structure, menu, footer, new pages)
// Applied on top of the original defaults in seed-data.js. CONTENT_VERSION tells existing databases to update once.

export const CONTENT_VERSION = 5

const CONSENT =
  "By submitting this form, you agree that Novum may contact you by phone, email or text message regarding clinical research opportunities."

export const contentV2 = {
  site: {
    orgName: "Novum Pharmaceutical Research Services",
    tagline: "Conducting pharmaceutical clinical research studies since 1972",
    footerText: "Conducting pharmaceutical clinical research studies since 1972.",
    announcement: "",
    announcementLink: "/studies",
    mainSiteUrl: "https://www.novumprs.com/",
    privacyUrl: "https://www.novumprs.com/privacy-policy/",
    facebook: "",
    instagram: "https://www.instagram.com/novumPRS/",
    linkedin: "https://www.linkedin.com/company/novum-pharmaceutical-research-services/",
    consentText: CONSENT,
  },

  forms: {
    signupTitle: "Interested in Participating in a Study?",
    signupText: "Complete the Volunteer Registration form and a member of our Las Vegas recruitment team will contact you to discuss current study opportunities and the next steps.",
    hearPlaceholder: "Google, Facebook, Instagram, referral, flyer…",
    submitLabel: "Submit",
    newsletterSuccess: "Thanks! We'll email you when new studies open at our Las Vegas clinic.",
  },

  "home.hero": {
    kicker: "Novum Pharmaceutical Research Services · Since 1972",
    title: "Make a Difference.\nParticipate in Clinical Research.",
    subtitle:
      "Clinical research helps researchers evaluate investigational medicines and generate information that may contribute to the development of future treatments. By volunteering for a clinical trial, you can play a part in this important work.",
    primaryLabel: "View Current Studies in Las Vegas",
    secondaryLabel: "How Participation Works",
    image: "/images/stock/hero-consult.jpg",
    floatTitle: "New study open",
    floatText: "Healthy postmenopausal females aged 40–75 · Patch",
    floatValue: "$2,700",
    stat1Value: "1972",
    stat1Label: "Clinical research since",
    stat2Label: "Studies enrolling now",
    stat3Value: "3,000+",
    stat3Label: "Studies completed",
    trustLine: "Free health check during screening",
    ticks: [{ text: "Free health screening" }, { text: "Compensation for your time" }, { text: "Las Vegas clinic" }],
  },

  "home.why": {
    kicker: "Why Novum",
    title: "Why Choose Novum\nin Las Vegas?",
    items: [
      { title: "$6.6 million paid last year to participants", text: "" },
      { title: "Refer a friend policy", text: "" },
      { title: "90,000 people participated", text: "" },
      { title: "30 states participated", text: "" },
      { title: "Free health check during screening", text: "" },
      { title: "Board Certified Surgeon as a Primary Investigator", text: "" },
      { title: "Las Vegas is a major entertainment and sports hub", text: "" },
    ],
  },

  "home.studies": {
    kicker: "Current studies",
    title: "Explore Current Studies\nin Las Vegas",
    text: "Explore clinical research opportunities currently available at our Las Vegas clinic. Review the study requirements, schedule and compensation details to learn whether a study may be suitable for you.",
    ctaLabel: "View Current Studies",
  },

  "home.about": {
    kicker: "About Novum",
    title: "Clinical Research Experience\nSince 1972",
    body:
      "Novum Pharmaceutical Research Services conducts clinical research studies on behalf of pharmaceutical companies. Since 1972, Novum has completed more than 3,000 studies for over 300 pharmaceutical companies.\n\nOur clinical research teams work with study participants throughout the research process, explaining study requirements, procedures and expectations so they can make informed decisions about participation.",
    image: "/images/stock/clinicians-tablet.jpg",
  },

  "home.stats": {
    kicker: "Your participation matters",
    title: "Your Participation\nMatters",
    text: "Participants make clinical research possible. Novum has paid millions of dollars to people who have taken part in its research studies.",
    items: [
      { value: "4.7", prefix: "$", suffix: "M", label: "in the US", note: "" },
      { value: "5.7", prefix: "$", suffix: "M", label: "in Canada", note: "" },
    ],
    footnote: "Dollars paid to participants in Novum research studies.",
  },

  "home.expect": {
    kicker: "How participation works",
    title: "Understand Each Step\nBefore You Participate",
    text: "Every study is different. Our team will explain the study requirements, procedures and schedule so you can make an informed decision about participating.",
    image: "/images/stock/smiling-couple.jpg",
    ctaLabel: "Learn More About Participation",
    steps: [
      { title: "Explore current studies", text: "Review available clinical research opportunities and the basic eligibility requirements." },
      { title: "Register your interest", text: "Complete the online form or contact our recruitment team to discuss a study." },
      { title: "Initial screening", text: "A recruiter may ask questions about your age, health, medical history and other study-specific criteria to assess whether you may be eligible." },
      {
        title: "Attend a screening visit",
        text: "If you meet the initial criteria, you may be invited to the clinic for a screening visit. The study team will explain the study, discuss known risks and procedures, and answer your questions. You will have time to review the informed consent form before deciding whether to participate.",
      },
      { title: "Take part in the study", text: "If you meet the study requirements and choose to participate, you will follow the schedule and complete the procedures described for that study." },
    ],
  },

  "home.partners": {
    kicker: "Our partners",
    title: "Our Partners",
    text: "",
    items: [], // { name, logo }: logos show in black and white; the section stays hidden until a logo is added
  },

  "home.testimonials": {
    kicker: "From our participants",
    title: "Hear From Our Participants",
    text: "People who take part in clinical research have different experiences. Here are a few comments participants have shared about their time at Novum.",
  },

  "home.faq": {
    kicker: "FAQs",
    title: "Frequently Asked Questions",
    text: "Have questions about taking part in a clinical trial? Here are answers to some common questions. For study-specific information, contact our Las Vegas recruitment team.",
    homeCount: 5,
    allLabel: "See all FAQs",
  },

  "home.cta": {
    kicker: "Stay in the loop",
    title: "Stay in the Loop on\nUpcoming Studies",
    text: "Want to hear about upcoming clinical research opportunities at our Las Vegas clinic? Sign up to receive updates about new studies.",
  },

  "home.contact": {
    kicker: "Questions?",
    title: "Have More Questions About\nParticipating in a Clinical Trial?",
    text: "Our Las Vegas recruitment team can help you understand current study opportunities, eligibility requirements and what to expect before you decide.",
    ctaLabel: "Contact Our Recruitment Team",
  },

  studiesPage: {
    kicker: "Novum Las Vegas",
    title: "Clinical Research Studies\nin Las Vegas",
    text: "Explore current clinical research opportunities at Novum in Las Vegas. Each study has specific eligibility requirements, visit schedules and participation details. Select a study to learn more and see whether you may qualify.",
    emptyText: "There are no studies in this list right now. Sign up and we'll contact you when a suitable study opens.",
    loopTitle: "Stay in the Loop on New Studies",
    loopText: "Want to hear when new studies become available in Las Vegas? Sign up to receive study updates.",
    contactTitle: "Contact the Novum Las Vegas Recruitment Team",
    contactCta: "Contact Our Recruitment Team",
  },

  processPage: {
    kicker: "Understanding the process",
    title: "Understand Each Step\nBefore You Participate",
    text: "Every study is different. Our team will explain the study requirements, procedures and schedule so you can make an informed decision about participating.",
    studiesCta: "View Current Studies",
    packingTitle: "Before you arrive",
    packingText: "Staying at the clinic? See what to bring and what to leave at home.",
    packingCta: "View the packing list",
  },

  faqPage: {
    kicker: "FAQ",
    title: "Frequently Asked Questions",
    text: "Have questions about taking part in a clinical trial? Here are answers to some common questions.",
    videoTitle: "Curious how these studies are conducted?",
    videoText: "",
    videoUrl: "https://player.vimeo.com/video/703868930?dnt=1",
  },

  contactPage: {
    kicker: "Contact",
    title: "Contact Us",
    text: "Our Las Vegas recruitment team can help you understand current study opportunities, eligibility requirements and what to expect before you decide.",
  },

  collaborate: {
    kicker: "Partner with Novum",
    title: "Collaborate with Novum",
    text: "Medical clinics, businesses, academic institutions and government agencies can collaborate with Novum: send referrals and receive rewards.",
    incentivesTitle: "Incentives",
    incentives: [
      { text: "Cash compensation for referred participants." },
      { text: "Opportunity for your physicians to gain experience within medical research." },
      { text: "Increase the volume of patients in your clinic." },
    ],
    formTitle: "Work with Novum",
    formText: "If you wish to work with Novum, fill in the form below and we will reach out to you to discuss our future collaboration.",
    businessTypes: "Medical\nCommercial\nAcademic\nGovernment Agency",
    successText: "Thank you for contacting Novum! We will reach out to you within 3 business days. We look forward to working with you!",
  },
}

// Keys whose existing values keep their lists (FAQ answers, testimonials) and only take the new header fields.
export const MERGE_KEYS = ["home.faq", "home.testimonials", "site", "forms"]

/** Study details from the client's Las Vegas listing (24 Nov 2026), by slug. */
export const studyUpdates = {
  "postmenopausal-data-collection-12500001": {
    criteria: ["Healthy females aged 45–65", "BMI 18–35", "Non-nicotine", "Willing to have one blood draw"],
    notes: "Free health screening and mammogram at no cost",
    drug_type: "No Medication",
  },
  "12641901-group6": {
    title: "12641901 Group6",
    criteria: ["Healthy postmenopausal females aged 40–75", "Non-smoker (nicotine/tobacco)", "Maximum weight 198 lb"],
    notes: "Additional $500 referral incentive for friends or family; mammogram and health screening at no cost",
    drug_type: "Patch",
  },
  "12641901-group5": {
    title: "12641901 Group5",
    criteria: ["Healthy postmenopausal females aged 40–75", "Non-smoker (nicotine/tobacco)", "Maximum weight 198 lb"],
    notes: "Additional $500 referral incentive for friends or family; mammogram and health screening at no cost",
    drug_type: "Patch",
  },
}

/** Merge the update into a content object (used for fresh installs). */
export function applyContentV2(content) {
  for (const [k, v] of Object.entries(contentV2)) content[k] = MERGE_KEYS.includes(k) ? { ...(content[k] || {}), ...v } : v
  content.settings = { ...content.settings, bizDevEmails: content.settings?.bizDevEmails || "" }
  content.settings.contentVersion = CONTENT_VERSION
  // The FAQ answer that pointed at the old location page now points at the Contact page.
  const faq = content["home.faq"]?.items?.find((x) => x.q === "How do I get started?")
  if (faq) faq.a = "You can either call us directly at one of the numbers listed on the Contact page or simply register on this website and one of our recruiters will contact you."
  return content
}
