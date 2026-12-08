import type { DelayCode } from '../types'

export const DELAY_CODES: { id: DelayCode; label: string }[] = [
  { id: 'customer_not_ready', label: 'Customer not ready' },
  { id: 'access_blocked', label: 'Access blocked' },
  { id: 'materials_short', label: 'Materials short' },
  { id: 'equipment_issue', label: 'Equipment issue' },
  { id: 'weather', label: 'Weather' },
  { id: 'crew_shortage', label: 'Crew shortage' },
  { id: 'scope_change', label: 'Scope change' },
  { id: 'other', label: 'Other' },
]

export function delayLabel(code: DelayCode) {
  return DELAY_CODES.find((d) => d.id === code)?.label ?? code
}
