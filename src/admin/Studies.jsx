import { useEffect, useState } from "react"
import { api } from "../lib/api.js"
import { AutoTextarea, Badge, Confirm, Drawer, Empty, Field, ImageInput, PageHead, useToast } from "./kit.jsx"

const today = () => new Date().toISOString().slice(0, 10)
const isLive = (s) => s.status === "active" && (s.ongoing || !s.end_date || s.end_date >= today())

/* ================================================================ studies */

const BLANK_STUDY = {
  title: "", slug: "", location_id: "", start_date: "", end_date: "", ongoing: false, compensation: "", criteria: "", study_type: "",
  drug_type: "", screening_dates: "", duration: "", return_visits: "", limited: false, status: "active", sort: 0, image: "",
}

export function Studies() {
  const [rows, setRows] = useState(null)
  const [locations, setLocations] = useState([])
  const [edit, setEdit] = useState(null)
  const [show, setShow] = useState("live")
  const toast = useToast()
  const load = () => api("/api/admin/studies").then(setRows).catch((e) => toast(e.message, "err"))
  useEffect(() => {
    load()
    api("/api/admin/locations").then(setLocations).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const list = (rows || []).filter((s) => (show === "live" ? isLive(s) : show === "past" ? !isLive(s) : true))
  const open = (s) =>
    setEdit({ ...s, criteria: (s.criteria || []).join("\n"), return_visits: (s.return_visits || []).join("\n"), location_id: s.location_id || "" })

  return (
    <div className="page">
      <PageHead title="Studies" sub="Studies shown on the home page, location pages and their own detail pages. Expired studies hide automatically after their end date.">
        <div className="seg">
          {[
            ["live", "On the website"],
            ["past", "Expired / closed"],
            ["all", "All"],
          ].map(([k, l]) => (
            <button key={k} className={show === k ? "is-on" : ""} onClick={() => setShow(k)}>
              {l}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setEdit({ ...BLANK_STUDY, location_id: locations[0]?.id || "" })}>
          + New study
        </button>
      </PageHead>
      <div className="panel is-flush">
        {!rows ? (
          <div className="skel-rows" />
        ) : !list.length ? (
          <Empty title="No studies here" />
        ) : (
          <div className="table-wrap">
            <table className="tbl is-click">
              <thead>
                <tr>
                  <th>Study</th>
                  <th>Location</th>
                  <th>Dates</th>
                  <th>Compensation</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} onClick={() => open(s)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && open(s)}>
                    <td>
                      <b>{s.title}</b>
                      <div className="muted mono">/study/{s.slug}</div>
                    </td>
                    <td>{s.location_name || "—"}</td>
                    <td className="nowrap">{s.ongoing ? "Ongoing" : `${s.start_date || "?"} → ${s.end_date || "?"}`}</td>
                    <td>{s.compensation}</td>
                    <td>{[s.study_type, s.drug_type].filter(Boolean).join(" · ")}</td>
                    <td>
                      {isLive(s) ? <Badge tone="good">live</Badge> : <Badge>{s.status === "active" ? "expired" : s.status}</Badge>}
                      {s.limited && <Badge tone="warn">limited</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {edit && <EditStudy study={edit} locations={locations} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), load())} />}
    </div>
  )
}

function EditStudy({ study, locations, onClose, onSaved }) {
  const [v, setV] = useState(study)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }))
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api(study.id ? `/api/admin/studies/${study.id}` : "/api/admin/studies", { method: study.id ? "PUT" : "POST", body: v })
      toast("Study saved")
      onSaved()
    } catch (err) {
      toast(err.message, "err")
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    await api(`/api/admin/studies/${study.id}`, { method: "DELETE" })
    toast("Study deleted")
    onSaved()
  }
  return (
    <Drawer
      wide
      title={study.id ? study.title : "New study"}
      onClose={onClose}
      footer={
        <>
          {study.id && <Confirm label="Delete" onConfirm={remove} />}
          {study.id && (
            <a className="btn btn-sm" href={`/study/${study.slug}`} target="_blank" rel="noreferrer">
              View page ↗
            </a>
          )}
          <span className="grow" />
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-sm btn-primary" form="study-form" disabled={busy}>
            {busy ? "Saving…" : "Save study"}
          </button>
        </>
      }
    >
      <form id="study-form" className="form-grid" onSubmit={save}>
        <Field label="Study name / number" wide>
          <input value={v.title} onChange={set("title")} required placeholder="e.g. 12641901 Group 6" />
        </Field>
        <Field label="URL slug" help="Leave empty to create it from the name.">
          <input value={v.slug} onChange={set("slug")} className="mono" />
        </Field>
        <Field label="Location">
          <select value={v.location_id} onChange={set("location_id")}>
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Compensation">
          <input value={v.compensation} onChange={set("compensation")} placeholder="$2,700" />
        </Field>
        <Field label="Status" help="Draft and closed studies are hidden from the website.">
          <select value={v.status} onChange={set("status")}>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
          </select>
        </Field>
        <label className="check">
          <input type="checkbox" checked={!!v.ongoing} onChange={set("ongoing")} /> Ongoing (no fixed dates)
        </label>
        <label className="check">
          <input type="checkbox" checked={!!v.limited} onChange={set("limited")} /> Show “Limited appointments”
        </label>
        {!v.ongoing && (
          <>
            <Field label="Start date">
              <input type="date" value={v.start_date} onChange={set("start_date")} />
            </Field>
            <Field label="End date" help="The study hides itself after this date.">
              <input type="date" value={v.end_date} onChange={set("end_date")} />
            </Field>
          </>
        )}
        <Field label="Study type">
          <input value={v.study_type} onChange={set("study_type")} placeholder="Outpatient / Inpatient / PK…" list="study-types" />
          <datalist id="study-types">
            <option>Outpatient</option>
            <option>Inpatient</option>
            <option>Topical / Skin</option>
            <option>PK-Bioequivalence</option>
            <option>Data collection</option>
          </datalist>
        </Field>
        <Field label="Drug type">
          <input value={v.drug_type} onChange={set("drug_type")} placeholder="Patch, tablet, no medication…" />
        </Field>
        <Field label="Duration">
          <input value={v.duration} onChange={set("duration")} placeholder="9 visits" />
        </Field>
        <Field label="Display order" help="Lower numbers show first.">
          <input type="number" value={v.sort} onChange={set("sort")} />
        </Field>
        <Field label="Additional information" help="Shown highlighted on the study card and page, e.g. referral incentive or free mammogram." wide>
          <AutoTextarea value={v.notes || ""} onChange={set("notes")} />
        </Field>
        <Field label="Card photo" help="Optional. Shown at the top of the study card and page. Leave empty to use a matching stock photo." wide>
          <ImageInput value={v.image || ""} onChange={(x) => setV((s) => ({ ...s, image: x }))} />
        </Field>
        <Field label="Eligibility (basic criteria)" help="One per line." wide>
          <AutoTextarea value={v.criteria} onChange={set("criteria")} />
        </Field>
        <Field label="Screening date(s)" help="Separate dates with commas, e.g. Thu 12/10, Mon 12/14. Dates written like this show as calendar tiles on the study page." wide>
          <AutoTextarea value={v.screening_dates} onChange={set("screening_dates")} />
        </Field>
        <Field label="Return visit(s)" help="One per line, e.g. Period 1: Jan 13" wide>
          <AutoTextarea value={v.return_visits} onChange={set("return_visits")} />
        </Field>
      </form>
    </Drawer>
  )
}

