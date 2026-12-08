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
import { nextOpenStep } from '../lib/jobFlow'

export function JobBrief() {
  const { id = '' } = useParams()
  const { getJob, crew: allCrew } = useApp()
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
  const badge = windowBadge(job.installWindowStart, job.installWindowEnd)
  const next = nextOpenStep(job)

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

        <Link className="btn btn-primary" to={`/jobs/${job.id}/tonight`} style={{ marginBottom: 12 }}>
          Tonight&apos;s checklist{next ? ` · Next: ${next.label}` : ''}
        </Link>

        <div className="action-grid">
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
            <div className="kv-row">
              <dt>Equipment</dt>
              <dd>Removal by {equipmentLabel(job.equipmentRemoval)}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Measurements</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Sq ft</dt>
              <dd>{job.measurements.sqFt}</dd>
            </div>
            <div className="kv-row">
              <dt>Linear base</dt>
              <dd>{job.measurements.linearFtBase} ft</dd>
            </div>
            <div className="kv-row">
              <dt>Base height</dt>
              <dd>{job.measurements.baseHeightIn}&quot;</dd>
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
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
