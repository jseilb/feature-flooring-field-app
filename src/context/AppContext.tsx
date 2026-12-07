import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { CREW } from '../data/mock'
import {
  enqueueOutbox,
  loadJobs,
  loadOutbox,
  loadSession,
  removeOutbox,
  saveJob,
  saveSession,
  uid,
} from '../lib/db'
import * as hubspot from '../lib/hubspot'
import type {
  ActiveStatus,
  CrewMember,
  Job,
  OutboxItem,
  PipelineStage,
  SessionUser,
  SiteReady,
} from '../types'

interface AppState {
  ready: boolean
  online: boolean
  user: SessionUser | null
  jobs: Job[]
  crew: CrewMember[]
  outbox: OutboxItem[]
  flushing: boolean
  login: (crewId: string) => boolean
  logout: () => Promise<void>
  getJob: (id: string) => Job | undefined
  patchJob: (id: string, patch: Partial<Job>, op?: OutboxItem['op']) => Promise<void>
  setActiveStatus: (id: string, status: ActiveStatus) => Promise<void>
  setSiteReady: (id: string, value: SiteReady, notes?: string) => Promise<void>
  saveForemanNotes: (id: string, notes: string) => Promise<void>
  addNote: (id: string, text: string) => Promise<void>
  toggleCrewOnSite: (jobId: string, crewId: string) => Promise<void>
  adjustInventory: (
    jobId: string,
    lineId: string,
    field: 'ordered' | 'returned' | 'used' | 'damaged',
    delta: number,
  ) => Promise<void>
  togglePack: (jobId: string, itemId: string) => Promise<void>
  setVehicleCheck: (jobId: string, checkId: string, ok: boolean | null) => Promise<void>
  setVehicleId: (jobId: string, vehicleId: Job['vehicleId']) => Promise<void>
  toggleChecklist: (jobId: string, itemId: string) => Promise<void>
  addPhoto: (
    jobId: string,
    phase: Job['photos'][0]['phase'],
    caption: string,
    dataUrl: string,
  ) => Promise<void>
  saveCloseout: (jobId: string, notes: string) => Promise<void>
  flushOutbox: () => Promise<{ flushed: number; failed: number }>
}

const AppContext = createContext<AppState | null>(null)

