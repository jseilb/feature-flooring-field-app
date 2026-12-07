import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import type { PhotoPhase } from '../types'

const PHASES: PhotoPhase[] = ['before', 'during', 'after']

export function Photos() {
  const { id = '' } = useParams()
  const { getJob, addPhoto, toggleChecklist } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)
  const [phase, setPhase] = useState<PhotoPhase>('before')
  const [caption, setCaption] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  async function onFile(file: File | undefined) {
    if (!file || !job) return
    const reader = new FileReader()
    reader.onload = () => {
      void addPhoto(job.id, phase, caption, String(reader.result ?? ''))
      setCaption('')
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
          ← Brief
        </button>
        <div className="page-header">
          <div>
            <h1>Photos &amp; checklist</h1>
            <p className="page-sub">{job.projectNo}</p>
          </div>
        </div>

        <div className="section-label">Capture</div>
        <div className="segment">
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              className={phase === p ? 'active' : undefined}
              onClick={() => setPhase(p)}
            >
              {p}
            </button>
          ))}
        </div>
        <label className="field-label" htmlFor="caption">
          Caption
        </label>
        <input
          id="caption"
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="What are we looking at?"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <div style={{ marginTop: 10 }} className="stack-gap">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            Take / upload photo
          </button>
        </div>

        <div className="section-label">Gallery</div>
        <div className="photo-grid">
          {job.photos.map((p) => (
            <div className="photo-card" key={p.id}>
              {p.dataUrl ? (
                <img src={p.dataUrl} alt={p.caption} />
              ) : (
                <div className="ph">No image data</div>
              )}
              <div className="cap">
                <span className="pill pill-muted">{p.phase}</span>
                <div style={{ marginTop: 6 }}>{p.caption}</div>
              </div>
            </div>
          ))}
        </div>
        {job.photos.length === 0 ? <p className="muted">No photos yet.</p> : null}

        <div className="section-label">Flooring checklist · {job.jobType}</div>
        <div className="card">
          {job.checklist.map((c) => (
            <div className="check-row" key={c.id}>
              <button
                type="button"
                className={`check-box ${c.done ? 'on' : ''}`}
                onClick={() => void toggleChecklist(job.id, c.id)}
                aria-pressed={c.done}
              >
                {c.done ? '✓' : ''}
              </button>
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
