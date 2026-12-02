import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Package, ClipboardList, CheckCheck, Clock, CheckCircle2, XCircle,
  User, Info, CalendarDays, MessageSquare, ImageOff, HelpCircle, Check, X,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const STATUS = {
  menunggu: { label: 'Menunggu Persetujuan', kelas: 'menunggu', ikon: Clock },
  diterima: { label: 'Disetujui', kelas: 'diterima', ikon: CheckCircle2 },
  selesai: { label: 'Selesai', kelas: 'selesai', ikon: CheckCheck },
  ditolak: { label: 'Ditolak', kelas: 'ditolak', ikon: XCircle },
}

function waktuTampil(s) {
  const d = new Date(s)
  const tgl = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  const jam = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
  return `${tgl} (${jam})`
}

export default function Request() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'saya' ? 'saya' : 'masuk'

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [pesan, setPesan] = useState('')
  const [tolakId, setTolakId] = useState(null)
  const [alasan, setAlasan] = useState('')
  const [sibuk, setSibuk] = useState(false)

  async function muat() {
    const { data, error } = await supabase
      .from('claims')
      .select(
        'id, item_id, user_id, jawaban, info_tambahan, bukti_url, status, alasan_tolak, created_at, ' +
        'items(id, nama_barang, foto_url, user_id, pertanyaan_verifikasi), ' +
        'pemohon:profiles!user_id(nama, nim)'
      )
      .order('created_at', { ascending: false })
    if (error) setPesan('Gagal memuat permintaan: ' + error.message)
    setRows(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (user) muat()
  }, [user?.id])

  const masuk = rows.filter((r) => r.items?.user_id === user?.id)
  const saya = rows.filter((r) => r.user_id === user?.id)
  const tampil = tab === 'masuk' ? masuk : saya
  const jmlMenunggu = masuk.filter((r) => r.status === 'menunggu').length

  function ganti(t) {
    setParams(t === 'saya' ? { tab: 'saya' } : {}, { replace: true })
    setTolakId(null)
  }

  async function terima(r) {
    setSibuk(true)
    setPesan('')
    const { error } = await supabase.from('claims').update({ status: 'diterima' }).eq('id', r.id)
    setSibuk(false)
    if (error) setPesan('Gagal menyetujui permintaan.')
    else muat()
  }

  async function tolak(r) {
    setSibuk(true)
    setPesan('')
    const { error } = await supabase
      .from('claims')
      .update({ status: 'ditolak', alasan_tolak: alasan.trim() || null })
      .eq('id', r.id)
    setSibuk(false)
    if (error) {
      setPesan('Gagal menolak permintaan.')
    } else {
      setTolakId(null)
      setAlasan('')
      muat()
    }
  }

  async function selesaikan(r) {
    if (!window.confirm('Tandai barang sudah diserahkan kepada pemohon?')) return
    setSibuk(true)
    setPesan('')
    const { error } = await supabase.from('claims').update({ status: 'selesai' }).eq('id', r.id)
    if (error) {
      setSibuk(false)
      return setPesan('Gagal menyelesaikan permintaan.')
    }
    await supabase.from('items').update({ status: 'dikembalikan' }).eq('id', r.item_id)
    setSibuk(false)
    muat()
  }

  return (
    <div className="rq">
      <div className="rq-isi">
        <button type="button" className="rq-kembali" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} /> Kembali
        </button>

        <div className="rq-judul">
          <Package size={46} strokeWidth={1.6} />
          <div>
            <h1>Permintaan Pengambilan</h1>
            <p>Pengajuan pengambilan barang temuan harus disetujui oleh penemunya.</p>
          </div>
        </div>

        <div className="rq-tab">
          <button type="button" className={tab === 'masuk' ? 'aktif' : ''} onClick={() => ganti('masuk')}>
            <ClipboardList size={20} /> Permintaan Masuk ({jmlMenunggu})
          </button>
          <button type="button" className={tab === 'saya' ? 'aktif' : ''} onClick={() => ganti('saya')}>
            <Check size={20} /> Pengajuan Saya
          </button>
        </div>

        {pesan && <p className="rq-error">{pesan}</p>}
        {loading && <p className="rq-info-teks">Memuat...</p>}

        {!loading && tampil.length === 0 && (
          <div className="rq-kosong">
            <Package size={44} strokeWidth={1.4} />
            <h3>{tab === 'masuk' ? 'Belum ada permintaan masuk' : 'Belum ada pengajuan'}</h3>
            <p>
              {tab === 'masuk'
                ? 'Permintaan dari mahasiswa lain untuk barang temuanmu akan muncul di sini.'
                : 'Ajukan pengambilan dari halaman detail barang temuan.'}
            </p>
          </div>
        )}

        {tampil.map((r) => {
          const st = STATUS[r.status] || STATUS.menunggu
          const StIkon = st.ikon
          const bisaPesan = r.status === 'diterima' || r.status === 'selesai'

          return (
            <article className="rq-kartu" key={r.id}>
              <Link to={`/barang/${r.item_id}`} className="rq-foto">
                {r.items?.foto_url ? (
                  <img src={r.items.foto_url} alt={r.items.nama_barang} />
                ) : (
                  <span><ImageOff size={34} /></span>
                )}
              </Link>

              <div className="rq-badan">
                <div className="rq-atas">
                  <span className={`rq-badge rq-${st.kelas}`}>
                    <StIkon size={17} /> {st.label}
                  </span>

                  {bisaPesan && (
                    <Link to={`/pesan/${r.id}`} className="rq-btn rq-btn-garis">
                      <MessageSquare size={18} /> Pesan
                    </Link>
                  )}
                </div>

                <h3>{r.items?.nama_barang || 'Barang'}</h3>

                <ul className="rq-daftar">
                  {tab === 'masuk' && (
                    <li>
                      <User size={21} />
                      <span>
                        <b>Diajukan oleh:</b> {r.pemohon?.nama || '-'}
                        {r.pemohon?.nim ? ` (${r.pemohon.nim})` : ''}
                      </span>
                    </li>
                  )}
                  {r.items?.pertanyaan_verifikasi && (
                    <li>
                      <HelpCircle size={21} />
                      <span><b>Pertanyaan:</b> {r.items.pertanyaan_verifikasi}</span>
                    </li>
                  )}
                  <li>
                    <Info size={21} />
                    <span><b>{tab === 'masuk' ? 'Jawaban' : 'Jawabanmu'}:</b> {r.jawaban || '-'}</span>
                  </li>
                  {r.info_tambahan && (
                    <li>
                      <Info size={21} />
                      <span><b>Informasi tambahan:</b> {r.info_tambahan}</span>
                    </li>
                  )}
                  <li>
                    <CalendarDays size={21} />
                    <span><b>Pemohon:</b> {waktuTampil(r.created_at)}</span>
                  </li>
                </ul>

                {r.bukti_url && (
                  <a href={r.bukti_url} target="_blank" rel="noreferrer" className="rq-bukti">
                    <img src={r.bukti_url} alt="Foto bukti" />
                    <span>Lihat foto bukti</span>
                  </a>
                )}

                {r.status === 'ditolak' && (
                  <div className="rq-notis rq-notis-merah">
                    <XCircle size={20} />
                    Ditolak. Alasan: {r.alasan_tolak || '-'}
                  </div>
                )}

                {/* Penemu: keputusan */}
                {tab === 'masuk' && r.status === 'menunggu' && (
                  <>
                    {tolakId === r.id ? (
                      <div className="rq-tolak">
                        <input
                          value={alasan}
                          onChange={(e) => setAlasan(e.target.value)}
                          placeholder="Alasan penolakan (opsional)"
                          maxLength={200}
                        />
                        <button type="button" className="rq-btn rq-btn-merah" disabled={sibuk} onClick={() => tolak(r)}>
                          Kirim penolakan
                        </button>
                        <button type="button" className="rq-btn rq-btn-garis" onClick={() => setTolakId(null)}>
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="rq-aksi">
                        <button type="button" className="rq-btn rq-btn-hijau" disabled={sibuk} onClick={() => terima(r)}>
                          <Check size={18} /> Setujui
                        </button>
                        <button
                          type="button"
                          className="rq-btn rq-btn-merah"
                          onClick={() => { setTolakId(r.id); setAlasan('') }}
                        >
                          <X size={18} /> Tolak
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Penemu: konfirmasi penyerahan */}
                {tab === 'masuk' && r.status === 'diterima' && (
                  <div className="rq-aksi">
                    <button type="button" className="rq-btn rq-btn-biru" disabled={sibuk} onClick={() => selesaikan(r)}>
                      <CheckCheck size={18} /> Barang sudah diserahkan
                    </button>
                  </div>
                )}

                {/* Keterangan status */}
                {tab === 'saya' && r.status === 'menunggu' && (
                  <div className="rq-notis">
                    <Info size={20} /> Tunggu konfirmasi dari penemu untuk menyetujui permintaan ini.
                  </div>
                )}
                {tab === 'saya' && r.status === 'diterima' && (
                  <div className="rq-notis">
                    <Info size={20} /> Disetujui. Buka Pesan untuk menentukan waktu dan lokasi penyerahan.
                  </div>
                )}
                {tab === 'masuk' && r.status === 'selesai' && (
                  <div className="rq-notis">
                    <Info size={20} /> Barang sudah diserahkan dan masuk ke Riwayat.
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}