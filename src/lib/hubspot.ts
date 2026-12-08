import type { PipelineStage } from '../types'

/**
 * Live Feature Flooring HubSpot map (portal 246506351).
 * Ops stages live on PROJECT (`0-970`); estimating lives on DEAL.
 * Client stays mock — no browser secrets. A server proxy would call these shapes later.
 */

/** Project Pipeline stage IDs (`hs_pipeline` = PROJECT_PIPELINE_ID). */
export const PROJECT_PIPELINE_ID = '139663aa-09ee-418e-b67d-c8cfcd3e5ce3'

export const PROJECT_STAGE_IDS: Record<PipelineStage, string> = {
  new_job: 'acc364b5-d367-49f4-a957-cc4fbf7e8e4b',
  scheduled: 'c51bb66c-8141-44ef-82ec-703ae9c3a19f',
  on_job_board: '6480a063-31a5-4beb-bce8-12e2edb48f83',
  in_progress: 'd742ec1d-2e4d-4e7f-81e7-d33314c0074e',
  completed_awaiting_closeout: 'f70c1fd3-a302-4ee2-be4f-33dc703631e7',
  punchlist: '3959431904',
  invoiced: '7cb8b001-0085-44a7-9ff1-9540614e98f0',
  paid_closed: '4475187947',
}

/** Sales Pipeline stages on DEAL (estimating lane). */
export const DEAL_SALES_STAGE_IDS = {
  new_inquiry: 'appointmentscheduled',
  appointment_scheduled: '3984981729',
  proposal_needed: '3984981730',
  proposal_sent: 'decisionmakerboughtin',
  customer_approval_pending: '3984981731',
  verbal_commitment: '3984981732',
  closed_won: 'closedwon',
  closed_lost: 'closedlost',
} as const

/** Brandy-managed checklist property names on PROJECT. */
export const PROJECT_CHECKLIST_PROPS = {
  dateConfirmed: 'checklist_date_confirmed',
  depositReceived: 'checklist_deposit_received',
  siteVisitScheduled: 'checklist_site_visit_scheduled',
  siteVisitDetails: 'checklist_site_visit_details',
  materialWorksheet: 'checklist_material_worksheet',
  materialOrdered: 'checklist_material_ordered',
  materialPo: 'checklist_material_po',
  materialReceived: 'checklist_material_received',
  materialPackedStaged: 'checklist_material_packed_staged',
  jobReviewedWithCrew: 'checklist_job_reviewed_with_crew',
} as const

/** Deal bid / measure properties estimators write & the field app may read. */
export const DEAL_BID_PROPS = [
  'bid_floor_area_sf',
  'bid_base_length_lf',
  'bid_base_height_in',
  'bid_product_line',
  'bid_city_state',
  'bid_project_name',
  'bid_site_notes',
  'bid_existing_floor',
  'bid_existing_base',
  'bid_foreman_crew',
  'bid_mixer_crew',
  'bid_overnights',
  'bid_work_window',
  'bid_equip_removal_by',
  'appointment_date',
  'estimator',
  'amount',
  'job_number',
  'site_name',
] as const

export type HubspotResult = { ok: true; mock: boolean } | { ok: false; error: string }

export interface DealEstimateSnapshot {
  dealId: string
  bidFloorAreaSf: number | null
  bidBaseLengthLf: number | null
  bidBaseHeightIn: number | null
  bidProductLine: string | null
  bidCityState: string | null
  bidProjectName: string | null
  bidSiteNotes: string | null
  bidExistingFloor: string | null
  estimator: string | null
  amount: number | null
  appointmentDate: string | null
  dealstage: string | null
}

export interface ProjectOpsSnapshot {
  projectId: string
  jobNumber: string | null
  siteName: string | null
  hsPipelineStage: string | null
  jobStartDate: string | null
  jobEndDate: string | null
  productLine: string | null
  squareFootageInstalled: number | null
  linearFeetBase: number | null
  checklist: Record<keyof typeof PROJECT_CHECKLIST_PROPS, boolean | string | null>
}

/** Always mock in the published client. Live CRM sync needs a server-side proxy later. */
export function isHubspotLive() {
  return false
}

export async function updateProjectProperties(
  projectId: string,
  properties: Record<string, string | number | boolean | null>,
): Promise<HubspotResult> {
  console.info('[hubspot:mock] updateProject', projectId, properties)
  return { ok: true, mock: true }
}

