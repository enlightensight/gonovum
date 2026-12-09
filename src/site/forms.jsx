import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { api } from "../lib/api.js"
import { getReferral } from "../lib/referral.js"
import { useSite } from "./context.js"
import { Arrow, Icon } from "./ui.jsx"
import { T, useEdit } from "./edit.jsx"

/** The referral code saved in this browser, plus the clinic's display name when it is a known referral site. */
export function useReferral() {
  const editing = !!useEdit() // the admin's visual editor shows the forms empty
  const [ref, setRef] = useState(() => ({ code: editing ? null : getReferral(), name: null }))
  useEffect(() => {
    const code = editing ? null : getReferral()
    if (!code) return
    let live = true
    api(`/api/public/referral/${encodeURIComponent(code)}`)
      .then((r) => live && setRef({ code, name: r.name }))
      .catch(() => live && setRef({ code, name: null }))
    return () => {
      live = false
    }
  }, [editing])
  return ref
}

function Field({ label, error, children, className = "" }) {
  return (
    <label className={`field ${error ? "has-error" : ""} ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

const Honeypot = ({ value, onChange }) => (
  <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={value} onChange={(e) => onChange(e.target.value)} />
)

function useSubmit(form) {
  const [state, setState] = useState({ busy: false, error: "", errors: {} })
  const { pathname } = useLocation()
  const send = async (payload) => {
    setState({ busy: true, error: "", errors: {} })
    try {
      await api("/api/public/submit", { method: "POST", body: { form, page: pathname, referral_code: getReferral() || "", ...payload } })
      setState({ busy: false, error: "", errors: {} })
      return true
    } catch (e) {
      setState({ busy: false, error: e.message, errors: e.body?.errors || {} })
      return false
    }
  }
  return [state, send]
}

/* ------------------------------------------------------ main sign-up form */

export function SignupForm({ compact }) {
  const { content, locations } = useSite()
  const f = content.forms || {}
  const site = content.site || {}
  const referral = useReferral()
  const navigate = useNavigate()
  const [v, setV] = useState({ first_name: "", last_name: "", phone: "", phone_type: "", email: "", heard_about: "", website: "" })
  const [touchedHeard, setTouchedHeard] = useState(false)
  const [state, send] = useSubmit("signup")
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))

  // Prefill "How did you hear about us?" from the referral, unless the visitor already typed something.
  useEffect(() => {
    if (referral.code && !touchedHeard) setV((s) => ({ ...s, heard_about: referral.name || referral.code }))
  }, [referral.code, referral.name, touchedHeard])
  const submit = async (e) => {
    e.preventDefault()
    const { phone_type, website, ...rest } = v
    if (await send({ ...rest, location: locations[0]?.name || "", website, data: { phone_type } })) navigate("/thank-you")
  }
  const err = state.errors

  return (
    <form className={`card form ${compact ? "is-compact" : ""}`} onSubmit={submit} noValidate id="signup">
      <div className="form-head">
        <T k="forms" p="signupTitle" as="h3" />
        <T k="forms" p="signupText" as="p" multiline />
      </div>
      <div className="grid-2">
        <Field label="First name *" error={err.first_name}>
          <input value={v.first_name} onChange={set("first_name")} autoComplete="given-name" required />
        </Field>
        <Field label="Last name *" error={err.last_name}>
          <input value={v.last_name} onChange={set("last_name")} autoComplete="family-name" required />
        </Field>
      </div>
      <div className="grid-2 is-phone">
        <Field label="Phone number *" error={err.phone}>
          <input type="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" required />
        </Field>
        <Field label="Phone type">
          <select value={v.phone_type} onChange={set("phone_type")}>
            <option value="">Select</option>
            <option>Cell</option>
            <option>Home</option>
            <option>Work</option>
          </select>
        </Field>
      </div>
      <Field label="Email *" error={err.email}>
        <input type="email" value={v.email} onChange={set("email")} autoComplete="email" required />
      </Field>
      <Field label="How did you hear about us?">
        <input
          value={v.heard_about}
          placeholder={f.hearPlaceholder}
          onChange={(e) => {
            setTouchedHeard(true)
            set("heard_about")(e)
          }}
        />
      </Field>
      {/* Hidden copy of the referral code: kept even if the visitor edits the field above. */}
      <input type="hidden" name="referral_code" value={referral.code || ""} readOnly />
      <Honeypot value={v.website} onChange={(x) => setV((s) => ({ ...s, website: x }))} />
      {state.error && <div className="form-error" role="alert">{state.error}</div>}
      <button className="btn btn-primary btn-block" disabled={state.busy}>
        {state.busy ? "Sending…" : <T k="forms" p="submitLabel" fallback="Submit" />} {!state.busy && <Arrow />}
      </button>
      <p className="fine">
        <T k="site" p="consentText" multiline />{" "}
        {site.privacyUrl && (
          <a href={site.privacyUrl} target="_blank" rel="noreferrer">
            Privacy policy
          </a>
        )}
      </p>
    </form>
  )
}

/* ------------------------------------------------------ eligibility survey */

const YES_NO = ["Yes", "No"]
const BMI = ["Between 18.5 – 29.9", "Less than 18.5", "Over 30", "Don't know"]
const CONTACT = ["Phone", "Email", "Mobile text"]

function Choice({ name, options, value, onChange, multi }) {
  const toggle = (o) => (multi ? onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]) : onChange(o))
  return (
    <div className="choices" role={multi ? "group" : "radiogroup"}>
      {options.map((o) => {
        const on = multi ? value.includes(o) : value === o
        return (
          <label key={o} className={`choice ${on ? "is-on" : ""}`}>
            <input type={multi ? "checkbox" : "radio"} name={name} checked={on} onChange={() => toggle(o)} />
            <span className="choice-box">{Icon.check}</span>
            {o}
          </label>
        )
      })}
    </div>
  )
}

export function EligibilityForm() {
  const { content, locations } = useSite()
  const f = content.forms || {}
  const referral = useReferral()
  const sources = String(f.eligibilitySources || "").split("\n").map((s) => s.trim()).filter(Boolean)
  const clinic = locations[0]?.name || "our clinic"
  const [v, setV] = useState({ sources: [], age: "", meds: "", bmi: "", travel: "", contact: [], email: "", first_name: "", phone: "", website: "" })
  const [done, setDone] = useState(false)
  const [state, send] = useSubmit("eligibility")
  const set = (k) => (x) => setV((s) => ({ ...s, [k]: x?.target ? x.target.value : x }))

  useEffect(() => {
    const opt = f.referralSourceOption
    if (referral.code && opt && sources.includes(opt)) setV((s) => (s.sources.includes(opt) ? s : { ...s, sources: [...s.sources, opt] }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referral.code, f.referralSourceOption])

  const submit = async (e) => {
    e.preventDefault()
    const ok = await send({
      email: v.email,
      first_name: v.first_name,
      phone: v.phone,
      location: v.travel === "Yes" ? clinic : "",
      heard_about: [v.sources.join(", "), referral.code ? `Referral: ${referral.name || referral.code}` : ""].filter(Boolean).join(" · "),
      website: v.website,
      data: {
        "What brought you to this form?": v.sources,
        "18 or older?": v.age,
        "Daily medications?": v.meds,
        BMI: v.bmi,
        [`Willing to travel to ${clinic}?`]: v.travel,
        "Best way to reach you": v.contact,
      },
    })
    if (ok) setDone(true)
  }

  if (done)
    return (
      <div className="card form form-done">
        <span className="done-icon">{Icon.check}</span>
        <h3>Thank you!</h3>
        <p>Your answers are in. A Novum recruiter will be in touch about studies that suit you.</p>
      </div>
    )

  return (
    <form className="card form is-survey" onSubmit={submit} noValidate>
      <div className="form-head">
        <T k="forms" p="eligibilityTitle" as="h3" fallback="Eligibility form" />
      </div>
      <fieldset>
        <legend>What brought you to this form? Where did you see our advertisement?</legend>
        <Choice name="sources" multi options={sources} value={v.sources} onChange={set("sources")} />
      </fieldset>
      <div className="grid-2">
        <fieldset>
          <legend>Are you 18 years of age or older?</legend>
          <Choice name="age" options={YES_NO} value={v.age} onChange={set("age")} />
        </fieldset>
        <fieldset>
          <legend>Do you take daily medications?</legend>
          <Choice name="meds" options={YES_NO} value={v.meds} onChange={set("meds")} />
        </fieldset>
      </div>
      <fieldset>
        <legend>What is your BMI?</legend>
        <Choice name="bmi" options={BMI} value={v.bmi} onChange={set("bmi")} />
      </fieldset>
      <fieldset>
        <legend>Willing to travel to our clinic location in {clinic}?</legend>
        <Choice name="travel" options={YES_NO} value={v.travel} onChange={set("travel")} />
      </fieldset>
      <fieldset>
        <legend>What's the best way to reach you?</legend>
        <Choice name="contact" multi options={CONTACT} value={v.contact} onChange={set("contact")} />
      </fieldset>
      <div className="grid-3">
        <Field label="Best email address" error={state.errors.email}>
          <input type="email" value={v.email} onChange={set("email")} autoComplete="email" required />
        </Field>
        <Field label="First name">
          <input value={v.first_name} onChange={set("first_name")} autoComplete="given-name" />
        </Field>
        <Field label="Phone number">
          <input type="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" />
        </Field>
      </div>
      <input type="hidden" name="referral_code" value={referral.code || ""} readOnly />
      <Honeypot value={v.website} onChange={set("website")} />
      {state.error && <div className="form-error" role="alert">{state.error}</div>}
      <button className="btn btn-primary" disabled={state.busy}>
        {state.busy ? "Sending…" : "Submit my answers"} {!state.busy && <Arrow />}
      </button>
    </form>
  )
}

/* ------------------------------------------------------ newsletter */

export function NewsletterForm() {
  const { content } = useSite()
  const [v, setV] = useState({ email: "", website: "" })
  const [done, setDone] = useState(false)
  const [state, send] = useSubmit("newsletter")
  const submit = async (e) => {
    e.preventDefault()
    if (await send(v)) setDone(true)
  }
  if (done) return <div className="news-done">{Icon.check} {content.forms?.newsletterSuccess}</div>
  return (
    <form className="news" onSubmit={submit} noValidate>
      <input aria-label="Email" type="email" placeholder="Email address *" value={v.email} onChange={(e) => setV((s) => ({ ...s, email: e.target.value }))} autoComplete="email" className={state.errors.email ? "has-error" : ""} required />
      <Honeypot value={v.website} onChange={(x) => setV((s) => ({ ...s, website: x }))} />
      <button className="btn btn-sun" disabled={state.busy}>
        {state.busy ? "…" : "Submit"}
      </button>
      {state.error && <div className="news-error" role="alert">{Object.values(state.errors)[0] || state.error}</div>}
    </form>
  )
}

/* ------------------------------------------------------ collaborate (business referrals) */

export function CollaborateForm() {
  const { content } = useSite()
  const c = content.collaborate || {}
  const types = String(c.businessTypes || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean)
  const [v, setV] = useState({ business_type: "", business_name: "", email: "", phone: "", contact_name: "", website: "" })
  const [done, setDone] = useState(false)
  const [state, send] = useSubmit("collaborate")
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))
  const err = state.errors
  const submit = async (e) => {
    e.preventDefault()
    const ok = await send({
      first_name: v.contact_name,
      email: v.email,
      phone: v.phone,
      website: v.website,
      data: { business_type: v.business_type, business_name: v.business_name },
    })
    if (ok) setDone(true)
  }
  if (done)
    return (
      <div className="card form form-done" role="status">
        <span className="done-icon">{Icon.check}</span>
        <T k="collaborate" p="successText" as="p" multiline />
      </div>
    )
  return (
    <form className="card form" onSubmit={submit} noValidate>
      <fieldset>
        <legend>Type of business *</legend>
        <Choice name="business_type" options={types} value={v.business_type} onChange={(x) => setV((s) => ({ ...s, business_type: x }))} />
        {err.business_type && <span className="field-error">{err.business_type}</span>}
      </fieldset>
      <Field label="Name of business *" error={err.business_name}>
        <input value={v.business_name} onChange={set("business_name")} autoComplete="organization" required />
      </Field>
      <div className="grid-2">
        <Field label="Email *" error={err.email}>
          <input type="email" value={v.email} onChange={set("email")} autoComplete="email" required />
        </Field>
        <Field label="Phone *" error={err.phone}>
          <input type="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" required />
        </Field>
      </div>
      <Field label="Contact person's name *" error={err.first_name}>
        <input value={v.contact_name} onChange={set("contact_name")} autoComplete="name" required />
      </Field>
      <Honeypot value={v.website} onChange={(x) => setV((s) => ({ ...s, website: x }))} />
      {state.error && <div className="form-error" role="alert">{state.error}</div>}
      <button className="btn btn-primary btn-block" disabled={state.busy}>
        {state.busy ? "Sending…" : "Submit"} {!state.busy && <Arrow />}
      </button>
    </form>
  )
}
