import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { inventoryTotals } from '../data/mock'
import { useApp } from '../context/AppContext'
import { activeLabel } from '../lib/format'
import { closeoutBlockers } from '../lib/jobFlow'
import type { PunchItem, TriState } from '../types'
import { uid } from '../lib/db'

function TriRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: TriState
  onChange: (v: TriState) => void
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="field-label">{label}</div>
      <div className="segment">
        {(
          [
            ['yes', 'Yes'],
            ['no', 'No'],
            ['na', 'N/A'],
          ] as const
        ).map(([v, lab]) => (
          <button
            key={v}
            type="button"
            className={value === v ? 'active' : undefined}
            onClick={() => onChange(v)}
          >
            {lab}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Closeout() {
  const { id = '' } = useParams()
  const { getJob, saveCloseout } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [notes, setNotes] = useState(job?.closeoutNotes ?? '')
  const [punchList, setPunchList] = useState<PunchItem[]>(job?.punchList ?? [])
  const [punchDraft, setPunchDraft] = useState('')
  const [changeOrder, setChangeOrder] = useState<TriState>(job?.changeOrderEscalated ?? null)
  const [scopeComplete, setScopeComplete] = useState<TriState>(job?.scopeComplete ?? null)
  const [signOff, setSignOff] = useState<TriState>(job?.customerSignOff ?? null)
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
    if (scopeComplete === null || changeOrder === null) {
      setPrompt('Answer scope complete and change-order escalation.')
      return
    }
    await saveCloseout(job!.id, {
      notes,
      punchList,
      changeOrderEscalated: changeOrder,
      scopeComplete,
      customerSignOff: signOff,
    })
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
              <dt>Field logs</dt>
              <dd>{job.dailyFieldLogs.length}</dd>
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

        <div className="section-label">Scope &amp; change orders</div>
        <div className="card">
          <TriRow label="Scope complete?" value={scopeComplete} onChange={setScopeComplete} />
          <TriRow
            label="Change orders escalated?"
            value={changeOrder}
            onChange={setChangeOrder}
          />
          {changeOrder === 'yes' ? (
            <p className="hint" style={{ color: 'var(--net)', marginTop: 0 }}>
              Ops will expect a Change Order doc in the project folder.
            </p>
          ) : null}
          <TriRow label="Customer sign-off?" value={signOff} onChange={setSignOff} />
        </div>

        <div className="section-label">Punch list</div>
        <div className="card">
          {punchList.length === 0 ? <p className="muted">No punch items yet.</p> : null}
          {punchList.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`check-row tap-row ${item.done ? 'on' : ''}`}
              onClick={() =>
                setPunchList((list) =>
                  list.map((p) => (p.id === item.id ? { ...p, done: !p.done } : p)),
                )
              }
            >
              <span className={`check-box ${item.done ? 'on' : ''}`}>{item.done ? '✓' : ''}</span>
              <span>{item.text}</span>
            </button>
          ))}
          <label className="field-label" htmlFor="punch">
            Add punch item
          </label>
          <input
            id="punch"
            type="text"
            value={punchDraft}
            onChange={(e) => setPunchDraft(e.target.value)}
            placeholder="Touch-up, missing photo, leftover…"
          />
          <button
            type="button"
            className="btn"
            style={{ marginTop: 8 }}
            onClick={() => {
              if (!punchDraft.trim()) return
              setPunchList((list) => [
                ...list,
                { id: uid('pu'), text: punchDraft.trim(), done: false },
              ])
              setPunchDraft('')
            }}
          >
            Add to punch list
          </button>
        </div>

        <div className="section-label">Closeout notes</div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Handoff, leftovers, lessons learned…"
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
                    await saveCloseout(job.id, {
                      notes: notes || '(closed with incomplete gates)',
                      punchList,
                      changeOrderEscalated: changeOrder ?? 'na',
                      scopeComplete: scopeComplete ?? 'na',
                      customerSignOff: signOff,
                    })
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
              Closeout saved — HubSpot stage queued
              {changeOrder === 'yes' || punchList.some((p) => !p.done)
                ? ' (punchlist)'
                : ' (awaiting closeout)'}
              .
            </p>
          ) : null}
        </div>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