export async function updateDealProperties(
  dealId: string,
  properties: Record<string, string | number | boolean | null>,
): Promise<HubspotResult> {
  console.info('[hubspot:mock] updateDeal', dealId, properties)
  return { ok: true, mock: true }
}

/** Ops / crew stage moves → PROJECT hs_pipeline_stage (not Deal dealstage). */
export async function setProjectStage(
  projectId: string,
  stage: PipelineStage,
): Promise<HubspotResult> {
  return updateProjectProperties(projectId, {
    hs_pipeline: PROJECT_PIPELINE_ID,
    hs_pipeline_stage: PROJECT_STAGE_IDS[stage],
  })
}

/** @deprecated Prefer setProjectStage — ops stages are on PROJECT in this portal. */
export async function setDealStage(dealId: string, stage: PipelineStage): Promise<HubspotResult> {
  console.warn('[hubspot:mock] setDealStage called; routing to project-shaped stage map for', dealId)
  return updateDealProperties(dealId, {
    // Kept only for legacy outbox; real sync must use setProjectStage.
    dealstage: PROJECT_STAGE_IDS[stage],
  })
}

export async function addProjectNote(projectId: string, body: string): Promise<HubspotResult> {
  console.info('[hubspot:mock] addProjectNote', projectId, body)
  return { ok: true, mock: true }
}

export async function addDealNote(dealId: string, body: string): Promise<HubspotResult> {
  console.info('[hubspot:mock] addDealNote', dealId, body)
  return { ok: true, mock: true }
}

/** Prefer project notes for field/ops; deal notes for estimating. */
export async function addNote(
  objectId: string,
  body: string,
  target: 'project' | 'deal' = 'project',
): Promise<HubspotResult> {
  return target === 'deal' ? addDealNote(objectId, body) : addProjectNote(objectId, body)
}

export async function addPhotoStub(
  projectId: string,
  meta: { caption: string; phase: string },
): Promise<HubspotResult> {
  console.info('[hubspot:mock] addPhoto → project', projectId, meta)
  return { ok: true, mock: true }
}

export async function queueCustomerEmail(
  projectId: string,
  contactHint: string,
  body: string,
): Promise<HubspotResult> {
  console.info('[hubspot:mock] queueCustomerEmail', projectId, contactHint, body)
  return { ok: true, mock: true }
}

/** Estimator lane: read bid_* / appointment fields from DEAL. */
export async function readDealEstimate(dealId: string): Promise<DealEstimateSnapshot> {
  console.info('[hubspot:mock] readDealEstimate', dealId, DEAL_BID_PROPS)
  return {
    dealId,
    bidFloorAreaSf: null,
    bidBaseLengthLf: null,
    bidBaseHeightIn: null,
    bidProductLine: null,
    bidCityState: null,
    bidProjectName: null,
    bidSiteNotes: null,
    bidExistingFloor: null,
    estimator: null,
    amount: null,
    appointmentDate: null,
    dealstage: DEAL_SALES_STAGE_IDS.appointment_scheduled,
  }
}

/** Field/ops lane: read PROJECT schedule + Brandy checklist. */
export async function readProjectOps(projectId: string): Promise<ProjectOpsSnapshot> {
  console.info('[hubspot:mock] readProjectOps', projectId)
  return {
    projectId,
    jobNumber: null,
    siteName: null,
    hsPipelineStage: null,
    jobStartDate: null,
    jobEndDate: null,
    productLine: null,
    squareFootageInstalled: null,
    linearFeetBase: null,
    checklist: {
      dateConfirmed: null,
      depositReceived: null,
      siteVisitScheduled: null,
      siteVisitDetails: null,
      materialWorksheet: null,
      materialOrdered: null,
      materialPo: null,
      materialReceived: null,
      materialPackedStaged: null,
      jobReviewedWithCrew: null,
    },
  }
}

export function checklistToHubspotProps(
  checklist: Partial<Record<keyof typeof PROJECT_CHECKLIST_PROPS, boolean | string | null>>,
): Record<string, string | boolean | null> {
  const out: Record<string, string | boolean | null> = {}
  for (const [key, prop] of Object.entries(PROJECT_CHECKLIST_PROPS) as Array<
    [keyof typeof PROJECT_CHECKLIST_PROPS, string]
  >) {
    if (key in checklist) {
      const value = checklist[key]
      out[prop] = value === null || value === undefined ? null : value
    }
  }
  return out
}
