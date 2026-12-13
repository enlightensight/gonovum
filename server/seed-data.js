// Initial website content, taken from the current gonovum.com (scraped 30 Nov 2026).
// Long text uses a small markdown subset: blank line = new paragraph, "- " = bullet, "### " = sub-heading, **bold**.

import { applyContentV2, studyUpdates } from "./content-v2.js"
import { applyContentV3, applyContentV4, applyContentV5, applyHomeDocAlignment } from "./content-v3.js"

export const content = {
  settings: {
    publicBaseUrl: "https://www.gonovum.com",
    referralParam: "referral",
    referralDays: 30,
    notifyEmails: "RecruitLV@novumprs.com",
  },

  site: {
    siteName: "GoNovum",
    tagline: "Clinical research volunteers since 1972",
    phoneRecruit: "702.435.3902",
    phoneTollFree: "1.866.668.8659",
    email: "RecruitLV@novumprs.com",
    mainSiteUrl: "https://www.novumprs.com/",
    privacyUrl: "https://www.novumprs.com/privacy-policy/",
    facebook: "https://www.facebook.com/GoNovumLasVegas/",
    instagram: "https://www.instagram.com/novumPRS/",
    linkedin: "https://www.linkedin.com/company/novum-pharmaceutical-research-services/",
    announcement: "",
    announcementLink: "/location/las-vegas",
    footerText:
      "Novum Pharmaceutical Research Services is a full-service CRO conducting the clinical trials required before a drug goes to market.",
    consentText:
      "By submitting this form you are consenting to give Novum permission to contact you by phone, email or text message. Message and data rates may apply.",
  },

  "home.hero": {
    kicker: "Since 1972",
    title: "Help bring tomorrow's\nmedicine to market.",
    subtitle:
      "Novum conducts the clinical trials required before a drug goes to market. Join a paid research study in Las Vegas, with free health screening, meals and a team that looks after you.",
    image: "/images/stock/hero-consult.jpg",
    primaryLabel: "See open studies",
    secondaryLabel: "How it works",
    floatTitle: "New study open",
    floatText: "Healthy postmenopausal females aged 40–75 · Patch",
    floatValue: "$2,700",
    ticks: [{ text: "Free health screening" }, { text: "Meals provided" }, { text: "Paid for your time" }],
  },

  "home.stats": {
    kicker: "Paid to participants",
    title: "Real compensation for\nreal contribution.",
    items: [
      { value: "4.7", prefix: "$", suffix: "M", label: "Paid to participants in the US" },
      { value: "5.7", prefix: "$", suffix: "M", label: "Paid to participants in Canada" },
      { value: "3000", suffix: "+", label: "Studies completed" },
      { value: "300", suffix: "+", label: "Pharmaceutical partners" },
    ],
  },

  "home.expect": {
    kicker: "What to expect",
    title: "Your participation,\nstep by step.",
    text:
      "Clinical trials are essential in the development of new, often life-changing medicine and treatments. Our participants help contribute to these valuable medical advancements.",
    image: "/images/stock/smiling-couple.jpg",
    ctaLabel: "Learn more",
    steps: [
      { title: "Sign up", text: "Tell us a little about yourself online or by phone. You'll join our participant database." },
      { title: "Quick call", text: "A Novum recruiter calls with a few personal and general health questions." },
      { title: "Free screening", text: "If you meet the initial criteria, we invite you to our clinic for a free screening visit." },
      { title: "Take part & get paid", text: "Qualify, complete the study and receive compensation based on its length and complexity." },
    ],
  },

  "home.studies": {
    kicker: "Open studies",
    title: "Studies enrolling now.",
    text: "Compensation, dates and basic criteria for every study we are currently recruiting for.",
  },

  "home.testimonials": {
    kicker: "From our volunteers",
    title: "In their words.",
    items: [
      { quote: "Organized and professional. I enjoy doing studies at Novum.", name: "Toronto Volunteer" },
      { quote: "I did a 2-day study. All the staff were friendly and professional. The time went pretty fast.", name: "Las Vegas Volunteer" },
      { quote: "Kind, courteous & respectful staff make the inpatient stays as pleasant as they can be.", name: "Fargo Volunteer" },
    ],
  },

  "home.faq": {
    kicker: "FAQs",
    title: "All you need to know.",
    text: "Here are the answers to the most common questions about our research studies. If you need to know more, call the location near you.",
    items: [
      {
        q: "What is Novum?",
        a: "Novum is a Contract Research Organization (CRO) that provides research services to the worldwide pharmaceutical industry. For over 40 years, Novum has been considered one of the world's leaders in the conduct of clinical trials. Novum has completed over 3,000 studies for more than 300 pharmaceutical companies.",
      },
      {
        q: "What types of studies do you conduct?",
        a: "We conduct three main types of studies: Outpatient, Topical/Skin and PK-Bioequivalence. [Other study types may be conducted and vary by location.] These studies can be as brief as two days or may last as long as three to six weeks. Some may require overnight stays and blood draws and others will not.\n\n### Outpatient Studies\nThese types of studies typically test transdermal (e.g. patch) products that are applied directly to the skin. Transdermal products may cause skin irritation (e.g. redness, swelling, itching or burning). The patch itself may also cause skin irritation. Skin irritation studies are used to test the degree of irritation caused by these products and are normally conducted on an outpatient basis. Participants in outpatient studies do not stay overnight with Novum. These studies usually last between three to six weeks, and participants come to Novum on prescheduled visit days and times for study assessments. Each scheduled visit usually lasts about one hour and usually does not require blood collections.\n\n### Topical/Skin Studies\nThese types of studies test topical (applied to the skin surface) corticosteroids (e.g. hydrocortisone). Corticosteroid products cause blanching (whitening) of the microvasculature (very small blood vessels) of the skin. This blanching response is thought to be related to the amount of drug entering the skin. Participants in these studies will have test drug products (e.g., lotions, ointments, creams or tapes) applied to their forearms for specific amounts of time and then the products will be removed. The blanching responses will be measured using a device called a chromameter (color measurement) at regular intervals during the study. Participants will usually stay at Novum one overnight during these studies, and they do not normally require any blood collections.\n\n### PK-Bioequivalence Studies\nThese types of studies typically compare two drug products, for example, a commercially available Brand product (e.g. Tylenol®) and a potential to-be-marketed generic product (e.g. acetaminophen). Pharmacokinetic (PK) studies are usually performed in which each of the drug products is administered in a cross-over design (each participant will receive each drug product separately over the course of the study) to volunteer participants who are in general good health. After receiving a drug product, blood samples are taken at regular intervals and then tested for the drug concentration. For these types of studies, participants will usually stay at Novum on two separate occasions for one or more overnights on each occasion. Sometimes, there may be return visits required for additional drug concentration blood collections after being released from the clinic.",
      },
      {
        q: "What kinds of drugs do you test?",
        a: "We test newly developed medications as well as new formulations and generic equivalents of medications already on the market. These can either be prescription or over-the-counter medications and could include tablets, capsules, nasal sprays, patches, skin creams, etc.",
      },
      {
        q: "What is the procedure for participating in a study?",
        a: "After you've inquired by phone or through the website about being a study participant, you will be added to our participant database. A Novum recruiter will then contact you and ask you a few personal and general health questions. If you meet the criteria for one of our clinical studies, we will schedule your visit to the clinic for a screening appointment.\n\nIf you qualify for a clinical study after screening, we will contact you to let you know. Remember, your participation in any clinical research study is voluntary and you are free to withdraw at any time.\n\nIf you are participating in a study with overnight stays (inpatient study), you must be available to remain in the clinic for the entire period of the study. These studies vary in length. We have medical staff on site to ensure your safety and comfort during your entire stay. All meals, accommodations, entertainment and recreation facilities are provided to you at the clinic. If you are participating in a study that will require you to fast (not eat) for a short period of time during your stay, you will be informed when setting a screening appointment and reviewed again during the informed consent process in screening. You must remain in the clinic for the duration of the study and return for all scheduled appointments to complete the study and receive your final payment for participation.\n\nIf you are participating in a study without overnight stays (outpatient study), you will have scheduled return appointments based on the study needs. You must meet all scheduled return appointments to complete the study and receive your final payment for participation.",
      },
      {
        q: "What happens during the screening appointment?",
        a: "The screening visit will include meeting with a medical staff member who will explain to you the details about the clinical research study and any known side effects associated with the drug being tested. After you have had time to read through the study information and all of your questions have been answered, we will ask you to sign the Informed Consent Form for the study.\n\nA physical exam will be conducted at no cost to you to make sure you meet the study requirements. We will be checking:\n- Height, weight, temperature and blood pressure\n- Heart trace (electrocardiogram – EKG)\n- Blood and urine analysis, including a drug screen and pregnancy test; other tests may be done if required for the study.\n\nAll the information you provide during your screening visit will be kept strictly confidential. If any of the screening results require follow-up from a health care provider, a Novum staff member will call you. If you decide to have additional evaluations and/or treatment, these will be at your own expense.",
      },
      {
        q: "Do I have to have the particular condition that the drug is used to treat in order to participate in a study?",
        a: "No, in most of our studies we are testing for absorption of the drug and we require healthy participants.",
      },
      {
        q: "Will I be paid?",
        a: "Yes, our participants are compensated based upon the length and complexity of the study. If the study requires several visits you may be given a progress payment at the end of each visit. The bulk of the money will be paid at the end of the study.",
      },
      {
        q: "Do study participants stay overnight?",
        a: "Most of our studies involve an overnight stay. Some stays require only one night with us. Frequently, studies involve a number of overnight stays that extend over two or more visits. For example, you would arrive on a Friday evening and would leave on a Sunday morning for a total of two weekends.",
      },
      {
        q: "Will meals be provided during my stay?",
        a: "Yes. Novum will provide all meals to you that we get catered in from various local restaurants. This includes breakfast, lunch, dinner and an evening snack.",
      },
      {
        q: "What can I do during free time?",
        a: "You will have lots of time to do many different activities. Clinics have an assortment of items for you to enjoy, including televisions, board games, video game players and computers. [Activities may vary by location.] You can catch up on your reading, do homework or just play cards. Feel free to bring your personal tablet, laptop or smartphone to enjoy our high-speed Wi-Fi.",
      },
      {
        q: "Can I leave the facility after checking in?",
        a: "If you want to complete the study, once you are checked into a study you cannot leave to go to work or perform other outside activities. You can, of course, leave at any time but you will only be compensated for the time of the study you complete.",
      },
      {
        q: "I am a smoker; can I smoke during the study?",
        a: "Many of our studies are for non-tobacco users only. However, if tobacco use is allowed it will be limited to just a few special times each day and only in designated areas.",
      },
      {
        q: "Do I have to give blood?",
        a: "While many studies do require small blood samples to be taken, we also regularly have studies where no blood samples are required. Studies that require blood sampling may vary by location.",
      },
      {
        q: "How do I get started?",
        a: "You can either call us directly at one of the toll free numbers listed on the location page or simply register on this website and one of our recruiters will contact you.",
      },
    ],
  },

  "home.cta": {
    kicker: "Stay in the loop",
    title: "Think you might\nbe interested?",
    text: "Get an email when new studies open near you. No spam, unsubscribe any time.",
    image: "/images/stock/consult-office.jpg",
  },

  learnMore: {
    kicker: "Learn more",
    title: "What to expect from\nyour participation.",
    image: "/images/stock/clinicians-tablet.jpg",
    body:
      "Clinical trials are essential in the development of new, often life-changing medicine, and treatments. Our participants help contribute to these valuable medical advancements.\n\nAt Novum, safety and integrity guide our every action. We have built one of the strongest and most experienced medical and scientific teams in the industry to guide all aspects of our clinical trials.\n\nIf you meet the initial screening criteria, we will invite you to attend our facility for a screening visit. While there, we will provide you with a document which details the study you are interested in, and our screening staff will fully inform you of the study and answer any questions you may have.",
    formTitle: "Eligibility form",
    formText: "To determine if you may be eligible to participate in one of our clinical trials, complete our online screening survey.",
    videoTitle: "Curious how these studies are conducted?",
    videoText: "Watch this short video to learn about the stages of participating in a clinical trial.",
    videoUrl: "https://player.vimeo.com/video/703868930?dnt=1",
  },

  packingList: {
    kicker: "Before you arrive",
    title: "Your packing list.",
    intro:
      "Upon entry to the clinic, you will be provided with scrubs to wear. You will only be permitted to wear your undergarments underneath the scrubs. All other clothing and large bags will be stowed in an assigned locker.",
    allowed: [
      { title: "Required", items: "ID (government issued photo ID)\nLock (for locker)" },
      { title: "Clothing", items: "Change of undergarments\nSocks / shoes\nSlippers (with rubber soles)" },
      {
        title: "Toiletries",
        items:
          "Comb / brush\nToothbrush and toothpaste\nMouthwash (no alcohol)\nDeodorant\nShampoo / conditioner: not enriched with vitamins (e.g. no vitamin E), not medicated (e.g. no Head and Shoulders®)\nSoap / body wash / cleansers: not enriched with vitamins, not medicated (e.g. no acne cleansers), no alcohol\nLotions / creams: not enriched with vitamins, no tanning lotions or sunscreens, in original bottles or jars with an English label, not medicated\nVaseline\nFeminine products",
      },
      { title: "Electronics", items: "Handheld devices are welcome. All device cameras will be covered with security tape during clinic confinement." },
    ],
    notAllowed: [
      { title: "Medication", items: "Prescribed or over the counter\nAcne creams / cleansers\nVitamins and supplements\nNasal sprays\nEye drops (other than contact lens solution)\nAntacids, Tums®, Rolaids®\nCough and cold medications (cough drops)\nMuscle rubs\nPain killers, etc." },
      { title: "Natural products", items: "Herbal remedies\nLip balm (no LypSyl®, Blistex®)\nNatural products" },
      { title: "Alcohol & drugs", items: "Street drugs (e.g. marijuana, cocaine)\nAlcohol and alcohol-containing products: perfume, mouthwash, hair styling products, wine, beer, coolers etc." },
      { title: "Tobacco", items: "Cigarettes, cigars, lighters, matches\nRolling papers\nChewing tobacco\nVaping products" },
      { title: "Weapons", items: "Guns\nSharp objects (knives, scissors, knitting needles etc.)\nMetal objects (screwdriver, etc.)" },
      { title: "Other", items: "Personal food or drinks (gum, candies, water, mints, juice)\nPhotographic equipment (camera, video recorder etc.)\nPersonal pillows (including neck pillows), blankets or towels\nHats of any kind (baseball caps, toques, etc.)\nPornographic material of any kind" },
    ],
  },

  thankYou: {
    title: "Thank you for\nconsidering Novum!",
    text: "We've received your contact information and someone will reach out to you within the next business day.",
    surveyText: "Please complete the additional survey to help us learn which types of studies are best suited for you.",
    ctaLabel: "Fill out full survey",
  },

  forms: {
    signupTitle: "Want to participate in a study?",
    signupText: "Leave your details and a recruiter will call you within one business day.",
    hearPlaceholder: "Google, Facebook, Instagram, referral, flyer…",
    submitLabel: "Submit",
    newsletterSuccess: "Thanks! We'll email you when new studies open near you.",
    eligibilityTitle: "Eligibility form",
    eligibilitySources:
      "Referral / Word of Mouth\nGoogle Search\nGoogle Ads\nFacebook\nInstagram\nEmail\nText Message\nCollege / University\nFlyer / Business Card\nMessage Board / Flyer Post",
    referralSourceOption: "Referral / Word of Mouth",
  },
}

