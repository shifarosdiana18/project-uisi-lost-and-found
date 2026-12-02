import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Send, Home, FileText, CloudUpload, Inbox, History, ShieldCheck, LogOut,
  Bell, User, Eye,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useLapor } from '../context/LaporContext'

function labelHari(s) {
  return new Date(s).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}
function jam(s) {
  return new Date(s)
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    .replace(':', '.')
}

export default function Pesan() {
  const { id } = useParams()
  const { user, profile, isAdmin } = useAuth()
  const { bukaLapor } = useLapor()
  const navigate = useNavigate()

  const [klaim, setKlaim] = useState(undefined) // undefined = memuat
  const [lawan, setLawan] = useState(null)
  const [daftar, setDaftar] = useState([])
  const [isi, setIsi] = useState('')
  const [error, setError] = useState('')
  const [belumBaca, setBelumBaca] = useState(0)
  const [kirimSibuk, setKirimSibuk] = useState(false)
  const akhir = useRef(null)

  async function muatPesan() {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('claim_id', id)
      .order('created_at')
    setDaftar(data ?? [])
  }

  async function muatKlaim() {
    const { data } = await supabase
      .from('claims')
      .select('id, status, item_id, items(nama_barang)')
      .eq('id', id)
      .maybeSingle()
    setKlaim(data)
    return data
  }

  async function hitungNotif() {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('dibaca', false)
    setBelumBaca(count ?? 0)
  }

  useEffect(() => {
    if (!user) return

    async function awal() {
      const data = await muatKlaim()
      if (!data) return

      const { data: l } = await supabase.rpc('identitas_lawan', { p_klaim: id })
      setLawan(l?.[0] ?? null)
      await muatPesan()

      await supabase
        .from('notifications')
        .update({ dibaca: true })
        .eq('link', `/pesan/${id}`)
        .eq('dibaca', false)
      hitungNotif()
    }
    awal()

    const kanal = supabase
      .channel('dm-' + id)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `claim_id=eq.${id}` },
        () => muatPesan()
      )
      // Status pengajuan berubah (misalnya "diserahkan"): kunci chat langsung
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'claims', filter: `id=eq.${id}` },
        () => muatKlaim()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(kanal)
    }
  }, [id, user?.id])

  useEffect(() => {
    akhir.current?.scrollIntoView({ behavior: 'smooth' })
  }, [daftar])

  async function kirim(e) {
    e.preventDefault()
    const teks = isi.trim()
    if (!teks || kirimSibuk) return
    setError('')
    setKirimSibuk(true)
    const { error } = await supabase
      .from('messages')
      .insert({ claim_id: id, sender_id: user.id, isi: teks })
    setKirimSibuk(false)
    if (error) {
      setError(
        error.message?.includes('ditutup')
          ? 'Percakapan sudah ditutup.'
          : 'Pesan gagal terkirim.'
      )
      muatKlaim()
    } else {
      setIsi('')
      muatPesan()
    }
  }

  async function keluar() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  const aktif = klaim?.status === 'diterima'
  const bisaDibuka = klaim && ['diterima', 'selesai'].includes(klaim.status)
  const namaLawan = lawan?.nama || 'Pengguna'

  return (
    <div className="dm">
      {/* Sidebar */}
      <aside className="dm-side">
        <Link to="/" className="dm-logo">
          <img src="/logo-uisi.png" alt="UISI" />
          <div>
            <strong>UISI</strong>
            <span>LOST&amp;FOUND</span>
          </div>
        </Link>

        <div className="dm-profil">
          <span className="dm-foto"><User size={30} /></span>
          <div>
            <strong>{profile?.nama || 'Pengguna'}</strong>
            <small>{isAdmin ? 'Admin' : 'Mahasiswa'}</small>
          </div>
        </div>

        <nav className="dm-nav">
          <Link to="/"><Home size={22} /> Dashboard</Link>
          <Link to="/laporan-saya"><FileText size={22} /> Laporan Saya</Link>
          <button type="button" onClick={bukaLapor}><CloudUpload size={22} /> Lapor Barang</button>
          <Link to="/request" className="dm-aktif"><Inbox size={22} /> Permintaan</Link>
          <Link to="/riwayat"><History size={22} /> Riwayat</Link>
          {isAdmin && <Link to="/admin"><ShieldCheck size={22} /> Dashboard Admin</Link>}
        </nav>

        <button type="button" className="dm-keluar" onClick={keluar}>
          <LogOut size={22} /> Keluar
        </button>
      </aside>

      {/* Konten */}
      <div className="dm-konten">
        <div className="dm-topbar">
          <Link to="/" className="dm-lonceng" aria-label="Notifikasi">
            <Bell size={26} />
            {belumBaca > 0 && <em>{belumBaca > 9 ? '9+' : belumBaca}</em>}
          </Link>
        </div>

        <div className="dm-kartu">
          {klaim === undefined && <p className="dm-kosong">Memuat...</p>}

          {klaim === null && (
            <p className="dm-kosong">
              Percakapan tidak ditemukan. <Link to="/request">Kembali</Link>
            </p>
          )}

          {klaim && !bisaDibuka && (
            <p className="dm-kosong">
              Pesan belum aktif. DM terbuka setelah permintaan disetujui.{' '}
              <Link to="/request">Kembali</Link>
            </p>
          )}

          {bisaDibuka && (
            <>
              <div className="dm-head">
                <span className="dm-avatar dm-avatar-besar">
                  {namaLawan.charAt(0).toUpperCase()}
                </span>
                <div className="dm-head-info">
                  <h2>
                    {namaLawan}
                    {lawan?.nim ? ` (${lawan.nim})` : ''}
                  </h2>
                  <p>Barang: {klaim.items?.nama_barang}</p>
                </div>
                <Link to={`/barang/${klaim.item_id}`} className="dm-detail">
                  <Eye size={18} /> Lihat Barang
                </Link>
              </div>

              <div className="dm-list">
                {daftar.length === 0 && (
                  <p className="dm-kosong">
                    Mulai percakapan untuk menentukan waktu dan lokasi penyerahan barang.
                  </p>
                )}

                {daftar.map((m, i) => {
                  const hari = labelHari(m.created_at)
                  const barisBaru = i === 0 || hari !== labelHari(daftar[i - 1].created_at)
                  const saya = m.sender_id === user.id
                  return (
                    <div key={m.id}>
                      {barisBaru && (
                        <div className="dm-hari"><span>{hari}</span></div>
                      )}
                      <div className={`dm-baris ${saya ? 'saya' : 'lawan'}`}>
                        {!saya && (
                          <span className="dm-avatar">{namaLawan.charAt(0).toUpperCase()}</span>
                        )}
                        <div className="dm-isi">
                          <p className="dm-gelembung">{m.isi}</p>
                          <small>{jam(m.created_at)}</small>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={akhir} />
              </div>

              {aktif ? (
                <form className="dm-bar" onSubmit={kirim}>
                  <input
                    value={isi}
                    onChange={(e) => setIsi(e.target.value)}
                    placeholder="Ketik pesan"
                    maxLength={1000}
                  />
                  <button
                    type="submit"
                    className="dm-kirim"
                    aria-label="Kirim"
                    disabled={!isi.trim() || kirimSibuk}
                  >
                    <Send size={22} />
                  </button>
                </form>
              ) : (
                <p className="dm-tutup">
                  Barang sudah diserahkan. Percakapan ditutup dan hanya bisa dibaca.
                </p>
              )}
              {error && <p className="dm-error">{error}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}