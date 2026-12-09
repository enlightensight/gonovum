import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Link } from "react-router-dom"
import { api } from "../lib/api.js"
import { Badge, Confirm, Drawer, Empty, Field, PageHead, fmtDateTime, useToast } from "./kit.jsx"

const TYPES = ["Medical clinic", "Pharmacy", "College / university", "Community centre", "Gym / fitness", "Event", "Other"]
const BLANK = { name: "", code: "", type: "Medical clinic", contact_name: "", contact_email: "", phone: "", address: "", location_id: "", notes: "", active: 1 }
const toCode = (s) =>
  String(s || "")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("")
    .slice(0, 40)

export default function Referrals() {
  const [rows, setRows] = useState(null)
  const [locations, setLocations] = useState([])
  const [edit, setEdit] = useState(null)
  const [qr, setQr] = useState(null)
  const toast = useToast()
  const load = () => api("/api/admin/referrals").then(setRows).catch((e) => toast(e.message, "err"))
  useEffect(() => {
    load()
    api("/api/admin/locations").then(setLocations).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast("Link copied")
    } catch {
      toast("Couldn't copy. Select the link and copy it manually.", "err")
    }
  }

  return (
    <div className="page">
      <PageHead title="Referral sites & QR codes" sub="Each clinic or partner gets its own link and QR code. Anyone who scans it and submits a form is tagged with that site.">
        <button className="btn btn-primary btn-sm" onClick={() => setEdit({ ...BLANK })}>
          + New referral site
        </button>
      </PageHead>

      {!rows ? (
        <div className="skel-rows" />
      ) : !rows.length ? (
        <div className="panel">
          <Empty title="No referral sites yet" text="Create one for each clinic that will display a QR code, e.g. “Desert Springs Family Clinic”.">
            <button className="btn btn-primary btn-sm" onClick={() => setEdit({ ...BLANK })}>
              Create referral site
            </button>
          </Empty>
        </div>
      ) : (
        <div className="ref-grid">
          {rows.map((r) => (
            <article className={`ref-card ${r.active ? "" : "is-off"}`} key={r.id}>
              <header>
                <div>
                  <h3>{r.name}</h3>
                  <span className="muted">
                    {r.type}
                    {r.location_name ? ` · ${r.location_name}` : ""}
                  </span>
                </div>
                {!r.active && <Badge>inactive</Badge>}
              </header>
              <button className="ref-link" onClick={() => copy(r.url)} title="Copy link">
                <span className="mono">{r.url}</span>
                <em>Copy</em>
              </button>
              <div className="ref-stats">
                <div>
                  <b>{r.visits}</b>
                  <span>Scans / visits</span>
                </div>
                <div>
                  <b>{r.submissions}</b>
                  <span>Submissions</span>
                </div>
                <div>
                  <b>{r.visits ? `${Math.round((r.submissions / r.visits) * 100)}%` : "—"}</b>
                  <span>Conversion</span>
                </div>
              </div>
              <p className="ref-last muted">{r.last_submission ? `Last submission ${fmtDateTime(r.last_submission)}` : "No submissions yet"}</p>
              <footer>
                <button className="btn btn-sm btn-primary" onClick={() => setQr(r)}>
                  QR code
                </button>
                <Link className="btn btn-sm" to={`/admin/submissions?site=${r.id}`}>
                  Submissions
                </Link>
                <button className="btn btn-sm" onClick={() => setEdit({ ...r, location_id: r.location_id || "" })}>
                  Edit
                </button>
              </footer>
            </article>
          ))}
        </div>
      )}

      {edit && <EditSite site={edit} locations={locations} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), load())} />}
      {qr && <QrDrawer site={qr} onClose={() => setQr(null)} copy={copy} />}
    </div>
  )
}

