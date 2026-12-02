import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Tag, MapPin, CalendarDays, AlignLeft, Package, Pencil,
  CheckCircle2, Trash2, ShieldCheck, Inbox, Flag, ImageOff, Send,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const LABEL_MODERASI = {
  menunggu: 'Menunggu verifikasi admin',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak admin',
}

const LABEL_STATUS = {
  hilang: 'Hilang',
  ditemukan: 'Ditemukan',
  dikembalikan: 'Sudah Diambil',
}

export default function ItemDetail() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [item, setItem] = useState(null)
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [jawaban, setJawaban] = useState('')
  const [infoTambahan, setInfoTambahan] = useState('')
  const [bukti, setBukti] = useState(null)
  const [pesan, setPesan] = useState('')
  const [kirim, setKirim] = useState(false)
  const [terkirim, setTerkirim] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Kembali ke halaman sebelumnya (atau beranda kalau tidak ada riwayat)
  function kembali() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  function kembaliSekarang() {
    clearTimeout(timer.current)
    setTerkirim(false)
    kembali()
  }

  async function muat() {
    const { data } = await supabase
      .from('items')
      .select('*, categories(nama), profiles(nama)')
      .eq('id', id)
      .maybeSingle()
    setItem(data)

    if (data && user) {
      const { data: k } = await supabase
        .from('claims')
        .select('id, user_id, status, alasan_tolak')
        .eq('item_id', id)
        .order('created_at')
      setClaims(k ?? [])
    } else {
      setClaims([])
    }
    setLoading(false)
  }

  useEffect(() => {
    muat()
  }, [id, user?.id])

  async function ubahStatus(status) {
    const { error } = await supabase.from('items').update({ status }).eq('id', id)
    if (!error) muat()
  }

  async function hapusLaporan() {
    if (!window.confirm('Hapus laporan ini?')) return
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (!error) navigate('/')
  }

  async function laporkan() {
    const alasan = window.prompt('Kenapa postingan ini bermasalah? (misalnya: spam, tidak pantas, data palsu)')
    if (!alasan || !alasan.trim()) return
    const { error } = await supabase
      .from('reports')
      .insert({ item_id: id, pelapor_id: user.id, alasan: alasan.trim() })
    if (error) {
      alert(error.code === '23505' ? 'Kamu sudah melaporkan postingan ini.' : 'Gagal mengirim laporan.')
    } else {
      alert('Terima kasih, laporanmu akan ditinjau admin.')
    }
  }

  async function kirimKlaim(e) {
    e.preventDefault()
    setPesan('')

    if (bukti && !['image/jpeg', 'image/png'].includes(bukti.type)) {
      setPesan('Format foto bukti harus JPG atau PNG.')
      return
    }
    if (bukti && bukti.size > 2 * 1024 * 1024) {
      setPesan('Ukuran foto bukti maksimal 2 MB.')
      return
    }

    setKirim(true)
    let buktiUrl = null

    if (bukti) {
      const ext = bukti.type === 'image/png' ? 'png' : 'jpg'
      const path = `${user.id}/bukti-${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('item-photos')
        .upload(path, bukti, { contentType: bukti.type })
      if (uploadError) {
        setPesan('Gagal mengunggah foto bukti.')
        setKirim(false)
        return
      }
      buktiUrl = supabase.storage.from('item-photos').getPublicUrl(path).data.publicUrl
    }

    const { error } = await supabase.from('claims').insert({
      item_id: id,
      user_id: user.id,
      jawaban,
      info_tambahan: infoTambahan || null,
      bukti_url: buktiUrl,
    })
    setKirim(false)

    if (error) {
      if (error.code === '23505') {
        setPesan('Kamu sudah pernah mengajukan pengambilan untuk barang ini.')
      } else if (error.message?.includes('ditutup')) {
        setPesan('Pengajuan untuk barang ini sudah ditutup.')
        muat()
      } else {
        setPesan('Gagal mengirim pengajuan.')
      }
    } else {
      setJawaban('')
      setInfoTambahan('')
      setBukti(null)
      muat()
      setTerkirim(true)
      timer.current = setTimeout(() => {
        setTerkirim(false)
        kembali()
      }, 2500)
    }
  }

  if (loading) return <p>Memuat...</p>
  if (!item) return <p>Barang tidak ditemukan. <Link to="/">Kembali</Link></p>

  const pemilik = user && user.id === item.user_id
  const bolehKelola = pemilik || isAdmin
  const klaimSaya = claims.find((c) => c.user_id === user?.id)
  const menunggu = claims.filter((c) => c.status === 'menunggu').length

  // Barang temuan: identitas penemu dirahasiakan dari mahasiswa lain
  const barangTemuan = item.status === 'ditemukan' || !!item.pertanyaan_verifikasi
  const tampilNama = !barangTemuan || bolehKelola

  const ditutup = !!item.pengajuan_ditutup
  const bolehKlaim =
    user && !pemilik && item.status === 'ditemukan' && item.moderasi === 'disetujui'

  return (
    <div className="dt">
      <div className="dt-latar" />

      <div className="dt-kartu">
        {/* Baris atas */}
        <div className="dt-atas">
          <button type="button" className="dt-kembali" onClick={kembali}>
            <ArrowLeft size={20} /> Kembali
          </button>
          <span className={`dt-badge dt-${item.status}`}>
            {LABEL_STATUS[item.status] || item.status}
          </span>
        </div>

        {item.moderasi !== 'disetujui' && bolehKelola && (
          <div className="dt-notis">
            <strong>{LABEL_MODERASI[item.moderasi]}.</strong>
            {item.moderasi === 'menunggu' && ' Laporan ini belum tampil di beranda.'}
            {item.moderasi === 'ditolak' && item.catatan_admin && ` Alasan: ${item.catatan_admin}`}
          </div>
        )}

        {item.status === 'dikembalikan' && (
          <div className="dt-notis">
            Barang ini sudah diambil pemiliknya. Postingan ditutup dan tidak menerima pengajuan baru.
          </div>
        )}

        {/* Isi */}
        <div className="dt-isi">
          <div className="dt-foto">
            {item.foto_url ? (
              <img src={item.foto_url} alt={item.nama_barang} />
            ) : (
              <div className="dt-tanpa-foto"><ImageOff size={36} /><span>Tanpa foto</span></div>
            )}
          </div>

          <div className="dt-info">
            <h1>{item.nama_barang}</h1>

            <ul className="dt-daftar">
              <li><Tag size={20} /><span><b>Kategori</b> : {item.categories?.nama ?? '-'}</span></li>
              <li><MapPin size={20} /><span><b>Lokasi</b> : {item.lokasi || '-'}</span></li>
              <li><CalendarDays size={20} /><span><b>Tanggal</b> : {item.tanggal}</span></li>
              <li><AlignLeft size={20} /><span><b>Deskripsi</b> : {item.deskripsi || '-'}</span></li>
              <li>
                <Package size={20} />
                <span>
                  <b>Dilaporkan oleh</b> : {tampilNama ? (item.profiles?.nama || '-') : 'Dirahasiakan'}
                </span>
              </li>
            </ul>

            {!user && (
              <p className="dt-kunci">
                <Link to="/login" state={{ dari: `/barang/${id}` }}>Masuk</Link> untuk
                melihat detail atau mengajukan pengambilan.
              </p>
            )}
            {user && !bolehKelola && item.status === 'ditemukan' && (
              <p className="dt-kunci">Identitas penemu terbuka setelah pengajuanmu disetujui.</p>
            )}

            {bolehKelola && (
              <div className="dt-aksi">
                <Link to={`/barang/${id}/edit`} className="dt-btn dt-btn-garis">
                  <Pencil size={17} /> Edit
                </Link>
                {item.status !== 'dikembalikan' && (
                  <button type="button" className="dt-btn dt-btn-biru" onClick={() => ubahStatus('dikembalikan')}>
                    <CheckCircle2 size={17} /> Tandai sudah diambil
                  </button>
                )}
                <button type="button" className="dt-btn dt-btn-merah" onClick={hapusLaporan}>
                  <Trash2 size={17} /> Hapus laporan
                </button>
              </div>
            )}

            {user && !pemilik && (
              <button type="button" className="dt-lapor" onClick={laporkan}>
                <Flag size={15} /> Laporkan postingan ini
              </button>
            )}
          </div>
        </div>

        {/* Pengajuan oleh calon pemilik */}
        {bolehKlaim && (
          <div className="dt-blok">
            <h2>Ajukan Pengambilan</h2>
            {klaimSaya ? (
              <div>
                <p>
                  Statusmu:{' '}
                  <span className={`badge badge-${klaimSaya.status}`}>{klaimSaya.status}</span>
                </p>
                {klaimSaya.status === 'menunggu' && <p>Tunggu keputusan penemu. Kamu akan diberi notifikasi.</p>}
                {klaimSaya.status === 'ditolak' && (
                  <p className="error">Ditolak. Alasan: {klaimSaya.alasan_tolak || '-'}</p>
                )}
                {(klaimSaya.status === 'diterima' || klaimSaya.status === 'selesai') && (
                  <p>
                    <Link to={`/pesan/${klaimSaya.id}`}>Buka pesan dengan penemu</Link>
                    {' | '}
                    <Link to="/request?tab=saya">Lihat pengajuanku</Link>
                  </p>
                )}
              </div>
            ) : ditutup ? (
              <p className="dt-kunci">
                Pengajuan untuk barang ini sudah ditutup karena penemu sudah menyetujui pengaju lain.
              </p>
            ) : (
              <form onSubmit={kirimKlaim} className="dt-form">
                {item.pertanyaan_verifikasi && (
                  <p><strong>Pertanyaan dari penemu:</strong> {item.pertanyaan_verifikasi}</p>
                )}
                <label>Ciri-ciri khusus barang</label>
                <textarea
                  value={jawaban}
                  onChange={(e) => setJawaban(e.target.value)}
                  placeholder="Jawab pertanyaan penemu dan sebutkan ciri yang hanya diketahui pemilik asli"
                  rows={3}
                  required
                />

                <label>Informasi tambahan (opsional)</label>
                <textarea
                  value={infoTambahan}
                  onChange={(e) => setInfoTambahan(e.target.value)}
                  placeholder="Contoh: kapan dan di mana terakhir kali barang terlihat"
                  rows={2}
                />

                <label>Foto bukti pendukung (opsional, JPG/PNG maks. 2 MB)</label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => setBukti(e.target.files[0] ?? null)}
                />

                {pesan && <p className="error">{pesan}</p>}
                <button className="dt-btn dt-btn-biru dt-kirim" disabled={kirim}>
                  {kirim ? 'Mengirim...' : 'Ajukan Pengambilan'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Ringkasan untuk penemu */}
        {pemilik && item.status !== 'hilang' && (
          <div className="dt-permintaan">
            <span className="dt-perisai"><ShieldCheck size={30} /></span>
            <div>
              <h2>Permintaan masuk ({claims.length})</h2>
              <p>
                {ditutup
                  ? 'Pengajuan sudah ditutup karena kamu sudah menyetujui satu pengaju.'
                  : menunggu > 0
                  ? `${menunggu} permintaan menunggu keputusanmu.`
                  : 'Tidak ada permintaan yang menunggu.'}
              </p>
              <Link to="/request" className="dt-btn dt-btn-garis">
                <Inbox size={17} /> Buka Permintaan Masuk
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Popup pengajuan terkirim */}
      {terkirim && (
        <div className="dt-popup-latar" role="dialog" aria-modal="true">
          <div className="dt-popup">
            <span className="dt-popup-ikon"><Send size={34} /></span>
            <h3>Pengajuan terkirim</h3>
            <p>Silakan tunggu keputusan penemu. Kamu akan diberi notifikasi.</p>
            <button type="button" className="dt-btn dt-btn-biru" onClick={kembaliSekarang}>
              Kembali
            </button>
          </div>
        </div>
      )}
    </div>
  )
}