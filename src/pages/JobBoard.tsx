import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { BrandMark } from '../components/BrandMark'
import { MonthCalendar } from '../components/MonthCalendar'
import { useApp } from '../context/AppContext'
import {
  activeLabel,
  dayKey,
  formatWindowDates,
  formatWindowTimes,
  jobsForDay,
  pipelineLabel,
  windowBadge,
} from '../lib/format'
import { flowProgress, nextOpenStep } from '../lib/jobFlow'
import type { Job } from '../types'

function JobCard({ job, showOpsHints }: { job: Job; showOpsHints?: boolean }) {
  const badge = windowBadge(job.installWindowStart, job.installWindowEnd)
  const next = nextOpenStep(job)
  const progress = flowProgress(job)
  const needsBoard =
    showOpsHints &&
    (job.pipelineStage === 'scheduled' || job.pipelineStage === 'new_job') &&
    !job.scheduledByUserId
  const needsComms =
    showOpsHints && Boolean(job.pendingCustomerMessage) && job.customerCommsApproved !== true

  return (
    <Link to={`/jobs/${job.id}`} className="card-button" style={{ textDecoration: 'none' }}>
      <div className="job-card-top">
        <span className="pill pill-maroon">{job.projectNo}</span>
        <span className={`pill ${badge === 'Overnight' ? 'pill-night' : 'pill-day'}`}>{badge}</span>
      </div>
      <div className="window-block">
        <div className="window-times">{formatWindowTimes(job.installWindowStart, job.installWindowEnd)}</div>
        <div className="window-dates">{formatWindowDates(job.installWindowStart, job.installWindowEnd)}</div>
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
      <div className="tag-row">
        <span className="pill pill-muted">{activeLabel(job.activeStatus)}</span>
        {pipelineLabel(job.pipelineStage) !== activeLabel(job.activeStatus) ? (
          <span className="pill pill-outline">{pipelineLabel(job.pipelineStage)}</span>
        ) : null}
        <span className="pill pill-muted">{job.jobType}</span>
        {needsBoard ? <span className="pill pill-maroon">Needs board</span> : null}
        {needsComms ? <span className="pill pill-maroon">Comms approval</span> : null}
      </div>
      {next && job.activeStatus !== 'completed' && !showOpsHints ? (
        <div className="flow-hint">
          Tonight&apos;s path · {progress.done}/{progress.total} · Next: {next.label}
        </div>
      ) : null}
    </Link>
  )
}

export function JobBoard() {
  const { user, jobs, online } = useApp()
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const now = new Date()
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [selectedKey, setSelectedKey] = useState(dayKey(now))
  const isOps = user?.appRole === 'ops'

  const mine = isOps
    ? jobs
    : jobs.filter((j) => (user ? j.assignedCrewIds.includes(user.id) : true))
  const inMotion = mine.filter((j) => j.activeStatus && j.activeStatus !== 'completed')

  const markedKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const job of mine) {
      const start = new Date(job.installWindowStart)
      const end = new Date(job.installWindowEnd)
      const cursorDay = new Date(start.getFullYear(), start.getMonth(), start.getDate())
      const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
      while (cursorDay <= last) {
        keys.add(dayKey(cursorDay))
        cursorDay.setDate(cursorDay.getDate() + 1)
      }
    }
    return keys
  }, [mine])

  const dayJobs = jobsForDay(mine, selectedKey)
  // Prefer the job that starts this calendar day (one job / night); fall back to overnight carryover.
  const startingToday = dayJobs.filter((j) => dayKey(j.installWindowStart) === selectedKey)
  const tonight = startingToday[0] ?? dayJobs[0]
  const board = mine.filter((j) => !j.activeStatus || j.activeStatus === 'completed')

  return (
    <div className="app-shell">
      <div className="page">
        <div className="page-header">
          <div className="brand-row">
            <BrandMark variant="mark" />
            <div>
              <h1>{isOps ? 'Ops board' : 'Crew jobs'}</h1>
              <p className="page-sub">
                {user?.name} · {user?.title}
                {isOps ? ' · schedule & customer comms' : ' · one job / night'}
              </p>
            </div>
          </div>
          <span className={`online-pill ${online ? '' : 'off'}`}>
            {online ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="view-toggle" role="tablist" aria-label="Board view">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'calendar'}
            className={view === 'calendar' ? 'active' : undefined}
            onClick={() => setView('calendar')}
          >
            Calendar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'list'}
            className={view === 'list' ? 'active' : undefined}
            onClick={() => setView('list')}
          >
            List
          </button>
        </div>

        {view === 'calendar' ? (
          <>
            <MonthCalendar
              year={cursor.year}
              month={cursor.month}
              selectedKey={selectedKey}
              markedKeys={markedKeys}
              onSelect={setSelectedKey}
              onPrevMonth={() =>
                setCursor((c) => {
                  const d = new Date(c.year, c.month - 1, 1)
                  return { year: d.getFullYear(), month: d.getMonth() }
                })
              }
              onNextMonth={() =>
                setCursor((c) => {
                  const d = new Date(c.year, c.month + 1, 1)
                  return { year: d.getFullYear(), month: d.getMonth() }
                })
              }
            />

            <div className="section-label">
              {new Date(selectedKey + 'T12:00:00').toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </div>

            {tonight ? (
              <>
                <JobCard job={tonight} showOpsHints={isOps} />
                {!isOps ? (
                  <Link className="btn btn-primary" to={`/jobs/${tonight.id}/tonight`}>
                    Start tonight&apos;s checklist
                  </Link>
                ) : (
                  <Link className="btn btn-primary" to={`/jobs/${tonight.id}`}>
                    Open ops brief
                  </Link>
                )}
                {startingToday.length > 1 ? (
                  <p className="hint">
                    Extra start same day — crews normally run one job per night.
                  </p>
                ) : null}
              </>
            ) : (
              <div className="empty-day card">
                <strong>{isOps ? 'No jobs this day' : 'No job this night'}</strong>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Tap another marked day, or switch to List.
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            {isOps ? (
              <>
                <div className="section-label">Needs ops</div>
                {mine
                  .filter(
                    (j) =>
                      ((j.pipelineStage === 'scheduled' || j.pipelineStage === 'new_job') &&
                        !j.scheduledByUserId) ||
                      (Boolean(j.pendingCustomerMessage) && j.customerCommsApproved !== true),
                  )
                  .map((j) => (
                    <JobCard key={`need-${j.id}`} job={j} showOpsHints />
                  ))}
              </>
            ) : null}

            {inMotion.length > 0 ? (
              <>
                <div className="section-label">In motion</div>
                {inMotion.map((j) => (
                  <JobCard key={j.id} job={j} showOpsHints={isOps} />
                ))}
              </>
            ) : null}

            <div className="section-label">{isOps ? 'All projects' : 'Job board'}</div>
            {board.length === 0 ? (
              <p className="muted">{isOps ? 'No projects on the board.' : 'No other jobs assigned to you.'}</p>
            ) : (
              board.map((j) => <JobCard key={j.id} job={j} showOpsHints={isOps} />)
            )}
          </>
        )}
      </div>
      <BottomNav mode="root" />
    </div>
  )
}
