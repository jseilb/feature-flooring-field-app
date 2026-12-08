import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { inventoryTotals } from '../data/mock'
import { useApp } from '../context/AppContext'
import { activeLabel } from '../lib/format'
import { closeoutBlockers } from '../lib/jobFlow'

export function Closeout() {
  const { id = '' } = useParams()
  const { getJob, saveCloseout } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [notes, setNotes] = useState(job?.closeoutNotes ?? '')
  const [done, setDone] = useState(false)
  const [prompt, setPrompt] = useState('')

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
  const blockers = closeoutBlockers(job)

  async function tryComplete() {
    if (blockers.length > 0) {
      setPrompt(
        `Still missing: ${blockers.map((b) => b.label).join(', ')}. Finish those, or confirm skip.`,
      )
      return
    }
    if (!notes.trim()) {
      setPrompt('Add closeout notes before completing.')
      return
    }
    await saveCloseout(job!.id, notes)
    setDone(true)
    setPrompt('')
  }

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

        {blockers.length > 0 ? (
          <div className="card gate-card">
            <strong>Required before closeout</strong>
            <ul className="gate-list">
              {blockers.map((b) => (
                <li key={b.id}>
                  <Link to={b.path(job.id)}>{b.label}</Link>
                </li>
              ))}
            </ul>
            <p className="hint" style={{ marginBottom: 0 }}>
              Tap a gate to finish it, then come back.
            </p>
          </div>
        ) : (
          <p className="hint">All required gates clear.</p>
        )}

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
          <button type="button" className="btn btn-primary" onClick={() => void tryComplete()}>
            Complete closeout
          </button>
          {prompt ? (
            <div className="card gate-card">
              <p style={{ marginTop: 0 }}>{prompt}</p>
              {blockers.length > 0 ? (
                <button
                  type="button"
                  className="btn"
                  onClick={async () => {
                    const ok = window.confirm(
                      `Skip required steps?\n\n${blockers.map((b) => b.label).join('\n')}`,
                    )
                    if (!ok) return
                    await saveCloseout(job.id, notes || '(closed with incomplete gates)')
                    setDone(true)
                    setPrompt('')
                  }}
                >
                  Skip gates &amp; complete anyway
                </button>
              ) : null}
            </div>
          ) : null}
          {done ? (
            <p className="hint">
              Marked completed / awaiting closeout — HubSpot stage queued in outbox.
            </p>
          ) : null}
        </div>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
