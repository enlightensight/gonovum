import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { get, run } from "./db.js"

const COOKIE = "gn_admin"
const DAYS = 7

export function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex")
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`
}

export function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored).split(":")
  if (!salt || !hash) return false
  const a = Buffer.from(hash, "hex")
  const b = scryptSync(pw, salt, 64)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((c) => c.trim().split("="))
      .filter(([k]) => k)
      .map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]),
  )
}

export function createSession(res, userId, secure) {
  const token = randomBytes(32).toString("hex")
  const expires = new Date(Date.now() + DAYS * 864e5)
  run("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", token, userId, expires.toISOString())
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${secure ? "; Secure" : ""}`,
  )
}

export function destroySession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE]
  if (token) run("DELETE FROM sessions WHERE token = ?", token)
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`)
}

export function currentUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE]
  if (!token) return null
  return (
    get(
      "SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?",
      token,
      new Date().toISOString(),
    ) || null
  )
}

export function requireAuth(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: "Not signed in" })
  req.user = user
  next()
}
