import type { PipelineStage } from '../types'

/** Suggested HubSpot dealstage values — mock client only (no browser secrets). */
export const HUBSPOT_STAGE_MAP: Record<PipelineStage, string> = {
  new_job: 'new_job_handoff',
  scheduled: 'scheduled',
  on_job_board: 'on_the_job_board',
  in_progress: 'in_progress',
  completed_awaiting_closeout: 'completed_awaiting_closeout',
  punchlist: 'punchlist',
  invoiced: 'invoiced',
  paid_closed: 'paid_closed',
}

export type HubspotResult = { ok: true; mock: boolean } | { ok: false; error: string }

/** Always mock in the published client. Live CRM sync needs a server-side proxy later. */
export function isHubspotLive() {
  return false
}

export async function updateDealProperties(
  dealId: string,
  properties: Record<string, string | number | boolean | null>,
): Promise<HubspotResult> {
  console.info('[hubspot:mock] updateDeal', dealId, properties)
  return { ok: true, mock: true }
}

export async function setDealStage(dealId: string, stage: PipelineStage): Promise<HubspotResult> {
  return updateDealProperties(dealId, { dealstage: HUBSPOT_STAGE_MAP[stage] })
}

export async function addNote(dealId: string, body: string): Promise<HubspotResult> {
  console.info('[hubspot:mock] addNote', dealId, body)
  return { ok: true, mock: true }
}

export async function addPhotoStub(
  dealId: string,
  meta: { caption: string; phase: string },
): Promise<HubspotResult> {
  console.info('[hubspot:mock] addPhoto', dealId, meta)
  return { ok: true, mock: true }
}
