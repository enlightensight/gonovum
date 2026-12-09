# GoNovum: Revamp + Referral Tracking
## Pre-build review: findings and questions for Novum

---

## 1. What we found on the current site

- **Platform:** WordPress with Gravity Forms. It isn't really a two-page site. It has **7 page templates** plus about **120 "Study" posts** (most have expired):
  Home · Learn More · Packing List · Eligibility Form · E-Survey · Thank You · Location (Las Vegas) · Study detail pages
- **3 forms:**
  1. **Home / study sign-up form.** Its "How did you hear about us?" field is a free-text box (internally `input_10`).
  2. **Eligibility survey.** It has its own source question, "What brought you to this form?", with 10 tick-box options including "Referral / Word of Mouth" and "Flyer / Business Card".
  3. **Footer newsletter form** (email + city).
- **Visitor flow:** Home form → Thank You page → "Fill out full survey" → Eligibility survey. A referral value would need to carry across all of these steps.
- **Analytics:** Google Tag Manager plus old Universal Analytics. Google shut Universal Analytics down in 2024, so it no longer collects data.
- **Out-of-date content:** testimonials name Toronto and Fargo, but only Las Vegas is listed. The payout stats (4.7M US / 5.7M Canada) differ from novumprs.com ("$6.6M last year"). The FAQ says "over 40 years", while the brand now says "over fifty years / since 1972".
- **Logo:** we only have a 215×46 px version, which is too small for a redesign or for print QR materials.

## 2. Feasibility summary

| Item | Feasible? | Notes |
|---|---|---|
| **Basic referral setup** | Yes, low risk | Read `?referral=` from the URL, prefill "How did you hear about us?", and store a hidden locked copy. Remember it in a cookie so it survives page changes and the survey step. It could go live on the **current** WordPress site before the revamp. |
| **Advanced referral setup** | Yes | Admin dashboard with referral-site management, QR generation (PNG/SVG/print PDF), submissions by source, charts, date filters, CSV/PDF export, and shareable or emailed reports per site. |
| **Website revamp** | Yes | New design based on the Novum brand and logo colours, an admin CMS for text, images, studies, FAQs, testimonials and locations, and moving the current content across. |

**Rough effort (for internal pricing; to be refined after the call):**
- Basic referral: **1–2 days**
- Advanced referral (on top of Basic): **3–4 weeks**
- Revamp + CMS: **4–6 weeks**, which can run alongside the Advanced work
- Overall, if everything is ordered: **about 6–8 weeks**, plus the client's review and content turnaround time

---

## 3. Questions for the client

### A. Platform, hosting & access (decide these first)
1. **Rebuild on WordPress or move to a new custom platform?**
   - Staying on WordPress keeps the existing admin, Gravity Forms entries and any integrations already connected.
   - A custom build gives one modern admin panel for the website CMS, submissions and referral dashboard.
   - Which does Novum prefer? Does Novum IT have a hosting standard?
2. **Where do form submissions go today?** Email only (which addresses?), or are they pushed into a recruitment database or CRM? Earlier FAQ copy says "you will be added to our participant database". If so, which system (for example Clinical Conductor, RealTime, Salesforce or HubSpot), and does it have an API?
3. Can you give us **WordPress admin access**, plus **hosting/server and DNS access** for gonovum.com? Who hosts it today?
4. **Past submissions:** should we migrate existing form entries and/or the old study posts, or only the currently active studies?
5. Who will maintain the site after launch: Novum staff, or us on a support retainer?

### B. Referral tracking: Basic
6. **URL format:** is `?referral=MedicalOffice1` final? Should we also accept common variants (`ref`, `source`) and standard `utm_` tags?
7. **Readable value:** should the visible field show the raw code (`MedicalOffice1`) or a friendly name ("Desert Springs Family Clinic")? Friendly names need a lookup list, which is part of Advanced.
8. **Editable or locked?** If the visitor clears or changes the prefilled field, we keep the original in the hidden field. Please confirm the visible field should stay editable.
9. **How long should a referral be remembered?** For example, someone scans today and submits 5 days later. 30 days is a typical default.
   - If a visitor arrives from two different sources, should the **first** or the **last** one get the credit?
10. **Which forms get the referral?**
    - The main sign-up form (home and study pages)
    - The eligibility survey
    - The newsletter form
    - In the survey, should "Referral / Word of Mouth" be ticked automatically when a referral is present?
11. **Unknown or misspelled codes** (for example a hand-typed URL): store them as they are, or flag them as "Unknown"?
12. Should the referral also be included in **notification emails** and in any CRM export?

