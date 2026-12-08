import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { emptyOpsChecklist } from '../data/mock'
import type { Appointment, Job, OutboxItem, SessionUser } from '../types'
import { SEED_APPOINTMENTS, SEED_JOBS } from '../data/mock'

interface FieldAppDB extends DBSchema {
  jobs: {
    key: string
    value: Job
  }
  appointments: {
    key: string
    value: Appointment
  }
  outbox: {
    key: string
    value: OutboxItem
  }
  meta: {
    key: string
    value: { key: string; value: unknown }
  }
}

const DB_NAME = 'ff-field-app'
const DB_VERSION = 2
const SEED_VERSION = 5

let dbPromise: Promise<IDBPDatabase<FieldAppDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<FieldAppDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('jobs')) db.createObjectStore('jobs', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('appointments'))
          db.createObjectStore('appointments', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

async function reseedIfNeeded() {
  const db = await getDb()
  const row = await db.get('meta', 'seedVersion')
  const current = (row?.value as number | undefined) ?? 0
  if (current >= SEED_VERSION) {
    const jobCount = await db.count('jobs')
    const apptCount = await db.count('appointments')
    if (jobCount > 0 && apptCount > 0) return
  }

  const tx = db.transaction(['jobs', 'appointments', 'meta'], 'readwrite')
  await tx.objectStore('jobs').clear()
  await tx.objectStore('appointments').clear()
  await Promise.all(SEED_JOBS.map((j) => tx.objectStore('jobs').put(structuredClone(j))))
  await Promise.all(
    SEED_APPOINTMENTS.map((a) => tx.objectStore('appointments').put(structuredClone(a))),
  )
  await tx.objectStore('meta').put({ key: 'seedVersion', value: SEED_VERSION })
  await tx.done
}

export async function ensureSeeded() {
  await reseedIfNeeded()
}

function deriveProjectId(dealId: string | undefined): string {
  if (!dealId) return 'PRJ-unknown'
  return dealId.startsWith('HS-') ? `PRJ-${dealId.slice(3)}` : `PRJ-${dealId}`
}

export function normalizeJob(job: Job): Job {
  return {
    ...job,
    scheduledByUserId: job.scheduledByUserId ?? null,
    pendingCustomerMessage: job.pendingCustomerMessage ?? null,
    customerCommsApproved: job.customerCommsApproved ?? null,
    customerCommsApprovedByUserId: job.customerCommsApprovedByUserId ?? null,
    hubspotDealId: job.hubspotDealId ?? '',
    hubspotProjectId: job.hubspotProjectId || deriveProjectId(job.hubspotDealId),
    opsChecklist: { ...emptyOpsChecklist(), ...(job.opsChecklist ?? {}) },
  }
}

export async function loadJobs(): Promise<Job[]> {
  await ensureSeeded()
  const db = await getDb()
  return (await db.getAll('jobs')).map(normalizeJob)
}

export async function saveJob(job: Job) {
  const db = await getDb()
  await db.put('jobs', normalizeJob(job))
}

export async function loadAppointments(): Promise<Appointment[]> {
  await ensureSeeded()
  const db = await getDb()
  const items = await db.getAll('appointments')
  return items.sort((a, b) => a.start.localeCompare(b.start))
}

export async function saveAppointment(appt: Appointment) {
  const db = await getDb()
  await db.put('appointments', appt)
}

export async function loadOutbox(): Promise<OutboxItem[]> {
  const db = await getDb()
  const items = await db.getAll('outbox')
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function enqueueOutbox(item: OutboxItem) {
  const db = await getDb()
  await db.put('outbox', item)
}

export async function removeOutbox(id: string) {
  const db = await getDb()
  await db.delete('outbox', id)
}

export async function clearOutbox() {
  const db = await getDb()
  await db.clear('outbox')
}

const SESSION_KEY = 'session'

export async function loadSession(): Promise<SessionUser | null> {
  const db = await getDb()
  const row = await db.get('meta', SESSION_KEY)
  const session = (row?.value as SessionUser | null) ?? null
  // Migrate old sessions that lacked appRole
  if (session && !session.appRole) {
    return { ...session, appRole: 'crew' }
  }
  return session
}

export async function saveSession(user: SessionUser | null) {
  const db = await getDb()
  if (user) await db.put('meta', { key: SESSION_KEY, value: user })
  else await db.delete('meta', SESSION_KEY)
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
}
