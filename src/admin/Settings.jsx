import { useEffect, useState } from "react"
import { api } from "../lib/api.js"
import { Confirm, Field, PageHead, fmtDateTime, useToast } from "./kit.jsx"

export default function Settings({ user }) {
  return (
    <div className="page">
      <PageHead title="Settings & users" />
      <div className="two-col is-top">
        <TrackingSettings />
        <Password />
      </div>
      <Users me={user} />
    </div>
  )
}

function TrackingSettings() {
  const [v, setV] = useState(null)
  const toast = useToast()
  useEffect(() => {
    api("/api/admin/content").then((c) => setV(c.settings?.value || {}))
  }, [])
  if (!v) return <div className="panel" />
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))
  const save = async (e) => {
    e.preventDefault()
    try {
      await api("/api/admin/content/settings", { method: "PUT", body: { ...v, referralDays: Number(v.referralDays) || 30 } })
      toast("Settings saved")
    } catch (err) {
      toast(err.message, "err")
    }
  }
  return (
    <form className="panel" onSubmit={save}>
      <div className="panel-head">
        <div>
          <h2>Referral tracking</h2>
          <p>Controls the links inside every QR code.</p>
        </div>
      </div>
      <div className="form-grid">
        <Field label="Live website address" help="QR codes point here. Change it only if the domain changes, then re-download the QR codes." wide>
          <input value={v.publicBaseUrl || ""} onChange={set("publicBaseUrl")} />
        </Field>
        <Field label="URL parameter" help="Agreed format: ?referral=CODE">
          <input value={v.referralParam || ""} onChange={set("referralParam")} className="mono" />
        </Field>
        <Field label="Remember referral for (days)" help="If the visitor comes back within this time, their sign-up still counts for the clinic. The latest scan wins.">
          <input type="number" min="1" max="365" value={v.referralDays || 30} onChange={set("referralDays")} />
        </Field>
        <Field label="Notification emails" help="Saved for when email alerts are switched on (not sending in test mode)." wide>
          <input value={v.notifyEmails || ""} onChange={set("notifyEmails")} />
        </Field>
        <Field label="Business development emails" help="Where “Collaborate with Novum” enquiries should go (saved; email sending not switched on yet)." wide>
          <input value={v.bizDevEmails || ""} onChange={set("bizDevEmails")} />
        </Field>
      </div>
      <button className="btn btn-sm btn-primary">Save settings</button>
    </form>
  )
}

function Password() {
  const [v, setV] = useState({ current: "", next: "", again: "" })
  const toast = useToast()
  const save = async (e) => {
    e.preventDefault()
    if (v.next !== v.again) return toast("The new passwords don't match.", "err")
    try {
      await api("/api/admin/password", { method: "POST", body: v })
      setV({ current: "", next: "", again: "" })
      toast("Password changed")
    } catch (err) {
      toast(err.message, "err")
    }
  }
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))
  return (
    <form className="panel" onSubmit={save}>
      <div className="panel-head">
        <div>
          <h2>Change your password</h2>
          <p>At least 10 characters.</p>
        </div>
      </div>
      <div className="form-grid">
        <Field label="Current password" wide>
          <input type="password" value={v.current} onChange={set("current")} autoComplete="current-password" required />
        </Field>
        <Field label="New password">
          <input type="password" value={v.next} onChange={set("next")} autoComplete="new-password" required minLength={10} />
        </Field>
        <Field label="Repeat new password">
          <input type="password" value={v.again} onChange={set("again")} autoComplete="new-password" required minLength={10} />
        </Field>
      </div>
      <button className="btn btn-sm btn-primary">Change password</button>
    </form>
  )
}

function Users({ me }) {
  const [rows, setRows] = useState([])
  const [v, setV] = useState({ name: "", email: "", password: "" })
  const toast = useToast()
  const load = () => api("/api/admin/users").then(setRows)
  useEffect(() => {
    load()
  }, [])
  const add = async (e) => {
    e.preventDefault()
    try {
      await api("/api/admin/users", { method: "POST", body: v })
      setV({ name: "", email: "", password: "" })
      toast("User added")
      load()
    } catch (err) {
      toast(err.message, "err")
    }
  }
  const remove = async (id) => {
    try {
      await api(`/api/admin/users/${id}`, { method: "DELETE" })
      load()
    } catch (err) {
      toast(err.message, "err")
    }
  }
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h2>Admin users</h2>
          <p>Everyone listed here can edit the website and see submissions.</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Added</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td>{u.name || "—"}</td>
                <td>{u.email}</td>
                <td>{fmtDateTime(u.created_at)}</td>
                <td className="num">{u.id === me.id ? <span className="muted">You</span> : <Confirm label="Remove" onConfirm={() => remove(u.id)} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="inline-form" onSubmit={add}>
        <input placeholder="Name" value={v.name} onChange={set("name")} />
        <input placeholder="Email" type="email" value={v.email} onChange={set("email")} required />
        <input placeholder="Temporary password (10+ chars)" type="password" value={v.password} onChange={set("password")} required minLength={10} autoComplete="new-password" />
        <button className="btn btn-sm btn-primary">Add user</button>
      </form>
    </div>
  )
}
