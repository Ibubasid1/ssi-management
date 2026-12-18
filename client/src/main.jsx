import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router'
import { AuthProvider, HOME_BY_ROLE, useAuth } from './auth/AuthContext'
import RequireRole from './auth/RequireRole.jsx'
import './index.css'
import AdminDashboard from './pages/AdminDashboard'
import AdminRegistrations from './pages/AdminRegistrations'
import OrganizerDashboard from './pages/OrganizerDashboard'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ResetPassword from './pages/ResetPassword'
import ForgotPassword from './pages/ForgotPassword'
import ChangePassword from './pages/ChangePassword'
import Verify from './pages/Verify'
import CreateEvent from './pages/CreateEvent'
import BrowseEvents from './pages/BrowseEvents'
import EditEvent from './pages/EditEvent'
import CheckIn from './pages/CheckIn'
import EventStats from './pages/EventStats'
import ExportAttendees from './pages/ExportAttendees'
import EventRegistration from './pages/EventRegistration'
import Scrum17MyRegistrations from './pages/Scrum17MyRegistrations.jsx'
import Scrum19PendingEvents from './pages/Scrum19PendingEvents.jsx'
import ReviewEvent from './pages/ReviewEvent'

function RootRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? (HOME_BY_ROLE[user.role] ?? '/login'): '/login'} replace />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/login" element={<Login />} />
        <Route path="/student" element={<RequireRole roles={['STUDENT']}><BrowseEvents /></RequireRole>} />
        <Route path="/student/register" element={<RequireRole roles={['STUDENT']}><EventRegistration /></RequireRole>} />
        <Route path="/student/events/:id/register" element={<RequireRole roles={['STUDENT']}><EventRegistration /></RequireRole>} />
        <Route path="/student/registrations" element={<RequireRole roles={['STUDENT']}><Scrum17MyRegistrations /></RequireRole>} />
        <Route path="/organizer" element={<RequireRole roles={['ORGANIZER']}><OrganizerDashboard /></RequireRole>} />
        <Route path="/organizer/events/new" element={<RequireRole roles={['ORGANIZER']}><CreateEvent /></RequireRole>} />
        <Route path="/organizer/events/:id/edit" element={<RequireRole roles={['ORGANIZER']}><EditEvent /></RequireRole>} />
        <Route path="/organizer/stats" element={<RequireRole roles={['ORGANIZER', 'ADMIN']}><EventStats /></RequireRole>} />
        <Route path="/organizer/events/:id/stats" element={<RequireRole roles={['ORGANIZER', 'ADMIN']}><EventStats /></RequireRole>} />
        <Route path="/admin" element={<RequireRole roles={['ADMIN']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/pending-events" element={<RequireRole roles={['ADMIN']}><Scrum19PendingEvents /></RequireRole>} />
        <Route path="/admin/events/:id/review" element={<RequireRole roles={['ADMIN']}><ReviewEvent /></RequireRole>} />
        <Route path="/admin/registrations" element={<RequireRole roles={['ADMIN']}><AdminRegistrations /></RequireRole>} />
        <Route path="/change-password" element={<RequireRole roles={['STUDENT', 'ORGANIZER', 'ADMIN']}><ChangePassword /></RequireRole>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/organizer/check-in" element={<RequireRole roles={['ORGANIZER']}><CheckIn /></RequireRole>} />
        <Route path="/organizer/export-attendees" element={<RequireRole roles={['ORGANIZER']}><ExportAttendees /></RequireRole>} />
      </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)