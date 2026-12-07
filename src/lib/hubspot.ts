import type { PipelineStage } from '../types'

/** Suggested HubSpot dealstage values — mock client only. */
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

function token(): string | undefined {
  // Vite inlines VITE_* at build time; publish binding reserves VITE_* — keep mock fallback.
  return import.meta.env.VITE_HUBSPOT_TOKEN as string | undefined
}

export function isHubspotLive() {
  return Boolean(token())
}

export async function updateDealProperties(
  dealId: string,
  properties: Record<string, string | number | boolean | null>,
): Promise<HubspotResult> {
  const t = token()
  if (!t) {
    console.info('[hubspot:mock] updateDeal', dealId, properties)
    return { ok: true, mock: true }
  }
  // Live mode would POST via a server proxy — do not call HubSpot from the browser with a PAT.
  console.warn('[hubspot] live token present but client proxy not configured; treating as mock success')
  console.info('[hubspot:stub] updateDeal', dealId, properties)
  return { ok: true, mock: true }
}

export async function setDealStage(dealId: string, stage: PipelineStage): Promise<HubspotResult> {
  return updateDealProperties(dealId, { dealstage: HUBSPOT_STAGE_MAP[stage] })
}

export async function addNote(dealId: string, body: string): Promise<HubspotResult> {
  const t = token()
  if (!t) {
    console.info('[hubspot:mock] addNote', dealId, body)
    return { ok: true, mock: true }
  }
  console.info('[hubspot:stub] addNote', dealId, body)
  return { ok: true, mock: true }
}

export async function addPhotoStub(
  dealId: string,
  meta: { caption: string; phase: string },
): Promise<HubspotResult> {
  const t = token()
  if (!t) {
    console.info('[hubspot:mock] addPhoto', dealId, meta)
    return { ok: true, mock: true }
  }
  console.info('[hubspot:stub] addPhoto', dealId, meta)
  return { ok: true, mock: true }
}
