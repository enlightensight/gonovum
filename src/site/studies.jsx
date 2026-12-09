import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "../lib/api.js"
import { StudyCard } from "./ui.jsx"

export function useStudies(location) {
  const [list, setList] = useState(null)
  useEffect(() => {
    api(`/api/public/studies${location ? `?location=${encodeURIComponent(location)}` : ""}`)
      .then(setList)
      .catch(() => setList([]))
  }, [location])
  return list
}

export function StudyGrid({ studies, limit, emptyText }) {
  if (!studies) return <div className="study-grid is-loading">{[0, 1, 2].map((i) => <div key={i} className="study skeleton" />)}</div>
  if (!studies.length)
    return (
      <div className="empty card">
        <h3>No studies to show right now.</h3>
        <p>{emptyText || "Sign up and we'll contact you as soon as a study that fits you opens."}</p>
        <Link to="/#signup" className="btn btn-primary">
          Register your interest
        </Link>
      </div>
    )
  return (
    <div className="study-grid">
      {(limit ? studies.slice(0, limit) : studies).map((s, i) => (
        <StudyCard s={s} i={i} key={s.id} />
      ))}
    </div>
  )
}
