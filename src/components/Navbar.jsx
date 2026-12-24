import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  MoreVertical, Bell, Home, FileText, CloudUpload, Inbox,
  History, ShieldCheck, LogOut, Menu, X,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

function waktuLalu(iso) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (d < 60) return 'baru saja'
  if (d < 3600) return `${Math.floor(d / 60)} menit lalu`
  if (d < 86400) return `${Math.floor(d / 3600)} jam lalu`
  return `${Math.floor(d / 86400)} hari lalu`
}

export default function Navbar() {
  const { user, profile, isAdmin, recovery } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false)
  const [bukaNotif, setBukaNotif] = useState(false)
  const [menuHp, setMenuHp] = useState(false)
  const [notif, setNotif] = useState([])
  const menuRef = useRef(null)
  const notifRef = useRef(null)

  const tamu = !user || recovery
  const belumDibaca = notif.filter((n) => !n.dibaca).length

  useEffect(() => {
    setBuka(false)
    setBukaNotif(false)
    setMenuHp(false)
  }, [location.pathname, location.hash])

  // Tutup menu / panel notifikasi saat klik di luar
  useEffect(() => {
    function klikLuar(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setBuka(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setBukaNotif(false)
    }
    document.addEventListener('mousedown', klikLuar)
    document.addEventListener('touchstart', klikLuar)
    return () => {
      document.removeEventListener('mousedown', klikLuar)
      document.removeEventListener('touchstart', klikLuar)
    }
  }, [])

  // Muat notifikasi + realtime
  useEffect(() => {
    if (!user || recovery) {
      setNotif([])
      return
    }

    async function muat() {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)
      setNotif(data ?? [])
    }
    muat()

    const kanal = supabase
      .channel('notif-' + user.id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => muat()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(kanal)
    }
  }, [user?.id, recovery])

  async function bukaNotifikasi(n) {
    setBukaNotif(false)
    if (!n.dibaca) {
      await supabase.from('notifications').update({ dibaca: true }).eq('id', n.id)
      setNotif((l) => l.map((x) => (x.id === n.id ? { ...x, dibaca: true } : x)))
    }
    if (n.link) navigate(n.link)
  }

  async function tandaiSemua() {
    await supabase.from('notifications').update({ dibaca: true }).eq('dibaca', false)
    setNotif((l) => l.map((x) => ({ ...x, dibaca: true })))
  }

  async function keluar() {
    setBuka(false)
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  /* ===== Tamu ===== */
  if (tamu) {
    const hash = location.hash || '#beranda'
    const aktif = (h) => (hash === h ? 'aktif' : '')

    return (
      <header className="nav-tamu">
        <Link to="/" className="nav-logo">
          <img src="/logo-uisi.png" alt="UISI" />
          <span>UISI LOST&amp;FOUND</span>
        </Link>

        <nav className={`nav-menu ${menuHp ? 'buka' : ''}`}>
          <Link to="/#beranda" className={aktif('#beranda')}>Beranda</Link>
          <Link to="/#tentang" className={aktif('#tentang')}>Tentang</Link>
          <Link to="/#panduan" className={aktif('#panduan')}>Panduan</Link>
          <Link to="/?auth=masuk" className="hp-ikon">Masuk</Link>
          <Link to="/?auth=daftar" className="hp-ikon">Daftar</Link>
        </nav>

        <div className="nav-aksi">
          <Link to="/?auth=masuk" className="btn-masuk-nav">Masuk</Link>
          <Link to="/?auth=daftar" className="btn-daftar-nav">Daftar</Link>
        </div>

        <button
          type="button"
          className="nav-hamburger"
          aria-label="Menu"
          onClick={() => setMenuHp(!menuHp)}
        >
          {menuHp ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>
    )
  }

  /* ===== Pengguna login ===== */
  const peran =
    profile?.role === 'superadmin' ? 'Superadmin' : isAdmin ? 'Admin' : 'Mahasiswa'

  return (
    <header className="nav-user">
      <Link to="/" className="nav-logo">
        <img src="/logo-uisi.png" alt="UISI" />
        <span>UISI LOST&amp;FOUND</span>
      </Link>

      <div className="nav-user-kanan">
        {/* Lonceng + panel notifikasi */}
        <div className="notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="nav-notif"
            aria-label="Notifikasi"
            onClick={() => { setBukaNotif(!bukaNotif); setBuka(false) }}
          >
            <Bell size={22} />
            {belumDibaca > 0 && (
              <span className="nav-notif-badge">{belumDibaca > 9 ? '9+' : belumDibaca}</span>
            )}
          </button>

          {bukaNotif && (
            <div className="notif-panel">
              <div className="notif-head">
                <strong>Notifikasi</strong>
                {belumDibaca > 0 && (
                  <button type="button" className="btn-link" onClick={tandaiSemua}>
                    Tandai semua dibaca
                  </button>
                )}
              </div>

              {notif.length === 0 && <p className="notif-kosong">Belum ada notifikasi.</p>}

              <div className="notif-list">
                {notif.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`notif-item ${n.dibaca ? '' : 'baru'}`}
                    onClick={() => bukaNotifikasi(n)}
                  >
                    <span>{n.isi || n.pesan || n.judul || 'Notifikasi baru'}</span>
                    <small>{waktuLalu(n.created_at)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Menu titik tiga */}
        <div className="menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="btn-titik"
            aria-label="Menu"
            onClick={() => { setBuka(!buka); setBukaNotif(false) }}
          >
            <MoreVertical size={22} className="hp-sembunyi" />
            <Menu size={28} className="hp-ikon" />
          </button>

          {buka && (
            <div className="menu-titik">
              <div className="menu-profil">
                <strong>{profile?.nama || 'Pengguna'}</strong>
                <small>{peran}</small>
              </div>
              <Link to="/"><Home size={18} /> Dashboard</Link>
              <Link to="/laporan-saya"><FileText size={18} /> Laporan Saya</Link>
              <Link to="/lapor"><CloudUpload size={18} /> Lapor Barang</Link>
              <Link to="/request"><Inbox size={18} /> Permintaan</Link>
              <Link to="/riwayat"><History size={18} /> Riwayat</Link>
              {isAdmin && <Link to="/admin"><ShieldCheck size={18} /> Dashboard Admin</Link>}
              {profile?.role === 'superadmin' && (
                <Link to="/superadmin"><ShieldCheck size={18} /> Dashboard Superadmin</Link>
              )}
              <button type="button" className="menu-keluar" onClick={keluar}>
                <LogOut size={18} /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}