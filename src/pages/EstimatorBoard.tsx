import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { BrandMark } from '../components/BrandMark'
import { MonthCalendar } from '../components/MonthCalendar'
import { useApp } from '../context/AppContext'
import {
  appointmentStatusLabel,
  dayKey,
  formatApptTime,
} from '../lib/format'
import type { Appointment } from '../types'

function ApptCard({ appt }: { appt: Appointment }) {
  return (
    <Link
      to={`/appointments/${appt.id}`}
      className="card-button"
      style={{ textDecoration: 'none' }}
    >
      <div className="job-card-top">
        <span className="window-times sm">{formatApptTime(appt.start, appt.end)}</span>
        <span
          className={`pill ${
            appt.status === 'confirmed'
              ? 'pill-green'
              : appt.status === 'tentative'
                ? 'pill-muted'
                : 'pill-night'
          }`}
        >
          {appointmentStatusLabel(appt.status)}
        </span>
      </div>
      <div className="job-card-mid">
        <div>
          <h2>{appt.customer}</h2>
          <p>
            {appt.cityState} · {appt.contact.name}
          </p>
        </div>
        <span className="chevron">›</span>
      </div>
      <div className="muted" style={{ marginTop: 8, fontSize: '0.88rem' }}>
        {appt.scope}
      </div>
    </Link>
  )
}

export function EstimatorBoard() {
  const { user, appointments, online } = useApp()
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const now = new Date()
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [selectedKey, setSelectedKey] = useState(dayKey(now))

  const mine = appointments.filter((a) =>
    user ? a.assignedEstimatorId === user.id : true,
  )

  const { markedKeys, counts } = useMemo(() => {
    const keys = new Set<string>()
    const map = new Map<string, number>()
    for (const a of mine) {
      const k = dayKey(a.start)
      keys.add(k)
      map.set(k, (map.get(k) ?? 0) + 1)
    }
    return { markedKeys: keys, counts: map }
  }, [mine])

  const dayAppts = mine
    .filter((a) => dayKey(a.start) === selectedKey)
    .sort((a, b) => a.start.localeCompare(b.start))

  return (
    <div className="app-shell">
      <div className="page">
        <div className="page-header">
          <div className="brand-row">
            <BrandMark variant="mark" />
            <div>
              <h1>Appointments</h1>
              <p className="page-sub">
                {user?.name} · estimator · site visits
              </p>
            </div>
          </div>
          <span className={`online-pill ${online ? '' : 'off'}`}>
            {online ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="view-toggle" role="tablist" aria-label="Appointments view">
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
              counts={counts}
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
              })}{' '}
              · {dayAppts.length} visit{dayAppts.length === 1 ? '' : 's'}
            </div>
            {dayAppts.length === 0 ? (
              <div className="empty-day card">
                <strong>No appointments</strong>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Tap a marked day — estimators often have several stops.
                </p>
              </div>
            ) : (
              dayAppts.map((a) => <ApptCard key={a.id} appt={a} />)
            )}
          </>
        ) : (
          <>
            <div className="section-label">Upcoming</div>
            {mine.length === 0 ? (
              <p className="muted">No appointments assigned.</p>
            ) : (
              mine.map((a) => <ApptCard key={a.id} appt={a} />)
            )}
          </>
        )}
      </div>
      <BottomNav mode="estimator" />
    </div>
  )
}
