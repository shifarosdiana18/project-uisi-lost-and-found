import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function SuperAdminRoute({ children }) {
  const { user, loading } = useAuth()
  const [ok, setOk] = useState(null) // null = memeriksa

  useEffect(() => {
    if (loading) return
    if (!user) {
      setOk(false)
      return
    }
    supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => setOk(data?.role === 'superadmin'))
  }, [user?.id, loading])

  if (loading || ok === null) return <p>Memuat...</p>
  if (!ok) return <Navigate to="/" replace />
  return children
}