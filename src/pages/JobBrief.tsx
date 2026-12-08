import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import {
  activeLabel,
  equipmentLabel,
  formatWindowDates,
  formatWindowTimes,
  mapsUrl,
  pipelineLabel,
  telHref,
  windowBadge,
} from '../lib/format'
import * as hubspot from '../lib/hubspot'
import { nextOpenStep } from '../lib/jobFlow'
import type { DealEstimateSnapshot } from '../lib/hubspot'
import type { OpsChecklist } from '../types'

const CHECKLIST_ROWS: Array<{ key: keyof OpsChecklist; label: string; kind: 'bool' | 'text' }> = [
  { key: 'dateConfirmed', label: 'Date confirmed', kind: 'bool' },
  { key: 'depositReceived', label: 'Deposit received', kind: 'bool' },
  { key: 'siteVisitScheduled', label: 'Site visit scheduled', kind: 'bool' },
  { key: 'siteVisitDetails', label: 'Site visit details', kind: 'text' },
  { key: 'materialWorksheet', label: 'Material worksheet', kind: 'bool' },
  { key: 'materialOrdered', label: 'Material ordered', kind: 'bool' },
  { key: 'materialPo', label: 'Material PO', kind: 'text' },
  { key: 'materialReceived', label: 'Material received', kind: 'bool' },
  { key: 'materialPackedStaged', label: 'Packed / staged', kind: 'bool' },
  { key: 'jobReviewedWithCrew', label: 'Reviewed with crew', kind: 'bool' },
]

