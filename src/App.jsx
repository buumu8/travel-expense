import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from './store/useStore'
import { nextOnboardingStep, rememberAfter, peekAfter, clearAfter } from './lib/nav'
import TripLayout from './components/TripLayout'
import Landing from './pages/Landing'
import Consent from './pages/Consent'
import ProfileSetup from './pages/ProfileSetup'
import Trips from './pages/Trips'
import CreateTrip from './pages/CreateTrip'
import JoinTrip from './pages/JoinTrip'
import TripHome from './pages/TripHome'
import AddExpense from './pages/AddExpense'
import ExpenseDetail from './pages/ExpenseDetail'
import Activity from './pages/Activity'
import Wallets from './pages/Wallets'
import Settle from './pages/Settle'
import TripSettings from './pages/TripSettings'
import Settings from './pages/Settings'

function RequireUser() {
  const user = useStore((s) => s.user)
  const { pathname } = useLocation()
  const step = nextOnboardingStep(user)

  useEffect(() => {
    if (!step && peekAfter() === pathname) clearAfter()
  }, [step, pathname])

  if (step) {
    rememberAfter(pathname)
    return <Navigate to={step} replace />
  }
  return <Outlet />
}

export default function App() {
  return (
    <div className="relative mx-auto min-h-dvh max-w-md bg-slate-50 shadow-2xl shadow-slate-300/40">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/consent" element={<Consent />} />
        <Route path="/profile" element={<ProfileSetup />} />
        <Route element={<RequireUser />}>
          <Route path="/trips" element={<Trips />} />
          <Route path="/trips/new" element={<CreateTrip />} />
          <Route path="/join/:code" element={<JoinTrip />} />
          <Route path="/me" element={<SettingsSafe />} />
          <Route path="/t/:tripId/add" element={<AddExpense />} />
          <Route path="/t/:tripId/e/:expenseId/edit" element={<AddExpense />} />
          <Route path="/t/:tripId" element={<TripLayout />}>
            <Route index element={<TripHome />} />
            <Route path="activity" element={<Activity />} />
            <Route path="wallets" element={<Wallets />} />
            <Route path="settle" element={<Settle />} />
            <Route path="settings" element={<TripSettings />} />
            <Route path="e/:expenseId" element={<ExpenseDetail />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

/** Wraps Settings (/me) so its back button uses replace, preventing history loops. */
function SettingsSafe() {
  const nav = useNavigate()
  return <Settings onBack={() => nav('/trips', { replace: true })} />
}