import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'

const GROUP_LABEL = {
  tools: 'Tools',
  equipment: 'Equipment',
  ppe: 'PPE',
} as const

export function PackList({ global = false }: { global?: boolean }) {
  const { id = '' } = useParams()
  const { jobs, getJob, togglePack, user } = useApp()
  const navigate = useNavigate()

  const job = global
    ? jobs.find((j) => (user ? j.assignedCrewIds.includes(user.id) : true) && j.activeStatus) ??
      jobs.find((j) => (user ? j.assignedCrewIds.includes(user.id) : true))
    : getJob(id)

  if (!job) {
    return (
      <div className="app-shell">
        <div className="page">
          <h1>Pack list</h1>
          <p className="muted">No assigned job to pack for.</p>
        </div>
        <BottomNav mode="root" />
      </div>
    )
  }

  const groups = ['tools', 'equipment', 'ppe'] as const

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
            <h1>Pack list</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
        </div>

        {groups.map((g) => (
          <div key={g}>
            <div className="section-label">{GROUP_LABEL[g]}</div>
            <div className="card">
              {job.packList
                .filter((p) => p.group === g)
                .map((p) => (
                  <div className="pack-row" key={p.id}>
                    <button
                      type="button"
                      className={`check-box ${p.packed ? 'on' : ''}`}
                      onClick={() => void togglePack(job.id, p.id)}
                      aria-pressed={p.packed}
                    >
                      {p.packed ? '✓' : ''}
                    </button>
                    <span>{p.label}</span>
                  </div>
                ))}
            </div>
          </div>
        ))}

        {global ? (
          <p className="hint">
            Showing pack list for active/assigned job.{' '}
            <Link to={`/jobs/${job.id}`}>Open brief</Link>
          </p>
        ) : null}
      </div>
      <BottomNav mode={global ? 'root' : 'job'} jobId={global ? undefined : job.id} />
    </div>
  )
}