export const locations = [
  {
    slug: "las-vegas",
    name: "Las Vegas",
    address: "3760 Pecos McLeod, Las Vegas, NV 89121",
    map_url: "https://goo.gl/maps/ps8exsbqfi98k5dBA",
    phone_recruit: "702.435.3902",
    phone_tollfree: "1.866.668.8659",
    email: "RecruitLV@novumprs.com",
    transit_url:
      "https://moovitapp.com/las_vegas_nv-1182/poi/Novum%20Pharmaceutical/t/en?tll=36.12171_-115.1035&customerId=4908&ref=1&poiType=egsite",
    video_url: "https://player.vimeo.com/video/703868930?dnt=1",
    image: "/images/stock/las-vegas.jpg",
  },
]

const visits = ["Period 1: Jan 13", "Period 2: Jan 20", "Period 3: Jan 27", "Period 4: Feb 3", "Period 5: Feb 17", "Period 6: Feb 19", "Period 7: Feb 20", "Period 8: Feb 21", "Period 9: Feb 22"]
const pmCriteria = [
  "Healthy postmenopausal females 40–75 years old",
  "Non-smoker (nicotine / tobacco)",
  "Max weight allowed 198 lbs",
  "Refer friends or family to earn an additional $500",
  "Receive a mammogram and health screening at no cost to you",
]

