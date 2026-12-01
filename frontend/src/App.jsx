import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './components/Toast'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import Landing from './pages/Landing'
import Explore from './pages/Explore'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Resume from './pages/Resume'
import Assessments from './pages/Assessments'
import Careers from './pages/Careers'
import SkillGap from './pages/SkillGap'
import Roadmap from './pages/Roadmap'
import InterviewPrep from './pages/InterviewPrep'
import Passport from './pages/Passport'
import PublicPassport from './pages/PublicPassport'
import Admin from './pages/Admin'

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  return children
}

// only admins may open the admin panel
function AdminOnly({ children }) {
  const { user } = useAuth()
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/p/:slug" element={<PublicPassport />} />

            <Route element={<Protected><Layout /></Protected>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/assessments" element={<Assessments />} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/careers/:roleId" element={<SkillGap />} />
              <Route path="/roadmap" element={<Roadmap />} />
              <Route path="/prep" element={<InterviewPrep />} />
              <Route path="/passport" element={<Passport />} />
              <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