function stageForStatus(status: ActiveStatus): PipelineStage {
  if (status === 'completed') return 'completed_awaiting_closeout'
  if (status === 'in_progress' || status === 'on_site' || status === 'en_route') return 'in_progress'
  return 'on_job_board'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [user, setUser] = useState<SessionUser | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [crew, setCrew] = useState<CrewMember[]>(() => CREW.map((c) => ({ ...c })))
  const [outbox, setOutbox] = useState<OutboxItem[]>([])
  const [flushing, setFlushing] = useState(false)

  const refreshOutbox = useCallback(async () => {
    setOutbox(await loadOutbox())
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [session, loaded] = await Promise.all([loadSession(), loadJobs()])
      if (cancelled) return
      setUser(session)
      setJobs(loaded)
      await refreshOutbox()
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [refreshOutbox])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const enqueue = useCallback(
    async (jobId: string, op: OutboxItem['op'], payload: Record<string, unknown>) => {
      const item: OutboxItem = {
        id: uid('ob'),
        op,
        jobId,
        payload,
        createdAt: new Date().toISOString(),
        attempts: 0,
      }
      await enqueueOutbox(item)
      await refreshOutbox()
    },
    [refreshOutbox],
  )

  const persistJob = useCallback(
    async (next: Job, op: OutboxItem['op'] = 'update_job', extra?: Record<string, unknown>) => {
      await saveJob(next)
      setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)))
      await enqueue(next.id, op, { hubspotDealId: next.hubspotDealId, ...extra })
    },
    [enqueue],
  )

  const login = useCallback(
    (crewId: string) => {
      const member = crew.find((c) => c.id === crewId) ?? CREW.find((c) => c.id === crewId)
      if (!member) return false
      const session: SessionUser = {
        id: member.id,
        name: member.name,
        title: member.title,
        role: member.role,
      }
      void saveSession(session)
      setUser(session)
      return true
    },
    [crew],
  )

  const logout = useCallback(async () => {
    await saveSession(null)
    setUser(null)
  }, [])

  const getJob = useCallback((id: string) => jobs.find((j) => j.id === id), [jobs])

  const patchJob = useCallback(
    async (id: string, patch: Partial<Job>, op: OutboxItem['op'] = 'update_job') => {
      const job = jobs.find((j) => j.id === id)
      if (!job) return
      const next = { ...job, ...patch }
      await persistJob(next, op)
    },
    [jobs, persistJob],
  )

  const setActiveStatus = useCallback(
    async (id: string, status: ActiveStatus) => {
      const job = jobs.find((j) => j.id === id)
      if (!job) return
      const pipelineStage = stageForStatus(status)
      const next = { ...job, activeStatus: status, pipelineStage }
      await persistJob(next, 'update_job', { activeStatus: status })
      await enqueue(id, 'hubspot_stage', {
        hubspotDealId: job.hubspotDealId,
        pipelineStage,
      })
    },
    [enqueue, jobs, persistJob],
  )

  const setSiteReady = useCallback(
    async (id: string, value: SiteReady, notes?: string) => {
      const job = jobs.find((j) => j.id === id)
      if (!job) return
      await persistJob({
        ...job,
        siteReady: value,
        siteReadyNotes: notes ?? job.siteReadyNotes,
      })
    },
    [jobs, persistJob],
  )

  const saveForemanNotes = useCallback(
    async (id: string, notes: string) => {
      const job = jobs.find((j) => j.id === id)
      if (!job) return
      await persistJob({ ...job, foremanNotes: notes })
    },
    [jobs, persistJob],
  )

  const addNote = useCallback(
    async (id: string, text: string) => {
      const job = jobs.find((j) => j.id === id)
      if (!job || !user || !text.trim()) return
      const note = {
        id: uid('note'),
        author: user.name,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      }
      const next = { ...job, notes: [note, ...job.notes] }
      await saveJob(next)
      setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)))
      await enqueue(id, 'add_note', {
        hubspotDealId: job.hubspotDealId,
        body: `${note.author}: ${note.text}`,
      })
    },
    [enqueue, jobs, user],
  )

  const toggleCrewOnSite = useCallback(
    async (jobId: string, crewId: string) => {
      setCrew((prev) =>
        prev.map((c) => (c.id === crewId ? { ...c, onSite: !c.onSite } : c)),
      )
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      await persistJob({ ...job }, 'update_job', { crewToggle: crewId })
    },
    [jobs, persistJob],
  )

  const adjustInventory = useCallback(
    async (
      jobId: string,
      lineId: string,
      field: 'ordered' | 'returned' | 'used' | 'damaged',
      delta: number,
    ) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const inventory = job.inventory.map((line) => {
        if (line.id !== lineId) return line
        const nextVal = Math.max(0, line[field] + delta)
        return { ...line, [field]: nextVal }
      })
      await persistJob({ ...job, inventory })
    },
    [jobs, persistJob],
  )

  const togglePack = useCallback(
    async (jobId: string, itemId: string) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const packList = job.packList.map((p) =>
        p.id === itemId ? { ...p, packed: !p.packed } : p,
      )
      await persistJob({ ...job, packList })
    },
    [jobs, persistJob],
  )

  const setVehicleCheck = useCallback(
    async (jobId: string, checkId: string, ok: boolean | null) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const vehicleChecks = job.vehicleChecks.map((v) =>
        v.id === checkId ? { ...v, ok } : v,
      )
      await persistJob({ ...job, vehicleChecks })
    },
    [jobs, persistJob],
  )

  const setVehicleId = useCallback(
    async (jobId: string, vehicleId: Job['vehicleId']) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      await persistJob({ ...job, vehicleId })
    },
    [jobs, persistJob],
  )

  const toggleChecklist = useCallback(
    async (jobId: string, itemId: string) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const checklist = job.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done } : c,
      )
      await persistJob({ ...job, checklist })
    },
    [jobs, persistJob],
  )

  const addPhoto = useCallback(
    async (jobId: string, phase: Job['photos'][0]['phase'], caption: string, dataUrl: string) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const photo = {
        id: uid('ph'),
        phase,
        caption: caption || `${phase} photo`,
        dataUrl,
        createdAt: new Date().toISOString(),
      }
      const next = { ...job, photos: [photo, ...job.photos] }
      await saveJob(next)
      setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)))
      await enqueue(jobId, 'add_photo', {
        hubspotDealId: job.hubspotDealId,
        caption: photo.caption,
        phase: photo.phase,
      })
    },
    [enqueue, jobs],
  )

  const saveCloseout = useCallback(
    async (jobId: string, notes: string) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const next: Job = {
        ...job,
        closeoutNotes: notes,
        activeStatus: 'completed',
        pipelineStage: 'completed_awaiting_closeout',
      }
      await persistJob(next)
      await enqueue(jobId, 'hubspot_stage', {
        hubspotDealId: job.hubspotDealId,
        pipelineStage: next.pipelineStage,
      })
    },
    [enqueue, jobs, persistJob],
  )

  const flushOutbox = useCallback(async () => {
    setFlushing(true)
    let flushed = 0
    let failed = 0
    try {
      const items = await loadOutbox()
      for (const item of items) {
        const dealId = String(item.payload.hubspotDealId ?? '')
        let result: hubspot.HubspotResult = { ok: true, mock: true }
        if (item.op === 'add_note') {
          result = await hubspot.addNote(dealId, String(item.payload.body ?? ''))
        } else if (item.op === 'add_photo') {
          result = await hubspot.addPhotoStub(dealId, {
            caption: String(item.payload.caption ?? ''),
            phase: String(item.payload.phase ?? ''),
          })
        } else if (item.op === 'hubspot_stage') {
          result = await hubspot.setDealStage(
            dealId,
            item.payload.pipelineStage as PipelineStage,
          )
        } else {
          result = await hubspot.updateDealProperties(dealId, {
            ff_sync: 'update_job',
            ff_job_id: item.jobId,
          })
        }
        if (result.ok) {
          await removeOutbox(item.id)
          flushed += 1
        } else {
          failed += 1
        }
      }
      await refreshOutbox()
    } finally {
      setFlushing(false)
    }
    return { flushed, failed }
  }, [refreshOutbox])

  useEffect(() => {
    if (online && outbox.length > 0 && ready) {
      void flushOutbox()
    }
  }, [online]) // eslint-disable-line react-hooks/exhaustive-deps -- flush when connectivity returns

  const value = useMemo<AppState>(
    () => ({
      ready,
      online,
      user,
      jobs,
      crew,
      outbox,
      flushing,
      login,
      logout,
      getJob,
      patchJob,
      setActiveStatus,
      setSiteReady,
      saveForemanNotes,
      addNote,
      toggleCrewOnSite,
      adjustInventory,
      togglePack,
      setVehicleCheck,
      setVehicleId,
      toggleChecklist,
      addPhoto,
      saveCloseout,
      flushOutbox,
    }),
    [
      ready,
      online,
      user,
      jobs,
      crew,
      outbox,
      flushing,
      login,
      logout,
      getJob,
      patchJob,
      setActiveStatus,
      setSiteReady,
      saveForemanNotes,
      addNote,
      toggleCrewOnSite,
      adjustInventory,
      togglePack,
      setVehicleCheck,
      setVehicleId,
      toggleChecklist,
      addPhoto,
      saveCloseout,
      flushOutbox,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
