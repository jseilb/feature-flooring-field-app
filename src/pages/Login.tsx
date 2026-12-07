import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export function Login() {
  const { login, crew } = useApp()
  const navigate = useNavigate()

  return (
    <div className="login-screen">
      <div className="brand-mark" style={{ width: 56, height: 56, fontSize: '1.4rem' }}>
        FF
      </div>
      <h1>Feature Flooring</h1>
      <p className="muted">Field crew sign-in · sample data for phone trial</p>

      <div className="section-label" style={{ textAlign: 'center' }}>
        Who&apos;s on shift?
      </div>
      <div className="stack-gap" style={{ marginTop: 8 }}>
        {crew.map((member) => (
          <button
            key={member.id}
            type="button"
            className="btn crew-pick"
            onClick={() => {
              if (login(member.id)) navigate('/', { replace: true })
            }}
          >
            <span className="crew-pick-name">{member.name}</span>
            <span className="muted">
              {member.title} · {member.role}
            </span>
          </button>
        ))}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>
        Tap your name to continue. No password for this mock pilot.
      </p>
    </div>
  )
}
