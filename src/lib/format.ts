import type { ActiveStatus, PipelineStage } from '../types'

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

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString()
}

export function mapsUrl(address: string, cityStateZip: string) {
  return `https://maps.google.com/?q=${encodeURIComponent(`${address}, ${cityStateZip}`)}`
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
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

export function equipmentLabel(v: string) {
  if (v === 'feature_flooring') return 'Feature Flooring'
  if (v === 'shared') return 'Shared'
  return 'Customer'
}