/* ============================================================== locations */

const BLANK_LOC = { name: "", slug: "", address: "", map_url: "", phone_recruit: "", phone_tollfree: "", email: "", transit_url: "", video_url: "", image: "", active: 1, sort: 0 }

export function Locations() {
  const [rows, setRows] = useState(null)
  const [edit, setEdit] = useState(null)
  const toast = useToast()
  const load = () => api("/api/admin/locations").then(setRows).catch((e) => toast(e.message, "err"))
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="page">
      <PageHead title="Locations" sub="Clinic locations. They appear in the header, footer, forms and on their own page.">
        <button className="btn btn-primary btn-sm" onClick={() => setEdit({ ...BLANK_LOC })}>
          + New location
        </button>
      </PageHead>
      <div className="panel is-flush">
        {!rows ? (
          <div className="skel-rows" />
        ) : (
          <div className="table-wrap">
            <table className="tbl is-click">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Address</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} onClick={() => setEdit(l)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setEdit(l)}>
                    <td>
                      <b>{l.name}</b>
                      <div className="muted mono">/location/{l.slug}</div>
                    </td>
                    <td>{l.address}</td>
                    <td>{l.phone_recruit}</td>
                    <td>{l.email}</td>
                    <td>{l.active ? <Badge tone="good">live</Badge> : <Badge>hidden</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {edit && <EditLocation loc={edit} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), load())} />}
    </div>
  )
}

function EditLocation({ loc, onClose, onSaved }) {
  const [v, setV] = useState(loc)
  const toast = useToast()
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? (e.target.checked ? 1 : 0) : e.target.value }))
  const save = async (e) => {
    e.preventDefault()
    try {
      await api(loc.id ? `/api/admin/locations/${loc.id}` : "/api/admin/locations", { method: loc.id ? "PUT" : "POST", body: v })
      toast("Location saved")
      onSaved()
    } catch (err) {
      toast(err.message, "err")
    }
  }
  const remove = async () => {
    await api(`/api/admin/locations/${loc.id}`, { method: "DELETE" })
    toast("Location deleted")
    onSaved()
  }
  const fields = [
    ["name", "Name"],
    ["slug", "URL slug"],
    ["address", "Address"],
    ["map_url", "Google Maps link"],
    ["phone_recruit", "Volunteer recruiting phone"],
    ["phone_tollfree", "Toll-free phone"],
    ["email", "Email"],
    ["transit_url", "Mass transit link"],
    ["video_url", "Video embed URL"],
  ]
  return (
    <Drawer
      title={loc.id ? loc.name : "New location"}
      onClose={onClose}
      footer={
        <>
          {loc.id && <Confirm label="Delete" onConfirm={remove} />}
          <span className="grow" />
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-sm btn-primary" form="loc-form">
            Save
          </button>
        </>
      }
    >
      <form id="loc-form" className="form-grid" onSubmit={save}>
        {fields.map(([k, l]) => (
          <Field key={k} label={l} wide={["address", "map_url", "transit_url", "video_url"].includes(k)}>
            <input value={v[k] || ""} onChange={set(k)} required={k === "name"} className={k === "slug" ? "mono" : ""} />
          </Field>
        ))}
        <Field label="Banner photo" wide>
          <ImageInput value={v.image} onChange={(x) => setV((s) => ({ ...s, image: x }))} />
        </Field>
        <label className="check is-wide">
          <input type="checkbox" checked={!!Number(v.active)} onChange={set("active")} /> Show on website
        </label>
      </form>
    </Drawer>
  )
}
