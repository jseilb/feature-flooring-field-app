import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { preJobMissingLabels, preJobPlanningComplete } from '../lib/preJob'
import type { PreJobPlanning as PreJobPlanningState, TriState } from '../types'

function PlanningToggle({
  label,
  on,
  onToggle,
  hint,
}: {
  label: string
  on: boolean
  onToggle: () => void
  hint?: string
}) {
  return (
    <button type="button" className={`check-row tap-row ${on ? 'on' : ''}`} onClick={onToggle}>
      <span className={`check-box ${on ? 'on' : ''}`}>{on ? '✓' : ''}</span>
      <span>
        <strong>{label}</strong>
        {hint ? <div className="muted">{hint}</div> : null}
      </span>
    </button>
  )
}

function PlanningTri({
  label,
  value,
  onChange,
}: {
  label: string
  value: TriState
  onChange: (v: TriState) => void
}) {
  return (
    <div className="card" style={{ marginBottom: 10 }}>
      <div className="field-label" style={{ marginTop: 0 }}>
        {label}
      </div>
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
      {value === 'no' ? (
        <p className="hint" style={{ color: 'var(--net)' }}>
          Notify sales/ops — crew size mismatch with approved plan.
        </p>
      ) : null}
    </div>
  )
}

export function PreJobPlanning() {
  const { id = '' } = useParams()
  const { getJob, patchJob } = useApp()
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

  const p = job.preJobPlanning
  const complete = preJobPlanningComplete(job)
  const missing = preJobMissingLabels(job)
  const crewOnJob = job.assignedCrewIds.length

  async function setPlanning(patch: Partial<PreJobPlanningState>) {
    await patchJob(job!.id, {
      preJobPlanning: { ...job!.preJobPlanning, ...patch },
    })
  }

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}/tonight`)}>
          ← Tonight&apos;s checklist
        </button>
        <div className="page-header">
          <div>
            <h1>Pre-job planning</h1>
            <p className="page-sub">
              {job.projectNo} · Must finish before En Route
            </p>
          </div>
          <span className={`pill ${complete ? 'pill-green' : 'pill-night'}`}>
            {complete ? 'Ready' : 'Blocked'}
          </span>
        </div>

        {!complete ? (
          <div className="card gate-card">
            <strong>Still needed</strong>
            <ul className="gate-list">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="hint">Planning complete — En Route unlocked.</p>
        )}

        <div className="section-label">Scope &amp; crew</div>
        <div className="card">
          <PlanningToggle
            label="Scope reviewed"
            on={p.scopeReviewed}
            onToggle={() => void setPlanning({ scopeReviewed: !p.scopeReviewed })}
            hint={job.areas}
          />
          <PlanningToggle
            label="Special circumstances OK"
            on={p.specialCircumstancesOk}
            onToggle={() => void setPlanning({ specialCircumstancesOk: !p.specialCircumstancesOk })}
            hint={job.specialNotes || 'None noted'}
          />
        </div>

        <PlanningTri
          label={`Crew plan matches approved size (${job.approvedCrewSize} approved · ${crewOnJob} assigned)`}
          value={p.crewPlanMatchesApproved}
          onChange={(v) => void setPlanning({ crewPlanMatchesApproved: v })}
        />

        <div className="section-label">Materials &amp; equipment</div>
        <div className="card">
          <PlanningToggle
            label="Materials staged"
            on={p.materialsStaged}
            onToggle={() => void setPlanning({ materialsStaged: !p.materialsStaged })}
            hint={`6045 ×${job.kits.floor6045} · 6010 ×${job.kits.base6010} · ${job.kits.color}`}
          />
          <PlanningToggle
            label="Equipment loaded"
            on={p.equipmentLoaded}
            onToggle={() => void setPlanning({ equipmentLoaded: !p.equipmentLoaded })}
          />
          <PlanningToggle
            label="Specialty items ready"
            on={p.specialtyItemsReady}
            onToggle={() => void setPlanning({ specialtyItemsReady: !p.specialtyItemsReady })}
          />
        </div>

        <div className="section-label">Customer confirm</div>
        <div className="card">
          <PlanningToggle
            label="Day-before customer confirm"
            on={p.customerConfirmed}
            onToggle={() => void setPlanning({ customerConfirmed: !p.customerConfirmed })}
            hint={`${job.onSiteContact.name} · ${job.onSiteContact.phone}`}
          />
          <label className="field-label" htmlFor="eta">
            ETA window (required)
          </label>
          <input
            id="eta"
            type="text"
            value={p.etaWindow}
            placeholder="e.g. 06:00–07:00"
            onChange={(e) => void setPlanning({ etaWindow: e.target.value })}
          />
        </div>

        <div className="section-label">Risk</div>
        <label className="field-label" htmlFor="risk">
          Risk notes
        </label>
        <textarea
          id="risk"
          value={p.riskNotes}
          placeholder="Access, security, overnight neighbors…"
          onChange={(e) => void setPlanning({ riskNotes: e.target.value })}
        />
        <div className="card" style={{ marginTop: 10 }}>
          <PlanningToggle
            label="Escalate to Brandy"
            on={p.escalateToBrandy}
            onToggle={() => void setPlanning({ escalateToBrandy: !p.escalateToBrandy })}
            hint="Flag if risk needs ops lead review"
          />
        </div>

        {complete ? (
          <Link className="btn btn-primary" to={`/jobs/${job.id}/active`} style={{ marginTop: 16 }}>
            Continue to Active / En Route
          </Link>
        ) : (
          <button type="button" className="btn" disabled style={{ marginTop: 16 }}>
            Complete all gates to unlock En Route
          </button>
        )}
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