### C. Referral tracking: Advanced
13. **Who uses the dashboard?** How many admin users? Do you need roles (for example Admin vs Recruiter view-only)? Do you need per-location access if more clinics are added?
14. **Referral site details to capture:** name, type (clinic, pharmacy, college…), address, contact person, contact email, linked Novum location, active/inactive. Anything else?
15. **QR codes:**
    - Plain QR only, or a branded QR with the Novum logo?
    - Should we also produce a **print-ready poster/flyer** (for example A4/Letter with a call to action) for each site?
    - What file formats do you need?
16. **What to track:**
    - **QR scans / page visits** as well as form submissions? That gives a conversion rate per site.
    - Do you also want **downstream outcomes** (screened / enrolled / completed)? That needs data back from your recruitment system (see question 2).
17. **Reports to referring sites (privacy):**
    - We recommend referring sites only see **aggregate counts** (for example "14 sign-ups in October"), never names or contact details, because this is health-related personal data. Please confirm.
    - How should reports be shared: PDF download, a secure link, or **automatic monthly email** to the site contact?
    - What date ranges do you need?
18. **Charts:** besides bar charts by source, do you want trends over time (weekly/monthly), comparisons between locations, and a top/bottom performers list?
19. **Exports:** CSV/Excel of submissions filtered by referral source and date?
20. **Duplicates and spam:** should repeat submissions from the same email or phone count once? Is adding CAPTCHA or spam protection OK?

### D. Website revamp: design & content
21. **"In line with the updated Novum website":** is that the **current novumprs.com**, or is a new Novum site being designed now? If new, please share the link, Figma/design files and its launch date.
22. **Brand assets:** please send the **logo as vector** (SVG/AI/EPS), brand guidelines (fonts, colour codes), and any approved photography.
23. **Imagery:** reuse the current photos, buy stock photos, or will Novum supply its own clinic and staff photography?
24. **Copy:** keep the existing text as it is, or should we refresh it (headlines, FAQs, calls to action)? Who approves copy, and is medical/legal/IRB review needed for recruitment wording?
25. **Updated facts:** please confirm the current payout figures, years in operation, number of studies, and which testimonials can still be used (Toronto and Fargo are not listed as locations).
26. **Locations:** is Las Vegas the only active clinic? Are more US/Canada locations planned? This decides whether we build a multi-location setup.
27. **Pages:** keep all current pages (Home, Learn More, Packing List, Eligibility, Survey, Thank You, Location, Study pages)? Are any new pages needed (for example About, Contact, Refer-a-Friend, Careers link)?
28. **Language:** English only, or **Spanish** as well? Las Vegas has a large Spanish-speaking population.
29. **Refer-a-friend:** studies mention "Refer friends or family to earn an additional $500". Should that be a feature too (for example a personal referral link), or stay as text only?

### E. CMS (admin panel)
30. Which items must Novum staff be able to edit themselves? Our default list:
    - Page text and images
    - Hero banners
    - Stats
    - FAQs
    - Testimonials
    - Studies (add, edit, expire)
    - Locations and contact details
    - Packing list
    - Footer and social links
31. Do staff need to **edit form fields** (add/remove questions or dropdown options) themselves, or will those be set by us? A form builder in the admin adds scope.
32. Should **studies expire automatically** after their end date? Should staff be able to mark a study as **"Limited appointments"** or **"Full"**?

### F. Compliance, analytics & legal
33. **Privacy/compliance:** any HIPAA, state privacy law (for example Nevada), or Lambda/Novum IT security requirements? Is US-based hosting required? How long should submission data be retained?
34. **Consent text:** is the current SMS/phone consent wording still approved, or does Legal have updated TCPA wording?
35. **Analytics:** please give access to the GTM container (GTM-W5P8QBD) and GA4, if it exists. Should we set up GA4 and conversion tracking, plus Meta/Google Ads pixels for recruitment campaigns?
36. **Cookie banner and privacy policy:** keep linking to novumprs.com/privacy-policy, or create a GoNovum-specific one?
37. **Accessibility:** is WCAG 2.1 AA compliance required?

### G. Commercial
38. **Target launch date:** does the Basic referral setup need to go live **before** the revamp (for example for a campaign starting soon)?
39. Billing entity confirmed as **Novum Pharmaceutical Research Services**, quoted in **USD**. Please share the billing address, PO process and payment terms.
40. Do you need an ongoing **support/maintenance** plan (hosting, updates, study postings) quoted separately?

---

## 4. What we need from Novum to start
- [ ] WordPress admin access, plus hosting and DNS access
- [ ] Logo in vector format and brand guidelines
- [ ] Link or design files for the "updated Novum website"
- [ ] Where form submissions go today (email recipients or CRM)
- [ ] Decision on Basic only vs Basic + Advanced
- [ ] Approved copy and stats, or approval for us to refresh them
- [ ] First list of referral sites (name, contact) for the QR pilot
