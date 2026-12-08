import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import {
  appointmentStatusLabel,
  equipmentLabel,
  formatApptTime,
  formatWhen,
  mapsUrl,
  mailtoHref,
  telHref,
} from '../lib/format'
import {
  projectFolderOpenInstructions,
  projectFolderPath,
} from '../lib/projectFolder'
import type { EquipmentRemoval, SiteMeasure, TriState } from '../types'

export function AppointmentDetail() {
  const { id = '' } = useParams()
  const { getAppointment, addAppointmentNote, attachTakeoff, saveAppointmentMeasure } = useApp()
  const navigate = useNavigate()
  const appt = getAppointment(id)
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [measure, setMeasure] = useState<SiteMeasure | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!appt) {
    return (
      <div className="app-shell page">
        <p>Appointment not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const m = measure ?? appt.measure
  const cityZip = appt.address.includes(appt.cityState) ? appt.address : `${appt.address}`
  const folderPath = projectFolderPath(appt.projectFolderYear, appt.projectFolderName)
  const openSteps = projectFolderOpenInstructions(appt.projectFolderYear, appt.projectFolderName)

  function patchMeasure(patch: Partial<SiteMeasure>) {
    setMeasure({ ...m, ...patch, kits: { ...m.kits, ...(patch.kits ?? {}) } })
  }

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate('/')}>
          ← Appointments
        </button>
        <div className="page-header">
          <div>
            <h1>{appt.customer}</h1>
            <p className="page-sub">{appt.cityState}</p>
          </div>
          <span
            className={`pill ${
              appt.status === 'confirmed'
                ? 'pill-green'
                : appt.status === 'tentative'
                  ? 'pill-muted'
                  : 'pill-night'
            }`}
          >
            {appointmentStatusLabel(appt.status)}
          </span>
        </div>

        <div className="window-block highlight">
          <div className="window-times sm">{formatApptTime(appt.start, appt.end)}</div>
          <div className="window-dates">
            {new Date(appt.start).toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </div>
        </div>

        <div className="action-grid">
          <a className="action-btn primary" href={telHref(appt.contact.phone)}>
            Call {appt.contact.name.split(' ')[0]}
          </a>
          <a
            className="action-btn"
            href={mapsUrl(appt.address, appt.cityState)}
            target="_blank"
            rel="noreferrer"
          >
            Navigate
          </a>
        </div>

        <div className="section-label">Project folder</div>
        <div className="card brief-highlight">
          <p className="muted" style={{ marginTop: 0 }}>
            PROJECT MASTER FOLDER path
          </p>
          <p className="folder-path">{folderPath}</p>
          <ol className="open-steps">
            {openSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(folderPath)
                setMsg('Folder path copied')
                setTimeout(() => setMsg(''), 2000)
              } catch {
                setMsg('Copy failed — select the path manually')
              }
            }}
          >
            Copy folder path
          </button>
        </div>

        <div className="section-label">Location</div>
        <div className="card">
          <p style={{ margin: 0 }}>{cityZip}</p>
          {appt.driveNotes ? <p className="muted">{appt.driveNotes}</p> : null}
        </div>

        <div className="section-label">Contact</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Name</dt>
              <dd>
                {appt.contact.name} — {appt.contact.role}
              </dd>
            </div>
            {appt.phones.map((p) => (
              <div className="kv-row" key={p}>
                <dt>Phone</dt>
                <dd>
                  <a href={telHref(p)}>{p}</a>
                </dd>
              </div>
            ))}
            {appt.contact.email ? (
              <div className="kv-row">
                <dt>Email</dt>
                <dd style={{ overflowWrap: 'anywhere' }}>
                  <a href={mailtoHref(appt.contact.email)}>{appt.contact.email}</a>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="section-label">Scope &amp; deal</div>
        <div className="card">
          <dl className="kv">
            <div className="kv-row">
              <dt>Scope</dt>
              <dd>{appt.scope}</dd>
            </div>
            <div className="kv-row">
              <dt>HubSpot</dt>
              <dd>
                <span className="pill pill-outline">{appt.hubspotDealId}</span>
                <div className="muted" style={{ marginTop: 6 }}>
                  Mock deal id — sync stub only
                </div>
              </dd>
            </div>
            <div className="kv-row">
              <dt>Subject</dt>
              <dd>{appt.subject}</dd>
            </div>
          </dl>
        </div>

        <div className="section-label">Structured measure (NJR / worksheet)</div>
        <div className="card">
          <p className="muted" style={{ marginTop: 0 }}>
            Capture SF / LF / base / kits for handoff. Takeoff import first; drawing later.
          </p>
          <div className="measure-grid">
            <div>
              <label className="field-label" htmlFor="sqft">
                Floor SF
              </label>
              <input
                id="sqft"
                type="text"
                inputMode="decimal"
                value={m.sqFt ?? ''}
                onChange={(e) =>
                  patchMeasure({
                    sqFt: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="lf">
                Base LF
              </label>
              <input
                id="lf"
                type="text"
                inputMode="decimal"
                value={m.linearFtBase ?? ''}
                onChange={(e) =>
                  patchMeasure({
                    linearFtBase: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="bh">
                Base height (in)
              </label>
              <input
                id="bh"
                type="text"
                inputMode="decimal"
                value={m.baseHeightIn ?? ''}
                onChange={(e) =>
                  patchMeasure({
                    baseHeightIn: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="4"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="k6045">
                Kits 6045
              </label>
              <input
                id="k6045"
                type="text"
                inputMode="numeric"
                value={m.kits.floor6045 || ''}
                onChange={(e) =>
                  patchMeasure({
                    kits: {
                      ...m.kits,
                      floor6045: Number(e.target.value) || 0,
                    },
                  })
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="k6010">
                Kits 6010
              </label>
              <input
                id="k6010"
                type="text"
                inputMode="numeric"
                value={m.kits.base6010 || ''}
                onChange={(e) =>
                  patchMeasure({
                    kits: {
                      ...m.kits,
                      base6010: Number(e.target.value) || 0,
                    },
                  })
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="color">
                Kit color
              </label>
              <input
                id="color"
                type="text"
                value={m.kits.color}
                onChange={(e) =>
                  patchMeasure({ kits: { ...m.kits, color: e.target.value } })
                }
                placeholder="Color / blend"
              />
            </div>
          </div>

          <label className="field-label" htmlFor="exist">
            Existing floor / base
          </label>
          <input
            id="exist"
            type="text"
            value={m.existingFloor}
            onChange={(e) => patchMeasure({ existingFloor: e.target.value })}
            placeholder="Tile, VCT, failed epoxy…"
          />

          <div className="field-label">Equipment removal</div>
          <div className="segment segment-3">
            {(
              [
                ['customer', 'Customer'],
                ['feature_flooring', 'FF'],
                ['shared', 'Shared'],
              ] as const
            ).map(([v, lab]) => (
              <button
                key={v}
                type="button"
                className={m.equipmentRemoval === v ? 'active' : undefined}
                onClick={() => patchMeasure({ equipmentRemoval: v as EquipmentRemoval })}
              >
                {lab}
              </button>
            ))}
          </div>
          {m.equipmentRemoval ? (
            <p className="hint">Removal by {equipmentLabel(m.equipmentRemoval)}</p>
          ) : null}

          <div className="field-label">Overnight / hotel?</div>
          <div className="segment">
            {(
              [
                ['yes', 'Yes'],
                ['no', 'No'],
                ['na', 'N/A'],
              ] as const
            ).map(([v, lab]) => (
              <button
                key={v}
                type="button"
                className={m.overnight === v ? 'active' : undefined}
                onClick={() => patchMeasure({ overnight: v as TriState })}
              >
                {lab}
              </button>
            ))}
          </div>

          <label className="field-label" htmlFor="mnotes">
            Measure notes
          </label>
          <textarea
            id="mnotes"
            value={m.notes}
            onChange={(e) => patchMeasure({ notes: e.target.value })}
            placeholder="Soft spots, drains, access…"
          />

          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 12 }}
            onClick={async () => {
              await saveAppointmentMeasure(appt.id, m)
              setMeasure(null)
              setMsg('Measure saved · outbox stub')
              setTimeout(() => setMsg(''), 2500)
            }}
          >
            Save measure form
          </button>
        </div>

        <div className="section-label">Visit notes</div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Site notes, measurements, customer asks…"
        />
        <div style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await addAppointmentNote(appt.id, note)
              setNote('')
              setMsg('Note saved · queued for HubSpot outbox')
              setTimeout(() => setMsg(''), 2500)
            }}
          >
            Save note (offline outbox)
          </button>
        </div>
        {msg ? <p className="hint">{msg}</p> : null}
        <div className="card" style={{ marginTop: 12 }}>
          {appt.notes.length === 0 ? (
            <p className="muted">No notes yet.</p>
          ) : (
            appt.notes.map((n) => (
              <div className="note-item" key={n.id}>
                <div className="who">
                  {n.author} · {formatWhen(n.createdAt)}
                </div>
                <div>{n.text}</div>
              </div>
            ))
          )}
        </div>

        <div className="section-label">Import takeoff</div>
        <div className="card">
          <p className="muted" style={{ marginTop: 0 }}>
            Attach a takeoff file for now. Drawing canvas comes later.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.xlsx,.csv,.dwg,.dxf,image/*,application/pdf"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              await attachTakeoff(appt.id, {
                name: file.name,
                size: file.size,
                mimeType: file.type || 'application/octet-stream',
              })
              setMsg(`Attached ${file.name}`)
              setTimeout(() => setMsg(''), 2500)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileRef.current?.click()}
          >
            Import takeoff file
          </button>
          {appt.takeoffs.length > 0 ? (
            <div style={{ marginTop: 12 }}>
              {appt.takeoffs.map((t) => (
                <div className="note-item" key={t.id}>
                  <strong>{t.name}</strong>
                  <div className="muted">
                    {(t.size / 1024).toFixed(1)} KB · {formatWhen(t.attachedAt)}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <BottomNav mode="estimator" />
    </div>
  )
}
