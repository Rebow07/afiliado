import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './views/Login'
import Dashboard from './views/Dashboard'
import Portal from './views/Portal'
import { RefreshCw } from 'lucide-react'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check initial active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <span className="text-sm text-neutral-400 font-semibold">Carregando Rebow...</span>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        {/* Public White-Label Portal Route */}
        <Route path="/portal/:slug" element={<Portal />} />
        
        {/* Root Page (defaults to 'rebow-site' portal or redirects to portal) */}
        <Route path="/" element={<Portal />} />

        {/* Auth Pages */}
        <Route 
          path="/login" 
          element={session ? <Navigate to="/admin" replace /> : <Login onAuthSuccess={(sess) => setSession(sess)} />} 
        />
        <Route 
          path="/register" 
          element={session ? <Navigate to="/admin" replace /> : <Login onAuthSuccess={(sess) => setSession(sess)} />} 
        />

        {/* Secured Admin Dashboard */}
        <Route 
          path="/admin" 
          element={session ? <Dashboard session={session} onLogout={() => setSession(null)} /> : <Navigate to="/login" replace />} 
        />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
