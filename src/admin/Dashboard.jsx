import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "../lib/api.js"
import { Badge, Empty, PageHead, fmtDateTime } from "./kit.jsx"

// Validated with the dataviz palette checker (light surface): all checks pass.
const C_REF = "#1769c0" // submissions that came through a referral QR / link
const C_OTHER = "#00a0a8" // all other submissions

const iso = (d) => d.toISOString().slice(0, 10)
const daysAgo = (n) => iso(new Date(Date.now() - n * 864e5))
const RANGES = [
  { key: "7", label: "7 days", from: () => daysAgo(6) },
  { key: "30", label: "30 days", from: () => daysAgo(29) },
  { key: "90", label: "90 days", from: () => daysAgo(89) },
  { key: "365", label: "12 months", from: () => daysAgo(364) },
]

export default function Dashboard() {
  const [range, setRange] = useState("30")
  const [data, setData] = useState(null)
  const [err, setErr] = useState("")
  useEffect(() => {
    const r = RANGES.find((x) => x.key === range)
    setData(null)
    api(`/api/admin/stats?from=${r.from()}&to=${iso(new Date())}`)
      .then(setData)
      .catch((e) => setErr(e.message))
  }, [range])

  return (
    <div className="page">
      <PageHead title="Dashboard" sub="Sign-ups and which referral sites they came from.">
        <div className="seg" role="tablist" aria-label="Date range">
          {RANGES.map((r) => (
            <button key={r.key} role="tab" aria-selected={range === r.key} className={range === r.key ? "is-on" : ""} onClick={() => setRange(r.key)}>
              {r.label}
            </button>
          ))}
        </div>
      </PageHead>
      {err && <div className="alert is-err">{err}</div>}
      {!data ? <div className="skel-grid" /> : <DashboardBody d={data} />}
    </div>
  )
}

