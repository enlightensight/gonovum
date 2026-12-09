import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { api } from "../lib/api.js"
import { Badge, Confirm, Drawer, Empty, PageHead, fmtDateTime, useToast } from "./kit.jsx"

const FORMS = { signup: "Sign-up", eligibility: "Eligibility survey", newsletter: "Newsletter", collaborate: "Collaborate (business)" }
const STATUSES = ["new", "contacted", "screened", "enrolled", "not-eligible"]
const STATUS_TONE = { new: "blue", contacted: "neutral", screened: "teal", enrolled: "good", "not-eligible": "muted" }

export default function Submissions() {
  const [params, setParams] = useSearchParams()
  const [sites, setSites] = useState([])
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(null)
  const [q, setQ] = useState(params.get("q") || "")
  const toast = useToast()
  const filters = Object.fromEntries(["form", "site", "status", "from", "to", "q", "page"].map((k) => [k, params.get(k) || ""]))
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()

  useEffect(() => {
    api("/api/admin/referrals").then(setSites).catch(() => {})
  }, [])
  const load = () =>
    api(`/api/admin/submissions?${qs}`)
      .then(setData)
      .catch((e) => toast(e.message, "err"))
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs])
  useEffect(() => {
    const t = setTimeout(() => q !== filters.q && setFilter("q", q), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function setFilter(k, v) {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    if (k !== "page") next.delete("page")
    setParams(next, { replace: true })
  }
  const setStatus = async (row, status) => {
    await api(`/api/admin/submissions/${row.id}`, { method: "PATCH", body: { status } })
    setOpen({ ...row, status })
    load()
  }
  const remove = async (row) => {
    await api(`/api/admin/submissions/${row.id}`, { method: "DELETE" })
    toast("Submission deleted")
    setOpen(null)
    load()
  }
  const pages = data ? Math.max(1, Math.ceil(data.total / data.per)) : 1

  return (
    <div className="page">
      <PageHead title="Submissions" sub="Every form sent from the website. The referral column shows which clinic QR code the person came from.">
        <a className="btn btn-sm" href={`/api/admin/submissions.csv?${qs}`}>
          Export CSV
        </a>
      </PageHead>

      <div className="filters">
        <input className="search" placeholder="Search name, email, phone, referral…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filters.form} onChange={(e) => setFilter("form", e.target.value)} aria-label="Form">
          <option value="">All forms</option>
          {Object.entries(FORMS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={filters.site} onChange={(e) => setFilter("site", e.target.value)} aria-label="Referral">
          <option value="">Any source</option>
          <option value="any">Any referral site</option>
          <option value="none">No referral</option>
          <option value="unknown">Unrecognised code</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <label className="date-in">
          From <input type="date" value={filters.from} onChange={(e) => setFilter("from", e.target.value)} />
        </label>
        <label className="date-in">
          To <input type="date" value={filters.to} onChange={(e) => setFilter("to", e.target.value)} />
        </label>
      </div>

      <div className="panel is-flush">
        {!data ? (
          <div className="skel-rows" />
        ) : !data.rows.length ? (
          <Empty title="No submissions match" text="Try clearing a filter." />
        ) : (
          <div className="table-wrap">
            <table className="tbl is-click">
              <thead>
                <tr>
                  <th>Received</th>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Form</th>
                  <th>How they heard</th>
                  <th>Referral site</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id} onClick={() => setOpen(r)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpen(r)}>
                    <td className="nowrap">{fmtDateTime(r.created_at)}</td>
                    <td>
                      <b>{[r.first_name, r.last_name].filter(Boolean).join(" ") || "—"}</b>
                    </td>
                    <td>
                      <div>{r.email}</div>
                      <div className="muted">{r.phone}</div>
                    </td>
                    <td>{FORMS[r.form]}</td>
                    <td className="clip">{r.heard_about || <span className="muted">—</span>}</td>
                    <td>{r.referral_code ? <Badge tone={r.referral_name ? "blue" : "warn"}>{r.referral_name || `${r.referral_code} (unknown)`}</Badge> : <span className="muted">—</span>}</td>
                    <td>
                      <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > data.per && (
          <div className="pager">
            <span>
              {data.total.toLocaleString()} submissions · page {data.page} of {pages}
            </span>
            <button className="btn btn-sm" disabled={data.page <= 1} onClick={() => setFilter("page", String(data.page - 1))}>
              ← Prev
            </button>
            <button className="btn btn-sm" disabled={data.page >= pages} onClick={() => setFilter("page", String(data.page + 1))}>
              Next →
            </button>
          </div>
        )}
        {data && data.total <= data.per && data.total > 0 && <div className="pager"><span>{data.total} submissions</span></div>}
      </div>

      {open && (
        <Drawer
          title={[open.first_name, open.last_name].filter(Boolean).join(" ") || open.email}
          onClose={() => setOpen(null)}
          footer={<Confirm label="Delete submission" onConfirm={() => remove(open)} />}
        >
          <dl className="kv">
            <dt>Received</dt>
            <dd>{fmtDateTime(open.created_at)}</dd>
            <dt>Form</dt>
            <dd>{FORMS[open.form]}</dd>
            <dt>Status</dt>
            <dd>
              <select value={open.status} onChange={(e) => setStatus(open, e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </dd>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${open.email}`}>{open.email}</a>
            </dd>
            <dt>Phone</dt>
            <dd>{open.phone ? <a href={`tel:${open.phone}`}>{open.phone}</a> : "—"}</dd>
            <dt>Location</dt>
            <dd>{open.location || "—"}</dd>
            <dt>How they heard</dt>
            <dd>{open.heard_about || "—"}</dd>
            <dt>Referral site</dt>
            <dd>{open.referral_code ? `${open.referral_name || "Unrecognised"} (code: ${open.referral_code})` : "None"}</dd>
            <dt>Page</dt>
            <dd className="mono">{open.page}</dd>
            {Object.entries(open.data || {})
              .filter(([, v]) => (Array.isArray(v) ? v.length : v))
              .map(([k, v]) => (
                <FragmentKV key={k} k={k} v={Array.isArray(v) ? v.join(", ") : v} />
              ))}
          </dl>
        </Drawer>
      )}
    </div>
  )
}

const FragmentKV = ({ k, v }) => (
  <>
    <dt>{k.replace(/_/g, " ")}</dt>
    <dd>{v}</dd>
  </>
)
