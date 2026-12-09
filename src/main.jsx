import { StrictMode, Suspense, lazy } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import Site from "./site/Site.jsx"

const AdminApp = lazy(() => import("./admin/AdminApp.jsx"))

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="/*" element={<Site />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
