import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { inventoryTotals } from '../data/mock'
import { useApp } from '../context/AppContext'
import { activeLabel } from '../lib/format'

export function Closeout() {
  const { id = '' } = useParams()
  const { getJob, saveCloseout } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [notes, setNotes] = useState(job?.closeoutNotes ?? '')
  const [done, setDone] = useState(false)

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const totals = inventoryTotals(job.inventory)
  const checklistDone = job.checklist.filter((c) => c.done).length

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
          ← Brief
        </button>
        <div className="page-header">
          <div>
            <h1>Post-job closeout</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
          <span className="pill pill-maroon">{activeLabel(job.activeStatus)}</span>
        </div>

        <div className="section-label">Summary</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Site ready</dt>
              <dd>{job.siteReady ?? '—'}</dd>
            </div>
            <div className="kv-row">
              <dt>Checklist</dt>
              <dd>
                {checklistDone}/{job.checklist.length} complete
              </dd>
            </div>
            <div className="kv-row">
              <dt>Photos</dt>
              <dd>{job.photos.length}</dd>
            </div>
            <div className="kv-row">
              <dt>Inventory net</dt>
              <dd style={{ color: 'var(--net)', fontWeight: 700 }}>{totals.net} remaining</dd>
            </div>
            <div className="kv-row">
              <dt>Used / damaged</dt>
              <dd>
                {totals.used} used · {totals.damaged} damaged · {totals.returned} returned
              </dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Closeout notes</div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Punch items, customer handoff, leftovers..."
        />
        <div style={{ marginTop: 12 }} className="stack-gap">
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await saveCloseout(job.id, notes)
              setDone(true)
            }}
          >
            Complete closeout
          </button>
          {done ? (
            <p className="hint">Marked completed / awaiting closeout — HubSpot stage queued in outbox.</p>
          ) : null}
        </div>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
