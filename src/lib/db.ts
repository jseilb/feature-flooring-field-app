import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Job, OutboxItem, SessionUser } from '../types'
import { SEED_JOBS } from '../data/mock'

interface FieldAppDB extends DBSchema {
  jobs: {
    key: string
    value: Job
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
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<FieldAppDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<FieldAppDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('jobs')) db.createObjectStore('jobs', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

export async function ensureSeeded() {
  const db = await getDb()
  const count = await db.count('jobs')
  if (count === 0) {
    const tx = db.transaction('jobs', 'readwrite')
    await Promise.all(SEED_JOBS.map((j) => tx.store.put(structuredClone(j))))
    await tx.done
  }
}

export async function loadJobs(): Promise<Job[]> {
  await ensureSeeded()
  const db = await getDb()
  return db.getAll('jobs')
}

export async function saveJob(job: Job) {
  const db = await getDb()
  await db.put('jobs', job)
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
  return (row?.value as SessionUser | null) ?? null
}

export async function saveSession(user: SessionUser | null) {
  const db = await getDb()
  if (user) await db.put('meta', { key: SESSION_KEY, value: user })
  else await db.delete('meta', SESSION_KEY)
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
}
