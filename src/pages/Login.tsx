import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del'] as const

export function Login() {
  const { login } = useApp()
  const navigate = useNavigate()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  function tryLogin(next: string) {
    if (next.length < 4) {
      setPin(next)
      return
    }
    const ok = login(next.slice(0, 4))
    if (ok) {
      setPin('')
      setError('')
      navigate('/', { replace: true })
    } else {
      setPin('')
      setError('Wrong PIN — try 1234 (Mike / foreman)')
    }
  }

  function onKey(k: (typeof KEYS)[number]) {
    setError('')
    if (k === 'clear') {
      setPin('')
      return
    }
    if (k === 'del') {
      setPin((p) => p.slice(0, -1))
      return
    }
    tryLogin((pin + k).slice(0, 4))
  }

  return (
    <div className="login-screen">
      <div className="brand-mark" style={{ width: 56, height: 56, fontSize: '1.4rem' }}>
        FF
      </div>
      <h1>Feature Flooring</h1>
      <p className="muted">Field crew sign-in · sample data for phone trial</p>
      <div className="pin-dots" aria-label="PIN length">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={pin.length > i ? 'filled' : undefined} />
        ))}
      </div>
      {error ? <p style={{ color: '#f0a0a0', textAlign: 'center' }}>{error}</p> : null}
      <div className="pin-pad">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => onKey(k)}>
            {k === 'clear' ? 'C' : k === 'del' ? '⌫' : k}
          </button>
        ))}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>
        Demo PINs: 1234 Mike · 2345 Jose · 3456 Ana · 4567 Devon
      </p>
    </div>
  )
}
