import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'

export function Crew() {
  const { id = '' } = useParams()
  const { getJob, toggleCrewOnSite, crew: allCrew } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const crew = allCrew.filter((c) => job.assignedCrewIds.includes(c.id))

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
          ← Brief
        </button>
        <div className="page-header">
          <div>
            <h1>Roles &amp; crew</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
        </div>

        <div className="section-label">On-site roster</div>
        <div className="card">
          {crew.map((c) => (
            <div className="crew-row" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <div className="muted">
                  {c.role} · {c.title}
                </div>
              </div>
              <button
                type="button"
                className={`pill ${c.onSite ? 'pill-green' : 'pill-muted'}`}
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => void toggleCrewOnSite(job.id, c.id)}
              >
                {c.onSite ? 'On site' : 'Not on site'}
              </button>
            </div>
          ))}
        </div>
        <p className="hint">Tap a badge to toggle on-site. Syncs via outbox as a job update.</p>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
