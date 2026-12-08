import type { Job, PreJobPlanning, TriState } from '../types'

export function emptyPreJobPlanning(): PreJobPlanning {
  return {
    scopeReviewed: false,
    specialCircumstancesOk: false,
    crewPlanMatchesApproved: null,
    materialsStaged: false,
    equipmentLoaded: false,
    specialtyItemsReady: false,
    customerConfirmed: false,
    etaWindow: '',
    riskNotes: '',
    escalateToBrandy: false,
  }
}

/** Pre-Job Planning complete enough to allow En Route. */
export function preJobPlanningComplete(job: Job): boolean {
  const p = job.preJobPlanning
  if (!p) return false
  const crewOk = p.crewPlanMatchesApproved === 'yes' || p.crewPlanMatchesApproved === 'na'
  return (
    p.scopeReviewed &&
    p.specialCircumstancesOk &&
    crewOk &&
    p.materialsStaged &&
    p.equipmentLoaded &&
    p.specialtyItemsReady &&
    p.customerConfirmed &&
    p.etaWindow.trim().length > 0
  )
}

export function preJobMissingLabels(job: Job): string[] {
  const p = job.preJobPlanning
  const missing: string[] = []
  if (!p.scopeReviewed) missing.push('Review scope')
  if (!p.specialCircumstancesOk) missing.push('Special circumstances')
  if (p.crewPlanMatchesApproved !== 'yes' && p.crewPlanMatchesApproved !== 'na') {
    missing.push('Crew plan vs approved size')
  }
  if (!p.materialsStaged) missing.push('Materials staged')
  if (!p.equipmentLoaded) missing.push('Equipment loaded')
  if (!p.specialtyItemsReady) missing.push('Specialty items')
  if (!p.customerConfirmed) missing.push('Customer day-before confirm')
  if (!p.etaWindow.trim()) missing.push('ETA window')
  return missing
}

export function triLabel(v: TriState): string {
  if (v === 'yes') return 'Yes'
  if (v === 'no') return 'No'
  if (v === 'na') return 'N/A'
  return '—'
}
