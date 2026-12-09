import { StrictMode, Suspense, lazy } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import Site from "./site/Site.jsx"

// The static build (Netlify) leaves the admin panel out entirely.
const STATIC = import.meta.env.MODE === "static"
const AdminApp = STATIC ? null : lazy(() => import("./admin/AdminApp.jsx"))

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {!STATIC && (
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          }
        />
        )}
        <Route path="/*" element={<Site />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
