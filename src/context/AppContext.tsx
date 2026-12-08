import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { CREW, ESTIMATORS, OPS } from '../data/mock'
import {
  enqueueOutbox,
  loadAppointments,
  loadJobs,
  loadOutbox,
  loadSession,
  removeOutbox,
  saveAppointment,
  saveJob,
  saveSession,
  uid,
} from '../lib/db'
import * as hubspot from '../lib/hubspot'
import { canGoEnRoute } from '../lib/jobFlow'
import type {
  ActiveStatus,
  Appointment,
  AppRole,
  CrewMember,
  DailyFieldLog,
  EstimatorMember,
  Job,
  OpsChecklist,
  OpsMember,
  OutboxItem,
  PipelineStage,
  SessionUser,
  SiteMeasure,
  SiteReady,
  TakeoffFile,
} from '../types'

interface AppState {
  ready: boolean
  online: boolean
  user: SessionUser | null
  jobs: Job[]
  appointments: Appointment[]
  crew: CrewMember[]
  estimators: EstimatorMember[]
  opsManagers: OpsMember[]
  outbox: OutboxItem[]
  flushing: boolean
  loginCrew: (crewId: string) => boolean
  loginEstimator: (estimatorId: string) => boolean
  loginOps: (opsId: string) => boolean
  logout: () => Promise<void>
  scheduleJobOntoBoard: (jobId: string) => Promise<void>
  setPendingCustomerMessage: (jobId: string, message: string) => Promise<void>
  approveCustomerComms: (jobId: string, approve: boolean) => Promise<void>
  patchOpsChecklist: (jobId: string, patch: Partial<OpsChecklist>) => Promise<void>
  getJob: (id: string) => Job | undefined
  getAppointment: (id: string) => Appointment | undefined
  patchJob: (id: string, patch: Partial<Job>, op?: OutboxItem['op']) => Promise<void>
  setActiveStatus: (id: string, status: ActiveStatus) => Promise<boolean>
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
  ) => Promise<string | null>
  saveCloseout: (
    jobId: string,
    payload: {
      notes: string
      punchList: Job['punchList']
      changeOrderEscalated: Job['changeOrderEscalated']
      scopeComplete: Job['scopeComplete']
      customerSignOff: Job['customerSignOff']
    },
  ) => Promise<void>
  saveFieldLog: (
    jobId: string,
    log: Omit<DailyFieldLog, 'id' | 'createdAt' | 'author'>,
  ) => Promise<void>
  saveAppointmentMeasure: (id: string, measure: SiteMeasure) => Promise<void>
  addAppointmentNote: (id: string, text: string) => Promise<void>
  attachTakeoff: (id: string, file: Omit<TakeoffFile, 'id' | 'attachedAt'>) => Promise<void>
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
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [crew, setCrew] = useState<CrewMember[]>(() => CREW.map((c) => ({ ...c })))
  const [estimators] = useState<EstimatorMember[]>(() => ESTIMATORS.map((e) => ({ ...e })))
  const [opsManagers] = useState<OpsMember[]>(() => OPS.map((o) => ({ ...o })))
  const [outbox, setOutbox] = useState<OutboxItem[]>([])
  const [flushing, setFlushing] = useState(false)

  const refreshOutbox = useCallback(async () => {
    setOutbox(await loadOutbox())
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [session, loadedJobs, loadedAppts] = await Promise.all([
        loadSession(),
        loadJobs(),
        loadAppointments(),
      ])
      if (cancelled) return
      setUser(session)
      setJobs(loadedJobs)
      setAppointments(loadedAppts)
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
      await enqueue(next.id, op, {
        hubspotProjectId: next.hubspotProjectId,
        hubspotDealId: next.hubspotDealId,
        target: 'project',
        ...extra,
      })
    },
    [enqueue],
  )

  const persistAppointment = useCallback(
    async (
      next: Appointment,
      op: OutboxItem['op'] = 'update_appointment',
      extra?: Record<string, unknown>,
    ) => {
      await saveAppointment(next)
      setAppointments((prev) => prev.map((a) => (a.id === next.id ? next : a)))
      await enqueue(next.id, op, {
        hubspotDealId: next.hubspotDealId,
        target: 'deal',
        ...extra,
      })
    },
    [enqueue],
  )

  const loginCrew = useCallback(
    (crewId: string) => {
      const member = crew.find((c) => c.id === crewId) ?? CREW.find((c) => c.id === crewId)
      if (!member) return false
      const session: SessionUser = {
        id: member.id,
        name: member.name,
        title: member.title,
        appRole: 'crew' satisfies AppRole,
        role: member.role,
      }
      void saveSession(session)
      setUser(session)
      return true
    },
    [crew],
  )

  const loginEstimator = useCallback(
    (estimatorId: string) => {
      const member =
        estimators.find((e) => e.id === estimatorId) ??
        ESTIMATORS.find((e) => e.id === estimatorId)
      if (!member) return false
      const session: SessionUser = {
        id: member.id,
        name: member.name,
        title: member.title,
        appRole: 'estimator',
      }
      void saveSession(session)
      setUser(session)
      return true
    },
    [estimators],
  )

  const loginOps = useCallback(
    (opsId: string) => {
      const member = opsManagers.find((o) => o.id === opsId) ?? OPS.find((o) => o.id === opsId)
      if (!member) return false
      const session: SessionUser = {
        id: member.id,
        name: member.name,
        title: member.title,
        appRole: 'ops',
      }
      void saveSession(session)
      setUser(session)
      return true
    },
    [opsManagers],
  )

  const logout = useCallback(async () => {
    await saveSession(null)
    setUser(null)
  }, [])

  const getJob = useCallback((id: string) => jobs.find((j) => j.id === id), [jobs])
  const getAppointment = useCallback(
    (id: string) => appointments.find((a) => a.id === id),
    [appointments],
  )

  const scheduleJobOntoBoard = useCallback(
    async (jobId: string) => {
      if (user?.appRole !== 'ops') return
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      await persistJob(
        {
          ...job,
          pipelineStage: 'on_job_board',
          scheduledByUserId: user.id,
        },
        'hubspot_stage',
        { pipelineStage: 'on_job_board', scheduledByUserId: user.id },
      )
    },
    [jobs, persistJob, user],
  )

  const setPendingCustomerMessage = useCallback(
    async (jobId: string, message: string) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      await persistJob({
        ...job,
        pendingCustomerMessage: message.trim() || null,
        customerCommsApproved: null,
        customerCommsApprovedByUserId: null,
      })
    },
    [jobs, persistJob],
  )

  const approveCustomerComms = useCallback(
    async (jobId: string, approve: boolean) => {
      if (user?.appRole !== 'ops') return
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const next: Job = {
        ...job,
        customerCommsApproved: approve ? true : false,
        customerCommsApprovedByUserId: approve ? user.id : null,
        // Keep draft text so ops can see what was approved / held
        pendingCustomerMessage: job.pendingCustomerMessage,
      }
      await persistJob(next, 'queue_customer_comms', {
        approve,
        body: job.pendingCustomerMessage ?? '',
        contactHint: job.onSiteContact.email || job.onSiteContact.name,
      })
    },
    [jobs, persistJob, user],
  )

  const patchOpsChecklist = useCallback(
    async (jobId: string, patch: Partial<OpsChecklist>) => {
      if (user?.appRole !== 'ops') return
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const opsChecklist = { ...job.opsChecklist, ...patch }
      await persistJob({ ...job, opsChecklist }, 'update_ops_checklist', {
        checklist: opsChecklist,
      })
    },
    [jobs, persistJob, user],
  )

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
    async (id: string, status: ActiveStatus): Promise<boolean> => {
      const job = jobs.find((j) => j.id === id)
      if (!job) return false
      // Any status advance from not-started requires Pre-Job Planning complete
      if (!job.activeStatus && !canGoEnRoute(job)) return false
      const pipelineStage = stageForStatus(status)
      const next = { ...job, activeStatus: status, pipelineStage }
      await persistJob(next, 'update_job', { activeStatus: status })
      await enqueue(id, 'hubspot_stage', {
        hubspotProjectId: job.hubspotProjectId,
        hubspotDealId: job.hubspotDealId,
        target: 'project',
        pipelineStage,
      })
      return true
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
        hubspotProjectId: job.hubspotProjectId,
        hubspotDealId: job.hubspotDealId,
        target: 'project',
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
    async (
      jobId: string,
      phase: Job['photos'][0]['phase'],
      caption: string,
      dataUrl: string,
    ): Promise<string | null> => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return null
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
        hubspotProjectId: job.hubspotProjectId,
        hubspotDealId: job.hubspotDealId,
        target: 'project',
        caption: photo.caption,
        phase: photo.phase,
      })
      return photo.id
    },
    [enqueue, jobs],
  )

  const saveCloseout = useCallback(
    async (
      jobId: string,
      payload: {
        notes: string
        punchList: Job['punchList']
        changeOrderEscalated: Job['changeOrderEscalated']
        scopeComplete: Job['scopeComplete']
        customerSignOff: Job['customerSignOff']
      },
    ) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job) return
      const stage: PipelineStage =
        payload.punchList.some((p) => !p.done) || payload.changeOrderEscalated === 'yes'
          ? 'punchlist'
          : 'completed_awaiting_closeout'
      const next: Job = {
        ...job,
        closeoutNotes: payload.notes,
        punchList: payload.punchList,
        changeOrderEscalated: payload.changeOrderEscalated,
        scopeComplete: payload.scopeComplete,
        customerSignOff: payload.customerSignOff,
        activeStatus: 'completed',
        pipelineStage: stage,
      }
      await persistJob(next)
      await enqueue(jobId, 'hubspot_stage', {
        hubspotProjectId: job.hubspotProjectId,
        hubspotDealId: job.hubspotDealId,
        target: 'project',
        pipelineStage: next.pipelineStage,
      })
    },
    [enqueue, jobs, persistJob],
  )

  const saveFieldLog = useCallback(
    async (jobId: string, log: Omit<DailyFieldLog, 'id' | 'createdAt' | 'author'>) => {
      const job = jobs.find((j) => j.id === jobId)
      if (!job || !user) return
      const entry: DailyFieldLog = {
        id: uid('fl'),
        createdAt: new Date().toISOString(),
        author: user.name,
        ...log,
      }
      const next = { ...job, dailyFieldLogs: [entry, ...job.dailyFieldLogs] }
      await saveJob(next)
      setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)))
      await enqueue(jobId, 'add_field_log', {
        hubspotProjectId: job.hubspotProjectId,
        hubspotDealId: job.hubspotDealId,
        target: 'project',
        body: [
          `Field log ${entry.createdAt}`,
          `Work: ${entry.workDone}`,
          `Crew: ${entry.crewOnSite}`,
          `Times: ${entry.startTime}–${entry.endTime} (OT ${entry.overtimeHours}h)`,
          entry.materialsUsed ? `Materials: ${entry.materialsUsed}` : '',
          entry.customerTalk ? `Customer: ${entry.customerTalk}` : '',
          entry.delayCodes.length ? `Delays: ${entry.delayCodes.join(', ')}` : '',
          entry.delayNotes ? `Delay notes: ${entry.delayNotes}` : '',
          `Photos: ${entry.photoIds.length}`,
        ]
          .filter(Boolean)
          .join('\n'),
      })
    },
    [enqueue, jobs, user],
  )

  const saveAppointmentMeasure = useCallback(
    async (id: string, measure: SiteMeasure) => {
      const appt = appointments.find((a) => a.id === id)
      if (!appt) return
      await persistAppointment({ ...appt, measure }, 'update_measure', {
        measure: measure as unknown as Record<string, unknown>,
      })
    },
    [appointments, persistAppointment],
  )

  const addAppointmentNote = useCallback(
    async (id: string, text: string) => {
      const appt = appointments.find((a) => a.id === id)
      if (!appt || !user || !text.trim()) return
      const note = {
        id: uid('note'),
        author: user.name,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      }
      const next = { ...appt, notes: [note, ...appt.notes] }
      await saveAppointment(next)
      setAppointments((prev) => prev.map((a) => (a.id === next.id ? next : a)))
      await enqueue(id, 'add_appointment_note', {
        hubspotDealId: appt.hubspotDealId,
        body: `${note.author}: ${note.text}`,
      })
    },
    [appointments, enqueue, user],
  )

  const attachTakeoff = useCallback(
    async (id: string, file: Omit<TakeoffFile, 'id' | 'attachedAt'>) => {
      const appt = appointments.find((a) => a.id === id)
      if (!appt) return
      const takeoff: TakeoffFile = {
        id: uid('to'),
        ...file,
        attachedAt: new Date().toISOString(),
      }
      const next = { ...appt, takeoffs: [takeoff, ...appt.takeoffs] }
      await persistAppointment(next, 'attach_takeoff', {
        fileName: takeoff.name,
        mimeType: takeoff.mimeType,
        size: takeoff.size,
      })
    },
    [appointments, persistAppointment],
  )

  const flushOutbox = useCallback(async () => {
    setFlushing(true)
    let flushed = 0
    let failed = 0
    try {
      const items = await loadOutbox()
      for (const item of items) {
        const projectId = String(item.payload.hubspotProjectId ?? '')
        const dealId = String(item.payload.hubspotDealId ?? '')
        const target =
          item.payload.target === 'deal' ||
          item.op === 'update_appointment' ||
          item.op === 'add_appointment_note' ||
          item.op === 'attach_takeoff' ||
          item.op === 'update_measure'
            ? 'deal'
            : 'project'
        let result: hubspot.HubspotResult = { ok: true, mock: true }

        if (item.op === 'add_note' || item.op === 'add_field_log') {
          result = await hubspot.addNote(
            projectId || dealId,
            String(item.payload.body ?? ''),
            'project',
          )
        } else if (item.op === 'add_appointment_note') {
          result = await hubspot.addNote(dealId, String(item.payload.body ?? ''), 'deal')
        } else if (item.op === 'add_photo') {
          result = await hubspot.addPhotoStub(projectId || dealId, {
            caption: String(item.payload.caption ?? ''),
            phase: String(item.payload.phase ?? ''),
          })
        } else if (item.op === 'hubspot_stage') {
          result = await hubspot.setProjectStage(
            projectId || dealId,
            item.payload.pipelineStage as PipelineStage,
          )
        } else if (item.op === 'update_ops_checklist') {
          const checklist = (item.payload.checklist ?? {}) as Partial<OpsChecklist>
          result = await hubspot.updateProjectProperties(
            projectId || dealId,
            hubspot.checklistToHubspotProps(checklist),
          )
        } else if (item.op === 'queue_customer_comms') {
          if (item.payload.approve) {
            result = await hubspot.queueCustomerEmail(
              projectId || dealId,
              String(item.payload.contactHint ?? ''),
              String(item.payload.body ?? ''),
            )
          } else {
            result = await hubspot.addProjectNote(
              projectId || dealId,
              `Customer message held by ops:\n${String(item.payload.body ?? '')}`,
            )
          }
        } else if (item.op === 'attach_takeoff') {
          result = await hubspot.addNote(
            dealId,
            `Takeoff attached: ${String(item.payload.fileName ?? 'file')}`,
            'deal',
          )
        } else if (item.op === 'update_measure') {
          const measure = item.payload.measure as SiteMeasure | undefined
          result = await hubspot.updateDealProperties(dealId, {
            bid_floor_area_sf: measure?.sqFt ?? null,
            bid_base_length_lf: measure?.linearFtBase ?? null,
            bid_base_height_in: measure?.baseHeightIn ?? null,
            bid_existing_floor: measure?.existingFloor || null,
            bid_site_notes: measure?.notes || null,
            ff_sync: 'update_measure',
            ff_appt_id: item.jobId,
          })
        } else if (target === 'deal') {
          result = await hubspot.updateDealProperties(dealId, {
            ff_sync: item.op,
            ff_appt_id: item.jobId,
          })
        } else {
          result = await hubspot.updateProjectProperties(projectId || dealId, {
            ff_sync: item.op,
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
      appointments,
      crew,
      estimators,
      opsManagers,
      outbox,
      flushing,
      loginCrew,
      loginEstimator,
      loginOps,
      logout,
      scheduleJobOntoBoard,
      setPendingCustomerMessage,
      approveCustomerComms,
      patchOpsChecklist,
      getJob,
      getAppointment,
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
      saveFieldLog,
      saveAppointmentMeasure,
      addAppointmentNote,
      attachTakeoff,
      flushOutbox,
    }),
    [
      ready,
      online,
      user,
      jobs,
      appointments,
      crew,
      estimators,
      opsManagers,
      outbox,
      flushing,
      loginCrew,
      loginEstimator,
      loginOps,
      logout,
      scheduleJobOntoBoard,
      setPendingCustomerMessage,
      approveCustomerComms,
      patchOpsChecklist,
      getJob,
      getAppointment,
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
      saveFieldLog,
      saveAppointmentMeasure,
      addAppointmentNote,
      attachTakeoff,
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