function DashboardBody({ d }) {
  const t = d.totals
  const conv = t.visits ? Math.round(((t.referred || 0) / t.visits) * 100) : null
  return (
    <>
      <div className="kpis">
        <Kpi label="Total submissions" value={t.submissions} note={`${t.signup || 0} sign-up · ${t.eligibility || 0} survey · ${t.newsletter || 0} newsletter`} />
        <Kpi label="From referral sites" value={t.referred || 0} note={t.submissions ? `${Math.round(((t.referred || 0) / t.submissions) * 100)}% of all submissions` : "—"} />
        <Kpi label="QR scans / referral visits" value={t.visits} note="One per visitor per day" />
        <Kpi label="Visit → submission" value={conv == null ? "—" : `${conv}%`} note={`${t.sites} active referral sites`} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Submissions per day</h2>
            <p>Every form on the website, split by whether the visitor arrived through a referral link.</p>
          </div>
          <div className="legend">
            <span>
              <i style={{ background: C_REF }} /> Referral site
            </span>
            <span>
              <i style={{ background: C_OTHER }} /> Other sources
            </span>
          </div>
        </div>
        <DailyColumns from={d.from} to={d.to} rows={d.byDay} />
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Submissions by referral site</h2>
              <p>Hover a bar for scans and conversion.</p>
            </div>
            <Link to="/admin/referrals" className="btn btn-sm">
              Manage sites
            </Link>
          </div>
          <SourceBars rows={d.bySource} />
          {d.unknown.length > 0 && (
            <div className="alert is-warn">
              <b>Unrecognised referral codes:</b> {d.unknown.map((u) => `${u.code} (${u.submissions})`).join(", ")}. Add them as referral sites to name them.
            </div>
          )}
        </div>
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Latest referred sign-ups</h2>
              <p>All time</p>
            </div>
            <Link to="/admin/submissions?site=any" className="btn btn-sm">
              View all
            </Link>
          </div>
          {d.recent.length ? (
            <ul className="recent">
              {d.recent.map((r) => (
                <li key={r.id}>
                  <div>
                    <b>{[r.first_name, r.last_name].filter(Boolean).join(" ") || r.email}</b>
                    <span>{fmtDateTime(r.created_at)}</span>
                  </div>
                  <Badge tone={r.referral_name ? "blue" : "warn"}>{r.referral_name || r.referral_code}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No referred sign-ups yet" text="They appear here as soon as someone submits a form after scanning a clinic's QR code." />
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Referral sites table</h2>
            <p>Same numbers as the chart, for the selected period.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Referral site</th>
                <th>Code</th>
                <th className="num">Scans / visits</th>
                <th className="num">Submissions</th>
                <th className="num">Conversion</th>
              </tr>
            </thead>
            <tbody>
              {d.bySource.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.name} {!s.active && <Badge>inactive</Badge>}
                  </td>
                  <td className="mono">{s.code}</td>
                  <td className="num">{s.visits}</td>
                  <td className="num">{s.submissions}</td>
                  <td className="num">{s.visits ? `${Math.round((s.submissions / s.visits) * 100)}%` : "—"}</td>
                </tr>
              ))}
              {!d.bySource.length && (
                <tr>
                  <td colSpan={5} className="muted">
                    No referral sites yet. <Link to="/admin/referrals">Create the first one</Link>.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function Kpi({ label, value, note }) {
  return (
    <div className="kpi">
      <span>{label}</span>
      <b>{typeof value === "number" ? value.toLocaleString() : value}</b>
      <small>{note}</small>
    </div>
  )
}

const niceMax = (m) => {
  if (m <= 4) return 4
  const p = Math.pow(10, Math.floor(Math.log10(m)))
  const steps = [1, 2, 2.5, 5, 10]
  for (const s of steps) if (s * p >= m) return s * p
  return 10 * p
}

function DailyColumns({ from, to, rows }) {
  const days = useMemo(() => {
    const map = Object.fromEntries(rows.map((r) => [r.day, r]))
    const out = []
    for (let d = new Date(from + "T00:00:00Z"); iso(d) <= to; d = new Date(d.getTime() + 864e5)) {
      const r = map[iso(d)] || { total: 0, referred: 0 }
      out.push({ day: iso(d), referred: r.referred || 0, other: (r.total || 0) - (r.referred || 0), total: r.total || 0 })
    }
    return out
  }, [from, to, rows])
  const [hover, setHover] = useState(null)
  const max = niceMax(Math.max(0, ...days.map((d) => d.total)))
  const ticks = [0, max / 2, max]
  const label = (s) => new Date(s + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
  const every = Math.ceil(days.length / 8)
  const h = hover != null ? days[hover] : null

  return (
    <div className="cols" onMouseLeave={() => setHover(null)}>
      <div className="cols-plot">
        {ticks.map((t) => (
          <div key={t} className="grid-line" style={{ bottom: `${(t / max) * 100}%` }}>
            <span>{t.toLocaleString()}</span>
          </div>
        ))}
        <div className="cols-bars">
          {days.map((d, i) => (
            <div key={d.day} className={`col ${hover === i ? "is-hover" : ""}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${label(d.day)}: ${d.referred} referral, ${d.other} other`}>
              <div className="col-stack">
                {d.other > 0 && <div className={`seg-bar ${d.referred ? "" : "is-top"}`} style={{ height: `${(d.other / max) * 100}%`, background: C_OTHER }} />}
                {d.referred > 0 && <div className="seg-bar is-top" style={{ height: `${(d.referred / max) * 100}%`, background: C_REF }} />}
              </div>
            </div>
          ))}
        </div>
        {h && (
          <div className="tip" style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}>
            <b>{label(h.day)}</b>
            <span>
              <i style={{ background: C_REF }} /> Referral site <em>{h.referred}</em>
            </span>
            <span>
              <i style={{ background: C_OTHER }} /> Other sources <em>{h.other}</em>
            </span>
            <span className="tip-total">
              Total <em>{h.total}</em>
            </span>
          </div>
        )}
      </div>
      <div className="cols-x">
        {days.map((d, i) => (
          <span key={d.day}>{i % every === 0 ? label(d.day) : ""}</span>
        ))}
      </div>
    </div>
  )
}

function SourceBars({ rows }) {
  const [hover, setHover] = useState(null)
  if (!rows.length) return <Empty title="No referral sites yet" text="Create a referral site to get its QR code." />
  const max = Math.max(1, ...rows.map((r) => r.submissions))
  return (
    <div className="hbars" onMouseLeave={() => setHover(null)}>
      {rows.map((r, i) => (
        <div key={r.id} className={`hbar ${hover === i ? "is-hover" : ""}`} onMouseEnter={() => setHover(i)}>
          <span className="hbar-name" title={r.name}>
            {r.name}
          </span>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${(r.submissions / max) * 100}%`, background: C_REF }} />
            <span className="hbar-val">{r.submissions}</span>
          </div>
          {hover === i && (
            <div className="tip is-bar">
              <b>{r.name}</b>
              <span>
                Scans / visits <em>{r.visits}</em>
              </span>
              <span>
                <i style={{ background: C_REF }} /> Submissions <em>{r.submissions}</em>
              </span>
              <span className="tip-total">
                Conversion <em>{r.visits ? `${Math.round((r.submissions / r.visits) * 100)}%` : "—"}</em>
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
