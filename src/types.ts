export type CrewRole =
  | 'Trowel Man'
  | 'Base Hangers'
  | 'Base Slinger'
  | 'Mixer'
  | 'Other'

export type AppRole = 'crew' | 'estimator' | 'ops'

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

export type AppointmentStatus = 'confirmed' | 'tentative' | 'rescheduling'

export type DelayCode =
  | 'customer_not_ready'
  | 'access_blocked'
  | 'materials_short'
  | 'equipment_issue'
  | 'weather'
  | 'crew_shortage'
  | 'scope_change'
  | 'other'

export type TriState = 'yes' | 'no' | 'na' | null

export interface CrewMember {
  id: string
  name: string
  role: CrewRole
  title: string
  onSite: boolean
}

export interface EstimatorMember {
  id: string
  name: string
  title: string
}

/** Operations — schedules jobs & approves customer comms; oversees crew, not estimators. */
export interface OpsMember {
  id: string
  name: string
  title: string
}

export interface Contact {
  name: string
  role: string
  phone: string
  email?: string
}

export interface Measurements {
  sqFt: number
  linearFtBase: number
  baseHeightIn: number
}

/** Kit counts from worksheet / New Job Request (6045 floor, 6010 base). */
export interface KitCounts {
  floor6045: number
  base6010: number
  color: string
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

export interface TakeoffFile {
  id: string
  name: string
  size: number
  mimeType: string
  attachedAt: string
}

/** CREW FORM TEMPLATES — Pre-Job Planning (≥24h before; gates En Route). */
export interface PreJobPlanning {
  scopeReviewed: boolean
  specialCircumstancesOk: boolean
  crewPlanMatchesApproved: TriState
  materialsStaged: boolean
  equipmentLoaded: boolean
  specialtyItemsReady: boolean
  customerConfirmed: boolean
  etaWindow: string
  riskNotes: string
  escalateToBrandy: boolean
}

export interface DailyFieldLog {
  id: string
  createdAt: string
  author: string
  workDone: string
  crewOnSite: string
  startTime: string
  endTime: string
  overtimeHours: number
  materialsUsed: string
  customerTalk: string
  delayCodes: DelayCode[]
  delayNotes: string
  photoIds: string[]
}

export interface PunchItem {
  id: string
  text: string
  done: boolean
}

/** Structured measure capture aligned to worksheet + NJR (estimator). */
export interface SiteMeasure {
  sqFt: number | null
  linearFtBase: number | null
  baseHeightIn: number | null
  kits: KitCounts
  existingFloor: string
  equipmentRemoval: EquipmentRemoval | null
  overnight: TriState
  notes: string
}

/** Brandy ops checklist — mirrors HubSpot PROJECT checklist_* properties. */
export interface OpsChecklist {
  dateConfirmed: boolean
  depositReceived: boolean
  siteVisitScheduled: boolean
  siteVisitDetails: string
  materialWorksheet: boolean
  materialOrdered: boolean
  materialPo: string
  materialReceived: boolean
  materialPackedStaged: boolean
  jobReviewedWithCrew: boolean
}

export interface Appointment {
  id: string
  subject: string
  customer: string
  cityState: string
  address: string
  start: string
  end: string
  contact: Contact
  phones: string[]
  scope: string
  status: AppointmentStatus
  hubspotDealId: string
  driveNotes: string
  notes: JobNote[]
  takeoffs: TakeoffFile[]
  assignedEstimatorId: string
  /** PROJECT MASTER FOLDER year, e.g. 2026 */
  projectFolderYear: number
  /** Folder name under Project Folder {year} */
  projectFolderName: string
  measure: SiteMeasure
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
  /** Ops user who placed / confirmed the job on the board. */
  scheduledByUserId: string | null
  /** Draft outbound customer message awaiting ops approval. */
  pendingCustomerMessage: string | null
  customerCommsApproved: boolean | null
  customerCommsApprovedByUserId: string | null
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
  /**
   * HubSpot PROJECT id (ops/install source of truth).
   * Stages, field notes, photos, Brandy checklist sync here.
   */
  hubspotProjectId: string
  /** Linked source DEAL — bid_* & estimator fields the app reads for estimate context. */
  hubspotDealId: string
  /** From New Job Request / worksheet */
  estimatorName: string
  overnight: boolean
  kits: KitCounts
  approvedCrewSize: number
  workWindow: string
  projectFolderYear: number
  projectFolderName: string
  preJobPlanning: PreJobPlanning
  dailyFieldLogs: DailyFieldLog[]
  punchList: PunchItem[]
  changeOrderEscalated: TriState
  scopeComplete: TriState
  customerSignOff: TriState
  opsChecklist: OpsChecklist
}

export type OutboxOp =
  | 'update_job'
  | 'hubspot_stage'
  | 'add_note'
  | 'add_photo'
  | 'update_appointment'
  | 'add_appointment_note'
  | 'attach_takeoff'
  | 'add_field_log'
  | 'update_measure'
  | 'update_ops_checklist'
  | 'queue_customer_comms'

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
  appRole: AppRole
  /** Crew install role when appRole is crew */
  role?: CrewRole
}