export function JobBrief() {
  const { id = '' } = useParams()
  const {
    getJob,
    crew: allCrew,
    user,
    scheduleJobOntoBoard,
    approveCustomerComms,
    setPendingCustomerMessage,
    patchOpsChecklist,
  } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [draftMsg, setDraftMsg] = useState('')
  const [dealEstimate, setDealEstimate] = useState<DealEstimateSnapshot | null>(null)

  useEffect(() => {
    if (!job?.hubspotDealId) return
    let cancelled = false
    void hubspot.readDealEstimate(job.hubspotDealId).then((snap) => {
      if (!cancelled) setDealEstimate(snap)
    })
    return () => {
      cancelled = true
    }
  }, [job?.hubspotDealId])

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const crew = allCrew.filter((c) => job.assignedCrewIds.includes(c.id))
  const badge = windowBadge(job.installWindowStart, job.installWindowEnd)
  const next = nextOpenStep(job)
  const isOps = user?.appRole === 'ops'
  const pending = job.pendingCustomerMessage

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate('/')}>
          ← Job board
        </button>
        <div className="page-header">
          <div>
            <h1>{job.customer}</h1>
            <p className="page-sub">{job.projectNo}</p>
          </div>
          <div className="stack-gap">
            <span className={`pill ${badge === 'Overnight' ? 'pill-night' : 'pill-day'}`}>
              {badge}
            </span>
            <span className="pill pill-maroon">{activeLabel(job.activeStatus)}</span>
            <span className="pill pill-maroon">{pipelineLabel(job.pipelineStage)}</span>
          </div>
        </div>

        <div className="window-block highlight">
          <div className="window-times">
            {formatWindowTimes(job.installWindowStart, job.installWindowEnd)}
          </div>
          <div className="window-dates">
            {formatWindowDates(job.installWindowStart, job.installWindowEnd)}
          </div>
        </div>

        <div className="tag-row" style={{ marginBottom: 12 }}>
          <span className="pill pill-outline">Project {job.hubspotProjectId}</span>
          <span className="pill pill-outline">Deal {job.hubspotDealId}</span>
        </div>

        {isOps ? (
          <>
            <div className="section-label">Ops actions</div>
            <div className="card stack-gap">
              <div>
                <strong>Scheduling</strong>
                <p className="muted" style={{ margin: '4px 0 8px' }}>
                  Moves HubSpot Project to On the Job Board after estimating handoff.
                </p>
                {job.pipelineStage === 'scheduled' || job.pipelineStage === 'new_job' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void scheduleJobOntoBoard(job.id)}
                  >
                    Place on job board
                  </button>
                ) : (
                  <p className="hint" style={{ margin: 0 }}>
                    Stage: {pipelineLabel(job.pipelineStage)}
                    {job.scheduledByUserId ? ' · scheduled by ops' : ''}
                  </p>
                )}
              </div>
              <div>
                <strong>Customer communication</strong>
                <p className="muted" style={{ margin: '4px 0 8px' }}>
                  Approve outbound customer messages before queueing to Project + Contact.
                </p>
                {pending ? (
                  <>
                    <div className="card" style={{ marginBottom: 8, borderColor: '#333' }}>
                      {pending}
                    </div>
                    {job.customerCommsApproved === true ? (
                      <span className="pill pill-green">Approved · queued</span>
                    ) : job.customerCommsApproved === false ? (
                      <div className="stack-gap">
                        <span className="pill pill-muted">Held</span>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => void approveCustomerComms(job.id, true)}
                        >
                          Approve now
                        </button>
                      </div>
                    ) : (
                      <div className="action-grid">
                        <button
                          type="button"
                          className="action-btn primary"
                          onClick={() => void approveCustomerComms(job.id, true)}
                        >
                          Approve message
                        </button>
                        <button
                          type="button"
                          className="action-btn"
                          onClick={() => void approveCustomerComms(job.id, false)}
                        >
                          Reject / hold
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <label className="field-label" htmlFor="ops-draft">
                      Draft customer message
                    </label>
                    <textarea
                      id="ops-draft"
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder="ETA confirm, access notes, overnight window…"
                    />
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn"
                        disabled={!draftMsg.trim()}
                        onClick={async () => {
                          await setPendingCustomerMessage(job.id, draftMsg)
                          setDraftMsg('')
                        }}
                      >
                        Queue for approval
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="section-label">Brandy checklist (Project)</div>
            <div className="card stack-gap">
              {CHECKLIST_ROWS.map((row) => {
                if (row.kind === 'text') {
                  const value = String(job.opsChecklist[row.key] ?? '')
                  return (
                    <label key={row.key} className="field-label" style={{ display: 'block' }}>
                      {row.label}
                      <input
                        style={{ marginTop: 6, width: '100%' }}
                        defaultValue={value}
                        key={`${job.id}-${row.key}-${value}`}
                        onBlur={(e) => {
                          if (e.target.value !== value) {
                            void patchOpsChecklist(job.id, { [row.key]: e.target.value })
                          }
                        }}
                      />
                    </label>
                  )
                }
                const on = Boolean(job.opsChecklist[row.key])
                return (
                  <button
                    key={row.key}
                    type="button"
                    className="btn crew-pick"
                    onClick={() => void patchOpsChecklist(job.id, { [row.key]: !on })}
                  >
                    <span className="crew-pick-name">{row.label}</span>
                    <span className={`pill ${on ? 'pill-green' : 'pill-muted'}`}>
                      {on ? 'Done' : 'Open'}
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        ) : null}

        {!isOps ? (
          <Link className="btn btn-primary" to={`/jobs/${job.id}/tonight`} style={{ marginBottom: 12 }}>
            Tonight&apos;s checklist{next ? ` · Next: ${next.label}` : ''}
          </Link>
        ) : null}

        {!isOps ? (
          <div className="action-grid">
            <Link className="action-btn" to={`/jobs/${job.id}/pre-job`}>
              Pre-job planning
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/active`}>
              Start / Active job
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/crew`}>
              Roles &amp; crew
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/inventory`}>
              Inventory
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/photos`}>
              Photos &amp; checklist
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/field-log`}>
              Daily field log
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/pack`}>
              Pack list
            </Link>
            <Link className="action-btn" to={`/jobs/${job.id}/vehicle`}>
              Vehicle pre-trip
            </Link>
            <Link className="action-btn full" to={`/jobs/${job.id}/closeout`}>
              Post-job closeout
            </Link>
          </div>
        ) : null}

        <div className="section-label">Schedule &amp; site</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Window</dt>
              <dd>
                <strong>{formatWindowTimes(job.installWindowStart, job.installWindowEnd)}</strong>
                <div className="muted">
                  {formatWindowDates(job.installWindowStart, job.installWindowEnd)} · {badge}
                </div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Address</dt>
              <dd>
                {job.address}, {job.cityStateZip}
                <div>
                  <a href={mapsUrl(job.address, job.cityStateZip)} target="_blank" rel="noreferrer">
                    Open navigation
                  </a>
                </div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Building</dt>
              <dd>{job.buildingNotes}</dd>
            </div>
            <div className="kv-row">
              <dt>Truck access</dt>
              <dd>{job.truckAccess}</dd>
            </div>
            <div className="kv-row">
              <dt>Security</dt>
              <dd>{job.securityCheckIn}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Estimate context (Deal)</div>
        <div className="card brief-highlight">
          <dl className="kv">
            <div className="kv-row">
              <dt>Estimator</dt>
              <dd>{job.estimatorName}</dd>
            </div>
            <div className="kv-row">
              <dt>Overnight</dt>
              <dd>
                <span className={`pill ${job.overnight ? 'pill-night' : 'pill-day'}`}>
                  {job.overnight ? 'Overnight / hotel' : 'Day shift'}
                </span>
                <div className="muted" style={{ marginTop: 4 }}>
                  {job.workWindow}
                </div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>SF / LF / base</dt>
              <dd>
                <strong>
                  {job.measurements.sqFt} SF · {job.measurements.linearFtBase} LF ·{' '}
                  {job.measurements.baseHeightIn}&quot;
                </strong>
                {dealEstimate ? (
                  <div className="muted" style={{ marginTop: 4 }}>
                    HubSpot Deal {dealEstimate.dealId} · sample read (mock)
                  </div>
                ) : null}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Kits</dt>
              <dd>
                <strong>6045 ×{job.kits.floor6045}</strong> floor ·{' '}
                <strong>6010 ×{job.kits.base6010}</strong> base
                <div className="muted">{job.kits.color}</div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Equipment</dt>
              <dd>Removal by {equipmentLabel(job.equipmentRemoval)}</dd>
            </div>
            <div className="kv-row">
              <dt>Crew size</dt>
              <dd>Approved {job.approvedCrewSize}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Timing</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Shop leave</dt>
              <dd>{job.timing.shopDeparture}</dd>
            </div>
            <div className="kv-row">
              <dt>ETA</dt>
              <dd>{job.timing.expectedArrival}</dd>
            </div>
            <div className="kv-row">
              <dt>Call on way</dt>
              <dd>{job.timing.callOnWay}</dd>
            </div>
            <div className="kv-row">
              <dt>Off floor by</dt>
              <dd>{job.timing.offFloorBy}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Contacts</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>On-site</dt>
              <dd>
                {job.onSiteContact.name} — {job.onSiteContact.role}
                <div>
                  <a href={telHref(job.onSiteContact.phone)}>{job.onSiteContact.phone}</a>
                </div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Secondary</dt>
              <dd>
                {job.secondaryContact.name} — {job.secondaryContact.role}
                <div>
                  <a href={telHref(job.secondaryContact.phone)}>{job.secondaryContact.phone}</a>
                </div>
              </dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Scope</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Job type</dt>
              <dd>{job.jobType}</dd>
            </div>
            <div className="kv-row">
              <dt>Areas</dt>
              <dd>{job.areas}</dd>
            </div>
            <div className="kv-row">
              <dt>Description</dt>
              <dd>{job.description}</dd>
            </div>
            <div className="kv-row">
              <dt>Floor issues</dt>
              <dd>{job.floorProblems}</dd>
            </div>
            <div className="kv-row">
              <dt>Special notes</dt>
              <dd>{job.specialNotes}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Assigned crew</div>
        <div className="card">
          {crew.map((c) => (
            <div className="crew-row" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <div className="muted">{c.role}</div>
              </div>
              <span className={`pill ${c.onSite ? 'pill-green' : 'pill-muted'}`}>
                {c.onSite ? 'On site' : 'Not on site'}
              </span>
            </div>
          ))}
        </div>
      </div>
      <BottomNav mode={isOps ? 'root' : 'job'} jobId={isOps ? undefined : job.id} />
    </div>
  )
}
