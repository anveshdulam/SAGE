import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ClerkProvider } from '@clerk/clerk-react'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Notebook from './pages/Notebook'
import Progress from './pages/Progress'
import Arena from './pages/Arena'
import Workout from './pages/Workout'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { ThemeProvider } from './context/ThemeContext'
import { Toaster } from 'react-hot-toast'
import Landing from './pages/Landing'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Publishable Key. Please add VITE_CLERK_PUBLISHABLE_KEY to your .env.local file.")
}

function App() {
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
      <ThemeProvider>
        <Toaster position="bottom-right" toastOptions={{ className: 'glass-panel', style: { background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border)' } }} />
        <Router>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login/*" element={<Login />} />
            <Route path="/sign-up/*" element={<Signup />} />
            
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/workout" element={<Workout />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/arena" element={<Arena />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/notebooks/:id" element={<Notebook />} />
            </Route>
          </Routes>
        </Router>
      </ThemeProvider>
    </ClerkProvider>
  )
}

export default App
