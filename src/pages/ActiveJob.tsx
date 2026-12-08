import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { activeLabel, formatWhen } from '../lib/format'
import { canGoEnRoute, enRouteBlockers } from '../lib/jobFlow'
import type { ActiveStatus, SiteReady } from '../types'

const STATUSES: { id: ActiveStatus; label: string }[] = [
  { id: 'en_route', label: 'En Route' },
  { id: 'on_site', label: 'On Site' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
]

export function ActiveJob() {
  const { id = '' } = useParams()
  const { getJob, setActiveStatus, setSiteReady, saveForemanNotes, addNote } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [foreman, setForeman] = useState(job?.foremanNotes ?? '')
  const [note, setNote] = useState('')
  const [siteNotes, setSiteNotes] = useState(job?.siteReadyNotes ?? '')
  const [saved, setSaved] = useState('')
  const [gateMsg, setGateMsg] = useState('')

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const planningOk = canGoEnRoute(job)
  const blockers = enRouteBlockers(job)

  async function onSiteReady(value: SiteReady) {
    await setSiteReady(job!.id, value, siteNotes)
  }

  async function onStatus(status: ActiveStatus) {
    const ok = await setActiveStatus(job!.id, status)
    if (!ok) {
      setGateMsg('Finish Pre-Job Planning before En Route.')
      setTimeout(() => setGateMsg(''), 3500)
    }
  }

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
          ← Brief
        </button>
        <div className="page-header">
          <div>
            <h1>Active job</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
          <span className="pill pill-maroon">{activeLabel(job.activeStatus)}</span>
        </div>

        {!planningOk && !job.activeStatus ? (
          <div className="card gate-card">
            <strong>En Route locked</strong>
            <p style={{ marginBottom: 8 }}>Complete Pre-Job Planning first:</p>
            <ul className="gate-list">
              {blockers.map((b) => (
                <li key={b.id}>
                  <Link to={b.path(job.id)}>{b.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {gateMsg ? <p className="hint" style={{ color: 'var(--danger)' }}>{gateMsg}</p> : null}

        <div className="status-rail">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={job.activeStatus === s.id ? 'active' : undefined}
              disabled={!job.activeStatus && !planningOk}
              onClick={() => void onStatus(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="section-label">Quick actions</div>
        <div className="action-grid">
          <Link className="action-btn" to={`/jobs/${job.id}/pre-job`}>
            Pre-job planning
          </Link>
          <Link className="action-btn" to={`/jobs/${job.id}/field-log`}>
            Daily field log
          </Link>
          <Link className="action-btn" to={`/jobs/${job.id}/photos`}>
            Photo / checklist
          </Link>
          <Link className="action-btn" to={`/jobs/${job.id}/inventory`}>
            Inventory
          </Link>
          <Link className="action-btn" to={`/jobs/${job.id}/crew`}>
            Crew on site
          </Link>
          <Link className="action-btn" to={`/jobs/${job.id}/closeout`}>
            Closeout
          </Link>
        </div>

        <div className="section-label">Site ready</div>
        <div className="segment">
          {(
            [
              ['yes', 'Yes'],
              ['no', 'No'],
              ['partial', 'Ready'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              className={job.siteReady === v ? 'active' : undefined}
              onClick={() => void onSiteReady(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="field-label" htmlFor="siteNotes">
          Site ready notes
        </label>
        <textarea
          id="siteNotes"
          value={siteNotes}
          onChange={(e) => setSiteNotes(e.target.value)}
          onBlur={() => void setSiteReady(job.id, job.siteReady, siteNotes)}
        />

        <div className="section-label">Foreman&apos;s notes</div>
        <label className="field-label" htmlFor="foreman">
          Progress, issues, handoff…
        </label>
        <textarea
          id="foreman"
          value={foreman}
          onChange={(e) => setForeman(e.target.value)}
          placeholder="Progress, issues, handoff..."
        />
        <div style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await saveForemanNotes(job.id, foreman)
              setSaved('Foreman notes saved')
              setTimeout(() => setSaved(''), 2000)
            }}
          >
            Save foreman notes
          </button>
        </div>

        <div className="section-label">Add note</div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Quick note for the job file..."
        />
        <div style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await addNote(job.id, note)
              setNote('')
            }}
          >
            Add note
          </button>
        </div>
        {saved ? <p className="hint">{saved}</p> : null}

        <div className="section-label">Notes</div>
        <div className="card">
          {job.notes.length === 0 ? (
            <p className="muted">No notes yet.</p>
          ) : (
            job.notes.map((n) => (
              <div className="note-item" key={n.id}>
                <div className="who">
                  {n.author} · {formatWhen(n.createdAt)}
                </div>
                <div>{n.text}</div>
              </div>
            ))
          )}
        </div>

        <div className="section-label">Recent photos</div>
        <div className="photo-grid">
          {job.photos.slice(0, 4).map((p) => (
            <div className="photo-card" key={p.id}>
              {p.dataUrl ? (
                <img src={p.dataUrl} alt={p.caption} />
              ) : (
                <div className="ph">
                  <span className="pill pill-muted">{p.phase}</span>
                </div>
              )}
              <div className="cap">
                <span className="pill pill-muted">{p.phase}</span>
                <div style={{ marginTop: 6 }}>{p.caption}</div>
              </div>
            </div>
          ))}
          {job.photos.length === 0 ? <p className="muted">No photos yet.</p> : null}
        </div>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
