import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../context/AppContext'
import { formatWhen } from '../lib/format'

export function Account() {
  const { user, logout, outbox, flushOutbox, flushing, online } = useApp()
  const navigate = useNavigate()
  const [msg, setMsg] = useState('')

  return (
    <div className="app-shell">
      <div className="page">
        <div className="page-header">
          <div className="brand-row">
            <BrandMark variant="mark" />
            <div>
              <h1>Account</h1>
              <p className="page-sub">
                {user?.name} · {user?.title}
              </p>
            </div>
          </div>
          <span className={`online-pill ${online ? '' : 'off'}`}>
            {online ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="section-label">Sync</div>
        <div className="card">
          <p style={{ marginTop: 0 }}>
            HubSpot client: <strong>mock mode</strong> (no browser token)
          </p>
          <p className="muted">
            Ops / crew writes target <strong>Project</strong> (stages, checklist, notes, photos).
            Estimator writes target <strong>Deal</strong> (bid_* / measure). Field briefs also read
            the linked Deal for estimate context.
          </p>
          <p className="muted">
            Outbox pending: <strong>{outbox.length}</strong>
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={flushing || outbox.length === 0}
            onClick={async () => {
              const r = await flushOutbox()
              setMsg(`Flushed ${r.flushed}, failed ${r.failed}`)
            }}
          >
            {flushing ? 'Flushing…' : 'Flush outbox now'}
          </button>
          {msg ? <p className="hint">{msg}</p> : null}
        </div>

        {outbox.length > 0 ? (
          <>
            <div className="section-label">Pending ops</div>
            <div className="card">
              {outbox.slice(0, 12).map((o) => (
                <div className="note-item" key={o.id}>
                  <div className="who">
                    {o.op} · {formatWhen(o.createdAt)}
                  </div>
                  <div className="muted">{o.jobId}</div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <div className="section-label">Session</div>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            await logout()
            navigate('/login', { replace: true })
          }}
        >
          Sign out
        </button>
        <p className="hint">Install from browser share / Add to Home Screen for phone trial.</p>
      </div>
      <BottomNav mode={user?.appRole === 'estimator' ? 'estimator' : 'root'} />
    </div>
  )
}
