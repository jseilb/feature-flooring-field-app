import { preJobPlanningComplete } from './preJob'
import type { Job } from '../types'

export type FlowStepId =
  | 'brief'
  | 'pre_job'
  | 'vehicle'
  | 'pack'
  | 'en_route'
  | 'on_site'
  | 'inventory'
  | 'photos'
  | 'field_log'
  | 'closeout'

export interface FlowStep {
  id: FlowStepId
  label: string
  path: (jobId: string) => string
  done: (job: Job) => boolean
  requiredForCloseout?: boolean
  /** Must complete before En Route */
  requiredForEnRoute?: boolean
}

export const TONIGHT_STEPS: FlowStep[] = [
  {
    id: 'brief',
    label: 'Pre-job brief',
    path: (id) => `/jobs/${id}`,
    done: () => true,
  },
  {
    id: 'pre_job',
    label: 'Pre-job planning',
    path: (id) => `/jobs/${id}/pre-job`,
    done: (job) => preJobPlanningComplete(job),
    requiredForEnRoute: true,
  },
  {
    id: 'vehicle',
    label: 'Vehicle pre-trip',
    path: (id) => `/jobs/${id}/vehicle`,
    done: (job) => job.vehicleChecks.every((v) => v.ok !== null),
    requiredForCloseout: true,
  },
  {
    id: 'pack',
    label: 'Pack list',
    path: (id) => `/jobs/${id}/pack`,
    done: (job) => job.packList.every((p) => p.packed),
    requiredForCloseout: true,
  },
  {
    id: 'en_route',
    label: 'En route',
    path: (id) => `/jobs/${id}/active`,
    done: (job) =>
      !!job.activeStatus &&
      ['en_route', 'on_site', 'in_progress', 'completed'].includes(job.activeStatus),
  },
  {
    id: 'on_site',
    label: 'On site + site ready',
    path: (id) => `/jobs/${id}/active`,
    done: (job) =>
      !!job.activeStatus &&
      ['on_site', 'in_progress', 'completed'].includes(job.activeStatus) &&
      job.siteReady !== null,
    requiredForCloseout: true,
  },
  {
    id: 'inventory',
    label: 'Inventory counts',
    path: (id) => `/jobs/${id}/inventory`,
    done: (job) => job.inventory.some((l) => l.used > 0 || l.returned > 0 || l.damaged > 0),
  },
  {
    id: 'photos',
    label: 'Photos & checklist',
    path: (id) => `/jobs/${id}/photos`,
    done: (job) =>
      job.photos.some((p) => p.phase === 'before') &&
      job.photos.some((p) => p.phase === 'after') &&
      job.checklist.every((c) => c.done),
    requiredForCloseout: true,
  },
  {
    id: 'field_log',
    label: 'Daily field log',
    path: (id) => `/jobs/${id}/field-log`,
    done: (job) => job.dailyFieldLogs.length > 0,
    requiredForCloseout: true,
  },
  {
    id: 'closeout',
    label: 'Closeout',
    path: (id) => `/jobs/${id}/closeout`,
    done: (job) =>
      job.activeStatus === 'completed' &&
      !!job.closeoutNotes.trim() &&
      job.changeOrderEscalated !== null &&
      job.scopeComplete !== null,
  },
]

export function nextOpenStep(job: Job): FlowStep | undefined {
  return TONIGHT_STEPS.find((s) => !s.done(job))
}

export function closeoutBlockers(job: Job): FlowStep[] {
  return TONIGHT_STEPS.filter((s) => s.requiredForCloseout && !s.done(job))
}

export function enRouteBlockers(job: Job): FlowStep[] {
  return TONIGHT_STEPS.filter((s) => s.requiredForEnRoute && !s.done(job))
}

export function canGoEnRoute(job: Job): boolean {
  return enRouteBlockers(job).length === 0
}

export function flowProgress(job: Job) {
  const done = TONIGHT_STEPS.filter((s) => s.done(job)).length
  return { done, total: TONIGHT_STEPS.length }
}
