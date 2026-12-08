import { NavLink } from 'react-router-dom'

type Mode = 'root' | 'job' | 'estimator'

export function BottomNav({ mode, jobId }: { mode: Mode; jobId?: string }) {
  if (mode === 'job' && jobId) {
    const base = `/jobs/${jobId}`
    return (
      <nav className="bottom-nav" aria-label="Job">
        <NavLink to={base} end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="nav-icon">☰</span>
          BRIEF
        </NavLink>
        <NavLink
          to={`${base}/tonight`}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <span className="nav-icon">✓</span>
          PATH
        </NavLink>
        <NavLink
          to={`${base}/active`}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <span className="nav-icon">▶</span>
          ACTIVE
        </NavLink>
        <NavLink
          to={`${base}/photos`}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <span className="nav-icon">▣</span>
          PHOTOS
        </NavLink>
      </nav>
    )
  }

  if (mode === 'estimator') {
    return (
      <nav className="bottom-nav bottom-nav-2" aria-label="Estimator">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="nav-icon">▦</span>
          APPTS
        </NavLink>
        <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="nav-icon">☺</span>
          ACCOUNT
        </NavLink>
      </nav>
    )
  }

  return (
    <nav className="bottom-nav" aria-label="Main">
      <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
        <span className="nav-icon">▦</span>
        BOARD
      </NavLink>
      <NavLink to="/pack-list" className={({ isActive }) => (isActive ? 'active' : undefined)}>
        <span className="nav-icon">☑</span>
        PACK
      </NavLink>
      <NavLink to="/vehicle" className={({ isActive }) => (isActive ? 'active' : undefined)}>
        <span className="nav-icon">☰</span>
        VEHICLE
      </NavLink>
      <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : undefined)}>
        <span className="nav-icon">☺</span>
        ACCOUNT
      </NavLink>
    </nav>
  )
}
