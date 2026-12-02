import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p>Memuat...</p>
  if (!user) return <Navigate to="/login" state={{ dari: location.pathname }} replace />

  return children
}