import type { ActiveStatus, AppointmentStatus, Job, PipelineStage } from '../types'

export function formatWindow(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }
  return `${s.toLocaleString(undefined, opts)} → ${e.toLocaleString(undefined, opts)}`
}

/** Large, obvious install window: times first, then date range. */
export function formatWindowTimes(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  const timeOpts: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
  }
  return `${s.toLocaleString(undefined, timeOpts)} → ${e.toLocaleString(undefined, timeOpts)}`
}

export function formatWindowDates(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  const sameDay =
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === e.getMonth() &&
    s.getDate() === e.getDate()
  const opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
  if (sameDay) return s.toLocaleDateString(undefined, opts)
  return `${s.toLocaleDateString(undefined, opts)} → ${e.toLocaleDateString(undefined, opts)}`
}

export function isOvernightWindow(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  if (e.toDateString() !== s.toDateString()) return true
  // Same calendar day but starts evening / ends early morning
  return s.getHours() >= 18 || e.getHours() <= 8
}

export function windowBadge(start: string, end: string): 'Overnight' | 'Day' {
  return isOvernightWindow(start, end) ? 'Overnight' : 'Day'
}

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString()
}

export function formatApptTime(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }
  return `${s.toLocaleString(undefined, opts)} – ${e.toLocaleString(undefined, opts)}`
}

export function mapsUrl(address: string, cityStateZip: string) {
  return `https://maps.google.com/?q=${encodeURIComponent(`${address}, ${cityStateZip}`)}`
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

export function mailtoHref(email: string) {
  return `mailto:${email}`
}

export function activeLabel(status: ActiveStatus | null): string {
  switch (status) {
    case 'en_route':
      return 'En Route'
    case 'on_site':
      return 'On Site'
    case 'in_progress':
      return 'In Progress'
    case 'completed':
      return 'Completed'
    default:
      return 'Not Started'
  }
}

export function pipelineLabel(stage: PipelineStage): string {
  switch (stage) {
    case 'new_job':
      return 'New Job'
    case 'scheduled':
      return 'Scheduled'
    case 'on_job_board':
      return 'On the Job Board'
    case 'in_progress':
      return 'In Progress'
    case 'completed_awaiting_closeout':
      return 'Awaiting Closeout'
    case 'punchlist':
      return 'Punchlist'
    case 'invoiced':
      return 'Invoiced'
    case 'paid_closed':
      return 'Paid & Closed'
  }
}

export function appointmentStatusLabel(status: AppointmentStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmed'
    case 'tentative':
      return 'Tentative'
    case 'rescheduling':
      return 'Rescheduling'
  }
}

export function equipmentLabel(v: string) {
  if (v === 'feature_flooring') return 'Feature Flooring'
  if (v === 'shared') return 'Shared'
  return 'Customer'
}

/** Calendar day key in local timezone YYYY-MM-DD */
export function dayKey(d: Date | string) {
  const x = typeof d === 'string' ? new Date(d) : d
  const y = x.getFullYear()
  const m = String(x.getMonth() + 1).padStart(2, '0')
  const day = String(x.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseDayKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Jobs that touch this calendar day (overnight windows count on both nights). */
export function jobsForDay(jobs: Job[], key: string): Job[] {
  return jobs.filter((j) => {
    const start = new Date(j.installWindowStart)
    const end = new Date(j.installWindowEnd)
    // Walk each local calendar day from start through end (inclusive of overnight end morning)
    const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
    while (cursor <= last) {
      if (dayKey(cursor) === key) return true
      cursor.setDate(cursor.getDate() + 1)
    }
    return false
  })
}

export function monthMatrix(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1)
  const startPad = first.getDay() // Sun=0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (Date | null)[] = []
  for (let i = 0; i < startPad; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))
  while (cells.length % 7 !== 0) cells.push(null)
  const rows: (Date | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
}

export function weekDays(anchor: Date): Date[] {
  const start = new Date(anchor)
  start.setDate(anchor.getDate() - anchor.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}
