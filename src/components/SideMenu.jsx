import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  EllipsisVertical, X, Home, FileText, CloudUpload, ShieldCheck, LogOut, History, Inbox,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function SideMenu() {
  const { user, profile, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false)

  // Hanya tampil untuk pengguna yang sudah login
  if (!user) return null

  const tutup = () => setBuka(false)

  async function keluar() {
    tutup()
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <>
      <button
        type="button"
        className="btn-titik"
        aria-label="Buka menu"
        onClick={() => setBuka(true)}
      >
        <EllipsisVertical size={26} />
      </button>

      {/* Latar gelap: klik untuk menutup */}
      <div className={`side-latar ${buka ? 'buka' : ''}`} onClick={tutup} />

      <aside className={`side-menu ${buka ? 'buka' : ''}`}>
        <div className="side-atas">
          <div>
            <strong>{profile?.nama || 'Pengguna'}</strong>
            <small>{isAdmin ? 'Admin' : 'Mahasiswa'}</small>
          </div>
          <button type="button" className="side-tutup" aria-label="Tutup menu" onClick={tutup}>
            <X size={22} />
          </button>
        </div>

        <nav className="side-nav">
          <Link to="/" onClick={tutup}><Home size={20} /> Dashboard</Link>
          <Link to="/laporan-saya" onClick={tutup}><FileText size={20} /> Laporan Saya</Link>
          <Link to="/lapor" onClick={tutup}><CloudUpload size={20} /> Lapor Barang</Link>
          <Link to="/request" onClick={tutup}><Inbox size={20} /> Permintaan</Link>
          <Link to="/riwayat" onClick={tutup}><History size={20} /> Riwayat</Link>
          {isAdmin && (
            <Link to="/admin" onClick={tutup}><ShieldCheck size={20} /> Dashboard Admin</Link>
          )}
        </nav>

        <button type="button" className="side-keluar" onClick={keluar}>
          <LogOut size={20} /> Keluar
        </button>
      </aside>
    </>
  )
}