import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../context/AppContext'
import type { AppRole } from '../types'

export function Login() {
  const { loginCrew, loginEstimator, loginOps, crew, estimators, opsManagers } = useApp()
  const navigate = useNavigate()
  const [role, setRole] = useState<AppRole | null>(null)

  return (
    <div className="login-screen">
      <BrandMark variant="stacked" className="login-logo" />
      <div className="hazard-stripe" aria-hidden="true" />
      <p className="muted serial-id">Field ops · sample data · phone trial</p>

      {!role ? (
        <>
          <div className="section-label" style={{ textAlign: 'center' }}>
            Choose role
          </div>
          <div className="stack-gap" style={{ marginTop: 8 }}>
            <button type="button" className="btn crew-pick" onClick={() => setRole('ops')}>
              <span className="crew-pick-name">Operations</span>
              <span className="muted">Schedule jobs · approve customer messages</span>
            </button>
            <button type="button" className="btn crew-pick" onClick={() => setRole('crew')}>
              <span className="crew-pick-name">Crew</span>
              <span className="muted">Install jobs · one job per night</span>
            </button>
            <button type="button" className="btn crew-pick" onClick={() => setRole('estimator')}>
              <span className="crew-pick-name">Estimator</span>
              <span className="muted">Site-visit appointments · Outlook style</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <button type="button" className="back-link" onClick={() => setRole(null)}>
            ← Change role
          </button>
          <div className="section-label" style={{ textAlign: 'center' }}>
            {role === 'crew'
              ? "Who's on shift?"
              : role === 'ops'
                ? "Who's in ops?"
                : "Who's estimating?"}
          </div>
          <div className="stack-gap" style={{ marginTop: 8 }}>
            {role === 'crew'
              ? crew.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className="btn crew-pick"
                    onClick={() => {
                      if (loginCrew(member.id)) navigate('/', { replace: true })
                    }}
                  >
                    <span className="crew-pick-name">{member.name}</span>
                    <span className="muted">
                      {member.title} · {member.role}
                    </span>
                  </button>
                ))
              : role === 'ops'
                ? opsManagers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      className="btn crew-pick"
                      onClick={() => {
                        if (loginOps(member.id)) navigate('/', { replace: true })
                      }}
                    >
                      <span className="crew-pick-name">{member.name}</span>
                      <span className="muted">{member.title}</span>
                    </button>
                  ))
                : estimators.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      className="btn crew-pick"
                      onClick={() => {
                        if (loginEstimator(member.id)) navigate('/', { replace: true })
                      }}
                    >
                      <span className="crew-pick-name">{member.name}</span>
                      <span className="muted">{member.title}</span>
                    </button>
                  ))}
          </div>
        </>
      )}
      <p className="hint" style={{ textAlign: 'center' }}>
        Tap your name to continue. Ops (Brandy) schedules jobs and approves customer messages — not
        the estimator lane.
      </p>
    </div>
  )
}
