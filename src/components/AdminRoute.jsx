import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AdminRoute({ children }) {
  const { user, profile, isAdmin, loading } = useAuth()

  if (loading || (user && profile === undefined)) return <p>Memuat...</p>
  if (!user) return <Navigate to="/login" state={{ dari: '/admin' }} replace />
  if (!isAdmin) return <p>Halaman ini hanya untuk admin.</p>

  return children
}