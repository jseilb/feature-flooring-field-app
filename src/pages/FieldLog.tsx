import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { DELAY_CODES } from '../lib/delayCodes'
import { formatWhen } from '../lib/format'
import type { DelayCode } from '../types'

export function FieldLog() {
  const { id = '' } = useParams()
  const { getJob, saveFieldLog, addPhoto } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const fileRef = useRef<HTMLInputElement>(null)

  const [workDone, setWorkDone] = useState('')
  const [crewOnSite, setCrewOnSite] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [ot, setOt] = useState(0)
  const [materials, setMaterials] = useState('')
  const [customerTalk, setCustomerTalk] = useState('')
  const [delays, setDelays] = useState<DelayCode[]>([])
  const [delayNotes, setDelayNotes] = useState('')
  const [photoIds, setPhotoIds] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  function toggleDelay(code: DelayCode) {
    setDelays((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))
  }

  async function onPhoto(file: File) {
    const reader = new FileReader()
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    const photoId = await addPhoto(job!.id, 'during', `Field log · ${file.name}`, dataUrl)
    if (photoId) setPhotoIds((ids) => [photoId, ...ids])
    setMsg('Photo attached to field log')
    setTimeout(() => setMsg(''), 2000)
  }

  async function submit() {
    setErr('')
    if (!workDone.trim()) {
      setErr('Describe work done.')
      return
    }
    if (!startTime.trim() || !endTime.trim()) {
      setErr('Enter start and end times.')
      return
    }
    if (photoIds.length === 0) {
      setErr('Add at least one required photo.')
      return
    }
    await saveFieldLog(job!.id, {
      workDone: workDone.trim(),
      crewOnSite: crewOnSite.trim() || 'See crew roster',
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      overtimeHours: ot,
      materialsUsed: materials.trim(),
      customerTalk: customerTalk.trim(),
      delayCodes: delays,
      delayNotes: delayNotes.trim(),
      photoIds,
    })
    setMsg('Field log saved · HubSpot outbox')
    setWorkDone('')
    setCrewOnSite('')
    setStartTime('')
    setEndTime('')
    setOt(0)
    setMaterials('')
    setCustomerTalk('')
    setDelays([])
    setDelayNotes('')
    setPhotoIds([])
    setTimeout(() => setMsg(''), 2500)
  }

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}/tonight`)}>
          ← Tonight&apos;s checklist
        </button>
        <div className="page-header">
          <div>
            <h1>Daily field log</h1>
            <p className="page-sub">
              {job.projectNo} · End of shift
            </p>
          </div>
          <span className="pill pill-maroon">{job.dailyFieldLogs.length} logged</span>
        </div>

        <div className="section-label">Work done</div>
        <textarea
          value={workDone}
          onChange={(e) => setWorkDone(e.target.value)}
          placeholder="What got finished today…"
        />

        <div className="section-label">Crew &amp; times</div>
        <label className="field-label" htmlFor="crew">
          Crew on site
        </label>
        <input
          id="crew"
          type="text"
          value={crewOnSite}
          onChange={(e) => setCrewOnSite(e.target.value)}
          placeholder="Names / count"
        />
        <div className="measure-grid" style={{ marginTop: 10 }}>
          <div>
            <label className="field-label" htmlFor="start">
              Start
            </label>
            <input
              id="start"
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="06:00"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="end">
              End
            </label>
            <input
              id="end"
              type="text"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              placeholder="16:00"
            />
          </div>
        </div>
        <label className="field-label" htmlFor="ot">
          OT hours
        </label>
        <div className="stepper-inline">
          <button type="button" className="btn" style={{ width: 56 }} onClick={() => setOt((n) => Math.max(0, n - 0.5))}>
            −
          </button>
          <strong>{ot}</strong>
          <button type="button" className="btn" style={{ width: 56 }} onClick={() => setOt((n) => n + 0.5)}>
            +
          </button>
        </div>

        <div className="section-label">Materials &amp; customer</div>
        <textarea
          value={materials}
          onChange={(e) => setMaterials(e.target.value)}
          placeholder="Materials used / returned…"
        />
        <textarea
          style={{ marginTop: 10 }}
          value={customerTalk}
          onChange={(e) => setCustomerTalk(e.target.value)}
          placeholder="Customer conversation…"
        />

        <div className="section-label">Delay codes</div>
        <div className="chip-grid">
          {DELAY_CODES.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`chip ${delays.includes(d.id) ? 'on' : ''}`}
              onClick={() => toggleDelay(d.id)}
            >
              {d.label}
            </button>
          ))}
        </div>
        {delays.length > 0 ? (
          <textarea
            style={{ marginTop: 10 }}
            value={delayNotes}
            onChange={(e) => setDelayNotes(e.target.value)}
            placeholder="Delay details…"
          />
        ) : null}

        <div className="section-label">Required photos</div>
        <div className="card">
          <p className="muted" style={{ marginTop: 0 }}>
            At least one photo required before submit ({photoIds.length} attached).
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void onPhoto(file)
              e.target.value = ''
            }}
          />
          <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
            Add field photo
          </button>
        </div>

        {err ? <p className="hint" style={{ color: 'var(--danger)' }}>{err}</p> : null}
        {msg ? <p className="hint">{msg}</p> : null}

        <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => void submit()}>
          Submit field log (outbox → HubSpot stub)
        </button>

        {job.dailyFieldLogs.length > 0 ? (
          <>
            <div className="section-label">Prior logs</div>
            <div className="card">
              {job.dailyFieldLogs.map((log) => (
                <div className="note-item" key={log.id}>
                  <div className="who">
                    {log.author} · {formatWhen(log.createdAt)} · {log.startTime}–{log.endTime}
                  </div>
                  <div>{log.workDone}</div>
                  {log.delayCodes.length > 0 ? (
                    <div className="muted" style={{ marginTop: 4 }}>
                      Delays: {log.delayCodes.join(', ')}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
