import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { activeLabel, formatWindow, pipelineLabel } from '../lib/format'
import type { Job } from '../types'

function JobCard({ job }: { job: Job }) {
  return (
    <Link to={`/jobs/${job.id}`} className="card-button" style={{ textDecoration: 'none' }}>
      <div className="job-card-top">
        <span className="pill pill-maroon">{job.projectNo}</span>
        <span className="pill pill-muted">{activeLabel(job.activeStatus)}</span>
      </div>
      <div className="job-card-mid">
        <div>
          <h2>{job.customer}</h2>
          <p>
            {job.address}, {job.cityStateZip.split(',')[0]}
          </p>
        </div>
        <span className="chevron">›</span>
      </div>
      <div className="job-meta">{formatWindow(job.installWindowStart, job.installWindowEnd)}</div>
      <div className="tag-row">
        <span className="pill pill-outline">{pipelineLabel(job.pipelineStage)}</span>
        <span className="pill pill-muted">{job.jobType}</span>
      </div>
    </Link>
  )
}

export function JobBoard() {
  const { user, jobs, online } = useApp()
  const mine = jobs.filter((j) => (user ? j.assignedCrewIds.includes(user.id) : true))
  const inMotion = mine.filter(
    (j) => j.activeStatus && j.activeStatus !== 'completed',
  )
  const board = mine.filter((j) => !j.activeStatus || j.activeStatus === 'completed')

  return (
    <div className="app-shell">
      <div className="page">
        <div className="page-header">
          <div className="brand-row">
            <div className="brand-mark">FF</div>
            <div>
              <h1>Today&apos;s Jobs</h1>
              <p className="page-sub">
                {user?.name} · {user?.title}
              </p>
            </div>
          </div>
          <span className={`online-pill ${online ? '' : 'off'}`}>
            {online ? 'Online' : 'Offline'}
          </span>
        </div>

        {inMotion.length > 0 ? (
          <>
            <div className="section-label">In motion</div>
            {inMotion.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </>
        ) : null}

        <div className="section-label">Job board</div>
        {board.length === 0 ? (
          <p className="muted">No other jobs assigned to you.</p>
        ) : (
          board.map((j) => <JobCard key={j.id} job={j} />)
        )}
      </div>
      <BottomNav mode="root" />
    </div>
  )
}
