export type CrewRole =
  | 'Trowel Man'
  | 'Base Hangers'
  | 'Base Slinger'
  | 'Mixer'
  | 'Other'

export type ActiveStatus = 'en_route' | 'on_site' | 'in_progress' | 'completed'

export type PipelineStage =
  | 'new_job'
  | 'scheduled'
  | 'on_job_board'
  | 'in_progress'
  | 'completed_awaiting_closeout'
  | 'punchlist'
  | 'invoiced'
  | 'paid_closed'

export type SiteReady = 'yes' | 'no' | 'partial' | null

export type PhotoPhase = 'before' | 'during' | 'after'

export type InventoryCategory = 'jetrock' | 'epoxy' | 'other'

export type EquipmentRemoval = 'customer' | 'feature_flooring' | 'shared'

export interface CrewMember {
  id: string
  name: string
  role: CrewRole
  pin: string
  title: string
  onSite: boolean
}

export interface Contact {
  name: string
  role: string
  phone: string
}

export interface Measurements {
  sqFt: number
  linearFtBase: number
  baseHeightIn: number
}

export interface Timing {
  shopDeparture: string
  expectedArrival: string
  callOnWay: string
  offFloorBy: string
}

export interface InventoryLine {
  id: string
  category: InventoryCategory
  name: string
  detail: string
  ordered: number
  returned: number
  used: number
  damaged: number
}

export interface PackItem {
  id: string
  label: string
  group: 'tools' | 'equipment' | 'ppe'
  packed: boolean
}

export interface VehicleCheck {
  id: string
  label: string
  ok: boolean | null
}

export interface PhotoItem {
  id: string
  phase: PhotoPhase
  caption: string
  dataUrl: string
  createdAt: string
}

export interface ChecklistItem {
  id: string
  label: string
  done: boolean
}

export interface JobNote {
  id: string
  author: string
  text: string
  createdAt: string
}

export interface Job {
  id: string
  projectNo: string
  customer: string
  address: string
  cityStateZip: string
  buildingNotes: string
  truckAccess: string
  securityCheckIn: string
  installWindowStart: string
  installWindowEnd: string
  jobType: string
  areas: string
  description: string
  floorProblems: string
  specialNotes: string
  equipmentRemoval: EquipmentRemoval
  measurements: Measurements
  timing: Timing
  onSiteContact: Contact
  secondaryContact: Contact
  assignedCrewIds: string[]
  activeStatus: ActiveStatus | null
  pipelineStage: PipelineStage
  siteReady: SiteReady
  siteReadyNotes: string
  foremanNotes: string
  closeoutNotes: string
  inventory: InventoryLine[]
  packList: PackItem[]
  vehicleChecks: VehicleCheck[]
  vehicleId: 'truck1' | 'truck2' | 'sprinter'
  photos: PhotoItem[]
  checklist: ChecklistItem[]
  notes: JobNote[]
  hubspotDealId: string
}

export type OutboxOp =
  | 'update_job'
  | 'hubspot_stage'
  | 'add_note'
  | 'add_photo'

export interface OutboxItem {
  id: string
  op: OutboxOp
  jobId: string
  payload: Record<string, unknown>
  createdAt: string
  attempts: number
}

export interface SessionUser {
  id: string
  name: string
  title: string
  role: CrewRole
}