function EditSite({ site, locations, onClose, onSaved }) {
  const [v, setV] = useState(site)
  const [codeTouched, setCodeTouched] = useState(!!site.id)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? (e.target.checked ? 1 : 0) : e.target.value }))
  const codeChanged = site.id && v.code !== site.code

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (site.id) await api(`/api/admin/referrals/${site.id}`, { method: "PUT", body: v })
      else await api("/api/admin/referrals", { method: "POST", body: v })
      toast(site.id ? "Referral site saved" : "Referral site created")
      onSaved()
    } catch (err) {
      toast(err.message, "err")
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    await api(`/api/admin/referrals/${site.id}`, { method: "DELETE" })
    toast("Referral site deleted. Its past submissions keep the code.")
    onSaved()
  }

  return (
    <Drawer
      title={site.id ? `Edit ${site.name}` : "New referral site"}
      onClose={onClose}
      footer={
        <>
          {site.id && <Confirm label="Delete" onConfirm={remove} />}
          <span className="grow" />
          <button className="btn btn-sm" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-sm btn-primary" form="ref-form" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <form id="ref-form" className="form-grid" onSubmit={save}>
        <Field label="Site name" wide>
          <input
            value={v.name}
            required
            onChange={(e) => {
              const name = e.target.value
              setV((s) => ({ ...s, name, code: codeTouched ? s.code : toCode(name) }))
            }}
            placeholder="e.g. Desert Springs Family Clinic"
          />
        </Field>
        <Field label="Referral code" help={codeChanged ? "⚠ Changing the code breaks QR codes that are already printed." : "Appears in the link: ?referral=CODE. Letters, numbers, - and _ only."} wide>
          <input
            value={v.code}
            required
            className="mono"
            onChange={(e) => {
              setCodeTouched(true)
              setV((s) => ({ ...s, code: e.target.value.replace(/[^A-Za-z0-9_.\-]/g, "") }))
            }}
          />
        </Field>
        <Field label="Type">
          <select value={v.type} onChange={set("type")}>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Novum location">
          <select value={v.location_id || ""} onChange={set("location_id")}>
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Contact person">
          <input value={v.contact_name} onChange={set("contact_name")} />
        </Field>
        <Field label="Contact email">
          <input type="email" value={v.contact_email} onChange={set("contact_email")} />
        </Field>
        <Field label="Phone">
          <input value={v.phone} onChange={set("phone")} />
        </Field>
        <Field label="Address">
          <input value={v.address} onChange={set("address")} />
        </Field>
        <Field label="Internal notes" wide>
          <textarea rows={3} value={v.notes} onChange={set("notes")} />
        </Field>
        <label className="check is-wide">
          <input type="checkbox" checked={!!Number(v.active)} onChange={set("active")} /> Active (inactive sites keep their history; the link still tags submissions)
        </label>
      </form>
    </Drawer>
  )
}

function QrDrawer({ site, onClose, copy }) {
  const [printing, setPrinting] = useState(false)
  const base = `/api/admin/referrals/${site.id}/qr`
  const localUrl = `${window.location.origin}/?referral=${encodeURIComponent(site.code)}`
  useEffect(() => {
    if (!printing) return
    const img = document.querySelector(".print-poster img.qr")
    const go = () => {
      window.print()
      setPrinting(false)
    }
    if (img?.complete) setTimeout(go, 50)
    else img?.addEventListener("load", go, { once: true })
  }, [printing])

  return (
    <Drawer title={`QR code · ${site.name}`} onClose={onClose}>
      <div className="qr-box">
        <img src={`${base}?format=svg`} alt={`QR code for ${site.name}`} />
      </div>
      <p className="qr-url mono">{site.url}</p>
      <div className="qr-actions">
        <a className="btn btn-sm btn-primary" href={`${base}?format=png&size=1500&download=1`}>
          Download PNG
        </a>
        <a className="btn btn-sm" href={`${base}?format=svg&download=1`}>
          Download SVG (print)
        </a>
        <button className="btn btn-sm" onClick={() => setPrinting(true)}>
          Print poster
        </button>
        <button className="btn btn-sm" onClick={() => copy(site.url)}>
          Copy link
        </button>
      </div>
      <div className="alert is-info">
        <b>Test it now:</b> open{" "}
        <a href={localUrl} target="_blank" rel="noreferrer" className="mono">
          {localUrl}
        </a>{" "}
        in a private window and submit the form. The submission appears under this site. The QR code itself points to the live domain set in Settings.
      </div>
      {printing &&
        createPortal(
          <div className="print-poster">
            <img src="/novum-logo-bold.svg" alt="Novum" className="pp-logo" />
            <h1>Interested in a paid clinical research study?</h1>
            <p>Scan to see open studies and sign up. Free health screening · compensation for your time.</p>
            <img className="qr" src={`${base}?format=svg`} alt="" />
            <p className="pp-url">{site.url.replace(/^https?:\/\//, "")}</p>
            <p className="pp-site">{site.name}</p>
          </div>,
          document.body,
        )}
    </Drawer>
  )
}
