// npm run export
// Saves the live content from the local database as static files for the Netlify build:
//   public/data/bootstrap.json, public/data/studies.json, public/data/studies/<slug>.json,
//   public/uploads/* (only files the content uses) and public/__forms.html (Netlify Forms).
// It starts the real server for a moment, so the files are exactly what the API would answer.
import { spawn } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { formsHtml } from "../src/lib/netlify-forms.js"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const PUBLIC = join(ROOT, "public")
const DATA = join(PUBLIC, "data")
const UPLOADS_OUT = join(PUBLIC, "uploads")
const UPLOADS_IN = process.env.UPLOADS_DIR ? resolve(process.env.UPLOADS_DIR) : join(ROOT, "uploads")
const PORT = 4700 + Math.floor(Math.random() * 200)
const BASE = `http://127.0.0.1:${PORT}`

const server = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server/index.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT) },
  stdio: ["ignore", "ignore", "inherit"],
})

async function get(path) {
  const res = await fetch(BASE + path)
  if (!res.ok) throw new Error(`${path} answered ${res.status}`)
  return res.json()
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      return await get("/api/public/bootstrap")
    } catch {
      await new Promise((r) => setTimeout(r, 250))
    }
  }
  throw new Error("The server did not start.")
}

const write = (file, value) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value))
}

try {
  const bootstrap = await waitForServer()
  const studies = await get("/api/public/studies")

  rmSync(DATA, { recursive: true, force: true })
  write(join(DATA, "bootstrap.json"), bootstrap)
  write(join(DATA, "studies.json"), studies)
  for (const s of studies) write(join(DATA, "studies", `${s.slug}.json`), await get(`/api/public/studies/${encodeURIComponent(s.slug)}`))

  // Copy only the uploaded photos the content refers to.
  const text = JSON.stringify([bootstrap, studies])
  const files = [...new Set([...text.matchAll(/\/uploads\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]))]
  rmSync(UPLOADS_OUT, { recursive: true, force: true })
  const missing = []
  for (const f of files) {
    if (!existsSync(join(UPLOADS_IN, f))) {
      missing.push(f)
      continue
    }
    mkdirSync(UPLOADS_OUT, { recursive: true })
    copyFileSync(join(UPLOADS_IN, f), join(UPLOADS_OUT, f))
  }

  writeFileSync(join(PUBLIC, "__forms.html"), formsHtml())

  console.log(`[export] ${studies.length} studies, ${bootstrap.pages?.length || 0} pages, ${files.length - missing.length} uploaded photos saved to public/`)
  if (missing.length) console.warn(`[export] Missing uploaded files: ${missing.join(", ")}`)
  console.log("[export] Next: commit and push. Netlify rebuilds the site.")
} catch (e) {
  console.error(`[export] ${e.message}`)
  process.exitCode = 1
} finally {
  server.kill()
}
