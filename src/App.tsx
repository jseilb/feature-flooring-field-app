import { Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { Account } from './pages/Account'
import { ActiveJob } from './pages/ActiveJob'
import { AppointmentDetail } from './pages/AppointmentDetail'
import { Closeout } from './pages/Closeout'
import { Crew } from './pages/Crew'
import { EstimatorBoard } from './pages/EstimatorBoard'
import { FieldLog } from './pages/FieldLog'
import { Inventory } from './pages/Inventory'
import { JobBoard } from './pages/JobBoard'
import { JobBrief } from './pages/JobBrief'
import { Login } from './pages/Login'
import { PackList } from './pages/PackList'
import { Photos } from './pages/Photos'
import { PreJobPlanning } from './pages/PreJobPlanning'
import { TonightFlow } from './pages/TonightFlow'
import { Vehicle } from './pages/Vehicle'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { ready, user } = useApp()
  if (!ready) return <div className="loading">Loading field app…</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function Home() {
  const { user } = useApp()
  if (user?.appRole === 'estimator') return <EstimatorBoard />
  // Ops uses the same job board with all-jobs visibility + ops actions on briefs
  return <JobBoard />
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
            <Home />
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
        path="/appointments/:id"
        element={
          <RequireAuth>
            <AppointmentDetail />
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
        path="/jobs/:id/tonight"
        element={
          <RequireAuth>
            <TonightFlow />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/pre-job"
        element={
          <RequireAuth>
            <PreJobPlanning />
          </RequireAuth>
        }
      />
      <Route
        path="/jobs/:id/field-log"
        element={
          <RequireAuth>
            <FieldLog />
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