export const studies = [
  {
    slug: "postmenopausal-data-collection-12500001",
    title: "Postmenopausal Data Collection 12500001",
    ongoing: 1,
    compensation: "$50",
    criteria: ["Healthy females ages 45–65", "BMI 18–35", "Non-nicotine", "OK with one blood draw", "Free health screening and a mammogram at no cost to you"],
    study_type: "Data collection",
    drug_type: "No medication",
    duration: "1 visit",
    return_visits: [],
  },
  {
    slug: "12641901-group6",
    title: "12641901 Group 6",
    start_date: "2027-01-13",
    end_date: "2027-02-22",
    compensation: "$2,700",
    criteria: pmCriteria,
    study_type: "Outpatient",
    drug_type: "Patch",
    screening_dates: "Thu 12/10, Mon 12/14, Tue 12/15, Wed 12/16, Thu 12/17, Mon 12/21, Tue 12/22, Wed 12/23, Mon 12/28, Tue 12/29, Wed 12/30, Mon 1/4, Tue 1/5, Wed 1/6, Thu 1/7",
    duration: "9 visits",
    return_visits: visits,
    limited: 1,
  },
  {
    slug: "12641901-group5",
    title: "12641901 Group 5",
    start_date: "2026-12-01",
    end_date: "2027-11-10",
    compensation: "$2,700",
    criteria: pmCriteria,
    study_type: "Outpatient",
    drug_type: "Patch",
    duration: "9 visits",
    return_visits: [],
  },
]

// Client content update (Dec 2026)
applyContentV2(content)
applyContentV3(content)
applyContentV4(content)
applyContentV5(content)
applyHomeDocAlignment(content)
for (const s of studies) Object.assign(s, studyUpdates[s.slug] || {})
