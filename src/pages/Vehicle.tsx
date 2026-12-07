import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import type { Job } from '../types'

const VEHICLES: { id: Job['vehicleId']; label: string }[] = [
  { id: 'truck1', label: 'Truck 1' },
  { id: 'truck2', label: 'Truck 2' },
  { id: 'sprinter', label: 'Sprinter' },
]

export function Vehicle({ global = false }: { global?: boolean }) {
  const { id = '' } = useParams()
  const { jobs, getJob, setVehicleCheck, setVehicleId, user } = useApp()
  const navigate = useNavigate()

  const job = global
    ? jobs.find((j) => (user ? j.assignedCrewIds.includes(user.id) : true) && j.activeStatus) ??
      jobs.find((j) => (user ? j.assignedCrewIds.includes(user.id) : true))
    : getJob(id)

  if (!job) {
    return (
      <div className="app-shell">
        <div className="page">
          <h1>Vehicle pre-trip</h1>
          <p className="muted">No assigned job.</p>
        </div>
        <BottomNav mode="root" />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <div className="page">
        {!global ? (
          <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
            ← Brief
          </button>
        ) : null}
        <div className="page-header">
          <div>
            <h1>Vehicle pre-trip</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
        </div>

        <div className="section-label">Unit</div>
        <div className="vehicle-pick">
          {VEHICLES.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`action-btn ${job.vehicleId === v.id ? 'active primary' : ''}`}
              onClick={() => void setVehicleId(job.id, v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="section-label">Checks</div>
        <div className="card">
          {job.vehicleChecks.map((c) => (
            <div key={c.id} style={{ marginBottom: 14 }}>
              <div style={{ marginBottom: 8, fontWeight: 600 }}>{c.label}</div>
              <div className="tri">
                <button
                  type="button"
                  className={c.ok === true ? 'on-yes' : undefined}
                  onClick={() => void setVehicleCheck(job.id, c.id, true)}
                >
                  OK
                </button>
                <button
                  type="button"
                  className={c.ok === false ? 'on-no' : undefined}
                  onClick={() => void setVehicleCheck(job.id, c.id, false)}
                >
                  Issue
                </button>
                <button
                  type="button"
                  className={c.ok === null ? 'active' : undefined}
                  onClick={() => void setVehicleCheck(job.id, c.id, null)}
                  style={c.ok === null ? { borderColor: 'var(--border)' } : undefined}
                >
                  N/A
                </button>
              </div>
            </div>
          ))}
        </div>

        {global ? (
          <p className="hint">
            <Link to={`/jobs/${job.id}`}>Open brief</Link>
          </p>
        ) : null}
      </div>
      <BottomNav mode={global ? 'root' : 'job'} jobId={global ? undefined : job.id} />
    </div>
  )
}
