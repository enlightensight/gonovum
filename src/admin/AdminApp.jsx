import { useEffect, useState } from "react"
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom"
import { api } from "../lib/api.js"
import "./admin.css"
import { ToastHost } from "./kit.jsx"
import Dashboard from "./Dashboard.jsx"
import Submissions from "./Submissions.jsx"
import Referrals from "./Referrals.jsx"
import { Locations, Studies } from "./Studies.jsx"
import Content from "./Content.jsx"
import Settings from "./Settings.jsx"
import VisualEditor from "./VisualEditor.jsx"
import Pages from "./Pages.jsx"
import GlobalEditor from "./GlobalEditor.jsx"

const NAV = [
  { to: "", label: "Dashboard", icon: "◧", end: true },
  { to: "submissions", label: "Submissions", icon: "✉" },
  { to: "referrals", label: "Referral sites & QR", icon: "⌗" },
  { section: "Website" },
  { to: "pages", label: "Pages", icon: "▤" },
  { to: "editor", label: "Visual editor", icon: "✎" },
  { to: "content", label: "All fields (form view)", icon: "☰" },
  { to: "studies", label: "Studies", icon: "◎" },
  { to: "locations", label: "Locations", icon: "⌖" },
  { section: "Account" },
  { to: "settings", label: "Settings & users", icon: "⚙" },
]

export default function AdminApp() {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    document.title = "GoNovum Admin"
    api("/api/auth/me").then(setUser).catch(() => setUser(null))
  }, [])
  if (user === undefined) return <div className="adm adm-boot" />
  if (!user)
    return (
      <ToastHost>
        <Login onLogin={setUser} />
      </ToastHost>
    )
  return (
    <ToastHost>
      <Routes>
        <Route path="editor/*" element={<VisualEditor />} />
        <Route path="*" element={<Shell user={user} onLogout={() => setUser(null)} />} />
      </Routes>
    </ToastHost>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      onLogin(await api("/api/auth/login", { method: "POST", body: { email, password } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="adm login">
      <form className="login-card" onSubmit={submit}>
        <img src="/novum-logo-bold.svg" alt="Novum" />
        <h1>Admin sign in</h1>
        <label className="af">
          <span className="af-label">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label className="af">
          <span className="af-label">Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <div className="alert is-err">{error}</div>}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <a href="/" className="login-back">
          ← Back to website
        </a>
      </form>
    </div>
  )
}

function Shell({ user, onLogout }) {
  const [menu, setMenu] = useState(false)
  const navigate = useNavigate()
  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {})
    onLogout()
    navigate("/admin")
  }
  return (
    <div className="adm shell">
      <aside className={`side ${menu ? "is-open" : ""}`}>
        <div className="side-brand">
          <img src="/novum-mark.svg" alt="" />
          <div>
            <b>GoNovum</b>
            <span>Admin</span>
          </div>
        </div>
        <nav className="side-nav" onClick={() => setMenu(false)}>
          {NAV.map((n, i) =>
            n.section ? (
              <div className="side-sec" key={i}>
                {n.section}
              </div>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end} className="side-link">
                <span className="side-ico" aria-hidden="true">
                  {n.icon}
                </span>
                {n.label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="side-foot">
          <a href="/" target="_blank" rel="noreferrer" className="side-link">
            <span className="side-ico">↗</span>View website
          </a>
          <div className="side-user">
            <span className="avatar">{(user.name || user.email)[0].toUpperCase()}</span>
            <div>
              <b>{user.name || "Admin"}</b>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="btn btn-sm btn-block" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button className="icon-btn" onClick={() => setMenu(!menu)} aria-label="Menu">
            ☰
          </button>
          <b>GoNovum Admin</b>
        </div>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="submissions" element={<Submissions />} />
          <Route path="referrals" element={<Referrals />} />
          <Route path="pages" element={<Pages />} />
          <Route path="pages/global" element={<GlobalEditor />} />
          <Route path="content" element={<Content />} />
          <Route path="studies" element={<Studies />} />
          <Route path="locations" element={<Locations />} />
          <Route path="settings" element={<Settings user={user} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
      {menu && <div className="side-scrim" onClick={() => setMenu(false)} />}
    </div>
  )
}
