import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, LayoutDashboard, Home, LogOut, ShieldCheck, UserCog, UserX } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const LABEL_PERAN = { mahasiswa: 'Mahasiswa', admin: 'Admin', superadmin: 'Superadmin' }

export default function SuperAdmin() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [pengguna, setPengguna] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [cari, setCari] = useState('')
  const [filterPeran, setFilterPeran] = useState('')

  async function muat() {
    setError('')
    const { data, error } = await supabase.rpc('daftar_pengguna')
    if (error) setError('Gagal memuat pengguna: ' + error.message)
    setPengguna(data ?? [])
    setLoading(false)
  }

  useEffect(() => { muat() }, [])

  function beriInfo(teks) {
    setInfo(teks)
    setTimeout(() => setInfo(''), 3000)
  }

  async function keluar() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  async function gantiPeran(u, peran) {
    if (peran === u.role) return
    const pesan =
      peran === 'superadmin'
        ? `Jadikan ${u.nama || u.email} SUPERADMIN? Ia akan punya akses penuh, termasuk mengelola akun.`
        : `Ubah peran ${u.nama || u.email} menjadi ${LABEL_PERAN[peran]}?`
    if (!window.confirm(pesan)) return
    const { error } = await supabase.rpc('ubah_peran', { p_user: u.id, p_role: peran })
    if (error) return setError(error.message)
    beriInfo('Peran diperbarui.')
    muat()
  }

  async function gantiAktif(u) {
    const baru = !u.aktif
    if (!baru && !window.confirm(`Nonaktifkan akun ${u.nama || u.email}?`)) return
    const { error } = await supabase.rpc('ubah_aktif', { p_user: u.id, p_aktif: baru })
    if (error) return setError(error.message)
    beriInfo(baru ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.')
    muat()
  }

  const stat = useMemo(() => ({
    total: pengguna.length,
    admin: pengguna.filter((p) => p.role === 'admin').length,
    superadmin: pengguna.filter((p) => p.role === 'superadmin').length,
    nonaktif: pengguna.filter((p) => !p.aktif).length,
  }), [pengguna])

  const daftar = pengguna.filter((p) => {
    if (filterPeran && p.role !== filterPeran) return false
    const q = cari.trim().toLowerCase()
    if (!q) return true
    return [p.nama, p.nim, p.email].some((v) => (v || '').toLowerCase().includes(q))
  })

  return (
    <div className="adm-layout">
      <aside className="adm-side">
        <Link to="/" className="adm-logo">
          <img src="/logo-uisi.png" alt="UISI" />
        </Link>

        <nav>
          <button type="button" className="aktif">
            <Users size={20} /> Pengguna
          </button>
          <Link to="/admin" className="adm-link">
            <LayoutDashboard size={20} /> Dashboard Admin
          </Link>
        </nav>

        <div className="adm-side-bawah">
          <Link to="/"><Home size={20} /> Ke Beranda</Link>
          <button type="button" className="adm-keluar" onClick={keluar}>
            <LogOut size={20} /> Keluar
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-atas">
          <strong className="adm-brand"><span>UISI</span> LOST&amp;FOUND</strong>
          <div className="adm-user">
            <span className="adm-avatar">{(profile?.nama || 'S')[0].toUpperCase()}</span>
            {profile?.nama || 'Superadmin'}
          </div>
        </header>

        <div className="adm-isi">
          <h1>Dashboard Superadmin</h1>
          <p className="adm-sub">Kelola akun pengguna, peran admin, dan status akun.</p>

          {error && <p className="error">{error}</p>}
          {info && <p className="info">{info}</p>}
          {loading && <p>Memuat...</p>}

          {!loading && (
            <>
              <div className="adm-stat">
                <div className="adm-kartu">
                  <span className="adm-ikon"><Users size={26} /></span>
                  <div><small>Total Pengguna</small><strong>{stat.total}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><UserCog size={26} /></span>
                  <div><small>Admin</small><strong>{stat.admin}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><ShieldCheck size={26} /></span>
                  <div><small>Superadmin</small><strong>{stat.superadmin}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><UserX size={26} /></span>
                  <div><small>Akun Nonaktif</small><strong>{stat.nonaktif}</strong></div>
                </div>
              </div>

              <section className="adm-box">
                <div className="adm-filter">
                  <input
                    placeholder="Cari nama, NIM, atau email..."
                    value={cari}
                    onChange={(e) => setCari(e.target.value)}
                  />
                  <select value={filterPeran} onChange={(e) => setFilterPeran(e.target.value)}>
                    <option value="">Semua peran</option>
                    <option value="mahasiswa">Mahasiswa</option>
                    <option value="admin">Admin</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                </div>

                <div className="adm-tabel-wrap">
                  <table className="adm-tabel">
                    <thead>
                      <tr>
                        <th>Pengguna</th>
                        <th>NIM</th>
                        <th>Terdaftar</th>
                        <th>Peran</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daftar.length === 0 && (
                        <tr><td colSpan="6">Tidak ada pengguna yang cocok.</td></tr>
                      )}
                      {daftar.map((p) => {
                        const saya = p.id === user?.id
                        return (
                          <tr key={p.id} className={p.aktif ? '' : 'baris-nonaktif'}>
                            <td>
                              <strong>{p.nama || '-'}</strong>{saya && ' (kamu)'}
                              <small>{p.email}</small>
                            </td>
                            <td>{p.nim || '-'}</td>
                            <td>{new Date(p.dibuat).toLocaleDateString('id-ID')}</td>
                            <td>
                              <select
                                value={p.role}
                                disabled={saya}
                                onChange={(e) => gantiPeran(p, e.target.value)}
                              >
                                <option value="mahasiswa">Mahasiswa</option>
                                <option value="admin">Admin</option>
                                <option value="superadmin">Superadmin</option>
                              </select>
                            </td>
                            <td>
                              <span className={`mod ${p.aktif ? 'mod-disetujui' : 'mod-ditolak'}`}>
                                {p.aktif ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td>
                              {!saya && (
                                <button
                                  className={`kecil ${p.aktif ? 'btn-tolak' : 'btn-setuju'}`}
                                  onClick={() => gantiAktif(p)}
                                >
                                  {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}