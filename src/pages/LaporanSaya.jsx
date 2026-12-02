import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, FileText, CalendarDays, MapPin, Eye, Pencil, Trash2,
  CheckCircle2, Clock, XCircle, Package, Search, Archive, ArrowLeft,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const LABEL_STATUS = {
  hilang: 'Hilang',
  ditemukan: 'Ditemukan',
  dikembalikan: 'Sudah Diambil',
}

const MODERASI = {
  menunggu: { label: 'Menunggu verifikasi', kelas: 'menunggu', ikon: Clock },
  disetujui: { label: 'Terverifikasi', kelas: 'disetujui', ikon: CheckCircle2 },
  ditolak: { label: 'Ditolak', kelas: 'ditolak', ikon: XCircle },
}

function waktuTampil(s) {
  return new Date(s).toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function LaporanSaya() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase
      .from('items')
      .select('*, claims(id, status)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (error) setPesan('Gagal memuat laporan: ' + error.message)
    setItems(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (user) muat()
  }, [user])

  async function tandaiDikembalikan(id) {
    setPesan('')
    const { error } = await supabase
      .from('items')
      .update({ status: 'dikembalikan' })
      .eq('id', id)
    if (error) setPesan('Gagal memperbarui status.')
    else muat()
  }

  async function hapus(item) {
    if (!window.confirm(`Hapus laporan "${item.nama_barang}"?`)) return
    setPesan('')
    const { error } = await supabase.from('items').delete().eq('id', item.id)
    if (error) setPesan('Gagal menghapus laporan.')
    else muat()
  }

  return (
    <div className="lap">
      {/* Banner */}
      <section className="lap-banner">
        <div className="lap-banner-isi">
          <span className="lap-garis" />
          <h1>Laporan Saya</h1>
          <p>Pantau status laporan barang yang pernah Anda buat di sini.</p>
        </div>
      </section>

      {/* Isi */}
      <section className="lap-isi">
        <div className="lap-atas">
          <Link to="/" className="lap-btn-kembali">
            <ArrowLeft size={18} /> Kembali ke Dashboard
          </Link>
          <Link to="/lapor" className="lap-btn-baru">
            <Plus size={18} /> Laporan Barang
          </Link>
        </div>

        {pesan && <p className="error">{pesan}</p>}
        {loading && <p className="lap-info">Memuat...</p>}

        {!loading && items.length === 0 && (
          <div className="lap-kosong">
            <Package size={44} strokeWidth={1.4} />
            <h3>Belum ada laporan</h3>
            <p>Klik “Laporan Barang” untuk membuat laporan pertamamu.</p>
          </div>
        )}

        {items.map((item) => {
          const menunggu = (item.claims || []).filter((c) => c.status === 'menunggu').length
          const mod = MODERASI[item.moderasi] || MODERASI.menunggu
          const ModIkon = mod.ikon
          const StatusIkon = item.status === 'dikembalikan' ? Archive : item.status === 'hilang' ? Search : Package

          return (
            <div className="lap-kartu" key={item.id}>
              <div className="lap-ikon">
                    {item.foto_url ? (
                      <img src={item.foto_url} alt={item.nama_barang} />
                    ) : (
                      <FileText size={32} />
                    )}
                  </div>

              <div className="lap-info">
                <h3><Link to={`/barang/${item.id}`}>{item.nama_barang}</Link></h3>

                <div className="lap-meta">
                  <span><CalendarDays size={15} /> {waktuTampil(item.created_at)}</span>
                  {item.lokasi && <span><MapPin size={15} /> {item.lokasi}</span>}
                </div>

                <div className="lap-badge-baris">
                  <span className={`lap-badge status-${item.status}`}>
                    <StatusIkon size={14} /> {LABEL_STATUS[item.status] || item.status}
                  </span>
                  <span className={`lap-badge mod-${mod.kelas}`}>
                    <ModIkon size={14} /> {mod.label}
                  </span>
                </div>

                {item.moderasi === 'ditolak' && item.catatan_admin && (
                  <p className="lap-tolak">Alasan penolakan: {item.catatan_admin}</p>
                )}
                {menunggu > 0 && (
                  <p className="lap-permintaan">
                    {menunggu} permintaan menunggu keputusanmu.{' '}
                    <Link to="/request">Buka Permintaan</Link>
                  </p>
                )}
              </div>

              <div className="lap-aksi">
                <Link to={`/barang/${item.id}`} className="lap-btn lap-btn-putih">
                  <Eye size={16} /> Lihat
                </Link>
                <Link to={`/barang/${item.id}/edit`} className="lap-btn lap-btn-putih">
                  <Pencil size={16} /> Edit
                </Link>
                {item.status !== 'dikembalikan' && (
                  <button
                    type="button"
                    className="lap-btn lap-btn-putih"
                    onClick={() => tandaiDikembalikan(item.id)}
                  >
                    <CheckCircle2 size={16} /> Sudah diambil
                  </button>
                )}
                <button
                  type="button"
                  className="lap-btn lap-btn-merah"
                  onClick={() => hapus(item)}
                >
                  <Trash2 size={16} /> Hapus
                </button>
              </div>
            </div>
          )
        })}
      </section>
    </div>
  )
}