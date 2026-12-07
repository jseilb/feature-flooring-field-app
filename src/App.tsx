import { Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { Account } from './pages/Account'
import { ActiveJob } from './pages/ActiveJob'
import { Closeout } from './pages/Closeout'
import { Crew } from './pages/Crew'
import { Inventory } from './pages/Inventory'
import { JobBoard } from './pages/JobBoard'
import { JobBrief } from './pages/JobBrief'
import { Login } from './pages/Login'
import { PackList } from './pages/PackList'
import { Photos } from './pages/Photos'
import { Vehicle } from './pages/Vehicle'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { ready, user } = useApp()
  if (!ready) return <div className="loading">Loading field app…</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function AppRoutes() {
  const { ready, user } = useApp()
  if (!ready) return <div className="loading">Loading field app…</div>

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <JobBoard />
          </RequireAuth>
        }
      />
      <Route
        path="/pack-list"
        element={
          <RequireAuth>
            <PackList global />
          </RequireAuth>
        }
      />
      <Route
        path="/vehicle"
        element={
          <RequireAuth>
            <Vehicle global />
          </RequireAuth>
        }
      />
      <Route
        path="/account"
        element={
          <RequireAuth>
            <Account />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id"
        element={
          <RequireAuth>
            <JobBrief />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/active"
        element={
          <RequireAuth>
            <ActiveJob />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/crew"
        element={
          <RequireAuth>
            <Crew />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/inventory"
        element={
          <RequireAuth>
            <Inventory />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/photos"
        element={
          <RequireAuth>
            <Photos />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/pack"
        element={
          <RequireAuth>
            <PackList />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/vehicle"
        element={
          <RequireAuth>
            <Vehicle />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/closeout"
        element={
          <RequireAuth>
            <Closeout />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  )
}
