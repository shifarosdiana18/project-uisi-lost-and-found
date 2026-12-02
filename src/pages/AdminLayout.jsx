import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Flag, Tags, Download, Inbox, Clock,
  History, MapPin, Users, KeyRound, ScrollText, Settings, LogOut,
  Megaphone, // PENGUMUMAN
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const MENU_ADMIN = [
  { to: '/admin', label: 'Dashboard', ikon: LayoutDashboard, end: true },
  { to: '/admin/laporan', label: 'Kelola Laporan', ikon: FileText },
  { to: '/admin/bermasalah', label: 'Laporan Bermasalah', ikon: Flag },
  { to: '/admin/kategori', label: 'Kelola Kategori', ikon: Tags },
  { to: '/admin/ekspor', label: 'Ekspor Laporan', ikon: Download },
  { to: '/admin/klaim', label: 'Pengajuan Klaim', ikon: Inbox },
  { to: '/admin/pengumuman', label: 'Pengumuman', ikon: Megaphone }, // PENGUMUMAN
  { to: '/admin/kedaluwarsa', label: 'Barang Kedaluwarsa', ikon: Clock },
  { to: '/admin/riwayat', label: 'Riwayat Aktivitas', ikon: History },
  { to: '/admin/lokasi', label: 'Kelola Lokasi', ikon: MapPin },
]

const MENU_SUPER = [
  { to: '/admin', label: 'Dashboard', ikon: LayoutDashboard, end: true },
  { to: '/admin/laporan', label: 'Kelola Laporan', ikon: FileText },
  { to: '/admin/bermasalah', label: 'Laporan Bermasalah', ikon: Flag },
  { to: '/admin/kategori', label: 'Kelola Kategori', ikon: Tags },
  { to: '/admin/lokasi', label: 'Kelola Lokasi', ikon: MapPin },
  { to: '/admin/ekspor', label: 'Ekspor Laporan', ikon: Download },
  { to: '/admin/klaim', label: 'Pengajuan Klaim', ikon: Inbox },
  { to: '/admin/pengumuman', label: 'Pengumuman', ikon: Megaphone }, // PENGUMUMAN
  { to: '/admin/kedaluwarsa', label: 'Barang Kedaluwarsa', ikon: Clock },
  { seksi: 'Pengelolaan Sistem' },
  { to: '/admin/pengguna', label: 'Manajemen Pengguna', ikon: Users },
  { to: '/admin/hak-akses', label: 'Kelola Hak Akses', ikon: KeyRound },
  { to: '/admin/audit', label: 'Audit Log', ikon: ScrollText },
  { to: '/admin/pengaturan', label: 'Pengaturan Sistem', ikon: Settings },
  { to: '/admin/perubahan', label: 'Riwayat Perubahan', ikon: History },
]

export default function AdminLayout() {
  const { profile, isSuperadmin } = useAuth()
  const navigate = useNavigate()
  const menu = isSuperadmin ? MENU_SUPER : MENU_ADMIN
  const nama = profile?.nama || 'Admin'
  const peran = isSuperadmin ? 'Superadmin' : 'Admin'

  async function keluar() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-logo">
          <span className="adm-logo-kotak">UISI</span>
          <strong>Lost and Found<br />UISI</strong>
        </div>

        <nav className="adm-nav">
          {menu.map((m) =>
            m.seksi ? (
              <p className="adm-seksi" key={m.seksi}>{m.seksi}</p>
            ) : (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) => (isActive ? 'aktif' : '')}
              >
                <m.ikon size={19} /> {m.label}
              </NavLink>
            )
          )}
        </nav>

        <button type="button" className="adm-keluar" onClick={keluar}>
          <LogOut size={19} /> Logout
        </button>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <div>
            <h1>Halo, {nama.split(' ')[0]} 👋</h1>
            <p>
              {isSuperadmin
                ? 'Kelola sistem dengan bijak untuk pengalaman terbaik pengguna'
                : 'Selamat datang di dashboard Lost and Found UISI'}
            </p>
          </div>
          <div className="adm-user">
            <Link to="/" className="adm-ke-situs">Lihat situs</Link>
            <span className="adm-avatar">{nama.charAt(0).toUpperCase()}</span>
            <span>
              <strong>{nama}</strong>
              <small>{peran}</small>
            </span>
          </div>
        </header>

        <div className="adm-isi">
          <Outlet />
        </div>
      </div>
    </div>
  )
}