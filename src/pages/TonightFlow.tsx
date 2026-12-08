import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import {
  equipmentLabel,
  formatWindowDates,
  formatWindowTimes,
  windowBadge,
} from '../lib/format'
import {
  closeoutBlockers,
  enRouteBlockers,
  flowProgress,
  nextOpenStep,
  TONIGHT_STEPS,
} from '../lib/jobFlow'

export function TonightFlow() {
  const { id = '' } = useParams()
  const { getJob } = useApp()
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

  const progress = flowProgress(job)
  const next = nextOpenStep(job)
  const blockers = closeoutBlockers(job)
  const enRoute = enRouteBlockers(job)
  const badge = windowBadge(job.installWindowStart, job.installWindowEnd)

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate('/')}>
          ← Job board
        </button>
        <div className="page-header">
          <div>
            <h1>Tonight&apos;s checklist</h1>
            <p className="page-sub">
              {job.projectNo} · {job.customer}
            </p>
          </div>
          <span className={`pill ${badge === 'Overnight' ? 'pill-night' : 'pill-day'}`}>{badge}</span>
        </div>

        <div className="window-block highlight">
          <div className="window-times">
            {formatWindowTimes(job.installWindowStart, job.installWindowEnd)}
          </div>
          <div className="window-dates">
            {formatWindowDates(job.installWindowStart, job.installWindowEnd)}
          </div>
        </div>

        <div className="section-label">Pre-job brief (from NJR)</div>
        <div className="card brief-highlight">
          <dl className="kv">
            <div className="kv-row">
              <dt>Estimator</dt>
              <dd>{job.estimatorName}</dd>
            </div>
            <div className="kv-row">
              <dt>Overnight</dt>
              <dd>{job.overnight ? 'Yes · hotel' : 'No · day'}</dd>
            </div>
            <div className="kv-row">
              <dt>SF / LF / base</dt>
              <dd>
                {job.measurements.sqFt} SF · {job.measurements.linearFtBase} LF ·{' '}
                {job.measurements.baseHeightIn}&quot;
              </dd>
            </div>
            <div className="kv-row">
              <dt>Kits</dt>
              <dd>
                6045 ×{job.kits.floor6045} · 6010 ×{job.kits.base6010}
                <div className="muted">{job.kits.color}</div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Equip removal</dt>
              <dd>{equipmentLabel(job.equipmentRemoval)}</dd>
            </div>
          </dl>
          <Link className="btn" to={`/jobs/${job.id}`} style={{ marginTop: 8 }}>
            Open full brief
          </Link>
        </div>

        {enRoute.length > 0 ? (
          <div className="card gate-card">
            <strong>Before En Route</strong>
            <ul className="gate-list">
              {enRoute.map((b) => (
                <li key={b.id}>
                  <Link to={b.path(job.id)}>{b.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="progress-bar" aria-label="Checklist progress">
          <div
            className="progress-fill"
            style={{ width: `${(progress.done / progress.total) * 100}%` }}
          />
        </div>
        <p className="hint" style={{ marginTop: 6 }}>
          {progress.done} of {progress.total} steps done
        </p>

        {next ? (
          <Link className="btn btn-primary" to={next.path(job.id)} style={{ marginTop: 12 }}>
            Next: {next.label}
          </Link>
        ) : (
          <p className="hint">All steps complete.</p>
        )}

        <div className="section-label">Guided path</div>
        <div className="stack-gap">
          {TONIGHT_STEPS.map((step, i) => {
            const done = step.done(job)
            const isNext = next?.id === step.id
            return (
              <Link
                key={step.id}
                to={step.path(job.id)}
                className={`flow-step ${done ? 'done' : ''} ${isNext ? 'next' : ''}`}
              >
                <span className="flow-num">{done ? '✓' : i + 1}</span>
                <span className="flow-body">
                  <strong>{step.label}</strong>
                  {step.requiredForCloseout ? (
                    <span className="muted"> Required for closeout</span>
                  ) : null}
                </span>
                <span className="chevron">›</span>
              </Link>
            )
          })}
        </div>

        {blockers.length > 0 ? (
          <>
            <div className="section-label">Closeout gates</div>
            <div className="card gate-card">
              <p style={{ marginTop: 0 }}>
                Can&apos;t finish closeout until these are done:
              </p>
              <ul className="gate-list">
                {blockers.map((b) => (
                  <li key={b.id}>
                    <Link to={b.path(job.id)}>{b.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <Link className="btn btn-primary" to={`/jobs/${job.id}/closeout`} style={{ marginTop: 16 }}>
            Go to closeout
          </Link>
        )}
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
