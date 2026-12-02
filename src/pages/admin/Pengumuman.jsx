import { useEffect, useRef, useState } from 'react'
import {
  Megaphone, Trash2, CheckCircle2, RotateCcw, CloudUpload, BellRing, X, ImageOff,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'

const MAKS_ISI = 1000

function waktuTampil(s) {
  return new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function Pengumuman() {
  const { user } = useAuth()
  const inputFoto = useRef(null)

  const [daftar, setDaftar] = useState([])
  const [judul, setJudul] = useState('')
  const [isi, setIsi] = useState('')
  const [foto, setFoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [seret, setSeret] = useState(false)
  const [loading, setLoading] = useState(true)
  const [kirim, setKirim] = useState(false)
  const [pesan, setPesan] = useState('')
  const [sukses, setSukses] = useState('')

  async function muat() {
    const { data, error } = await supabase
      .from('pengumuman')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setPesan('Gagal memuat pengumuman: ' + error.message)
    setDaftar(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    muat()
  }, [])

  // Pratinjau foto, dibersihkan saat diganti
  useEffect(() => {
    if (!foto) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(foto)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

  function pilihFoto(file) {
    setPesan('')
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPesan('Format foto harus JPG atau PNG.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPesan('Ukuran foto maksimal 2 MB.')
      return
    }
    setFoto(file)
  }

  function hapusFoto() {
    setFoto(null)
    if (inputFoto.current) inputFoto.current.value = ''
  }

  async function simpan(e) {
    e.preventDefault()
    setPesan('')
    setSukses('')
    setKirim(true)

    let fotoUrl = null
    if (foto) {
      const ext = foto.type === 'image/png' ? 'png' : 'jpg'
      const path = `${user.id}/pengumuman-${Date.now()}.${ext}`
      const { error: up } = await supabase.storage
        .from('item-photos')
        .upload(path, foto, { contentType: foto.type })
      if (up) {
        setPesan('Gagal mengunggah foto.')
        setKirim(false)
        return
      }
      fotoUrl = supabase.storage.from('item-photos').getPublicUrl(path).data.publicUrl
    }

    const { error } = await supabase.from('pengumuman').insert({
      judul: judul.trim(),
      isi: isi.trim(),
      foto_url: fotoUrl,
      dibuat_oleh: user.id,
    })
    setKirim(false)

    if (error) {
      setPesan('Gagal menyimpan: ' + error.message)
    } else {
      setJudul('')
      setIsi('')
      hapusFoto()
      setSukses('Pengumuman diterbitkan dan dikirim ke notifikasi semua pengguna.')
      muat()
    }
  }

  async function ubahAktif(p, aktif) {
    setPesan('')
    setSukses('')
    const { error } = await supabase.from('pengumuman').update({ aktif }).eq('id', p.id)
    if (error) setPesan('Gagal mengubah status.')
    else muat()
  }

  async function hapus(p) {
    if (!window.confirm(`Hapus pengumuman "${p.judul}"?`)) return
    setPesan('')
    setSukses('')
    const { error } = await supabase.from('pengumuman').delete().eq('id', p.id)
    if (error) setPesan('Gagal menghapus.')
    else muat()
  }

  return (
    <div className="pg">
      <div className="pg-kepala">
        <span className="pg-kepala-ikon"><Megaphone size={26} /></span>
        <div>
          <h2>Pengumuman</h2>
          <p>Tulis informasi dan unggah foto bukti. Pengumuman tayang 1 hari di beranda.</p>
        </div>
      </div>

      {/* Form */}
      <form className="pg-kartu" onSubmit={simpan}>
        <h3>Buat pengumuman baru</h3>

        <div className="pg-field">
          <label htmlFor="pg-judul">Judul <b>*</b></label>
          <input
            id="pg-judul"
            className="pg-input"
            value={judul}
            maxLength={120}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Contoh: Dompet hitam ditemukan petugas keamanan"
            required
          />
        </div>

        <div className="pg-field">
          <label htmlFor="pg-isi">Isi pengumuman <b>*</b></label>
          <textarea
            id="pg-isi"
            className="pg-input"
            rows={6}
            maxLength={MAKS_ISI}
            value={isi}
            onChange={(e) => setIsi(e.target.value)}
            placeholder="Tulis informasi lengkap, misalnya lokasi, cara mengambil, dan syaratnya."
            required
          />
          <small className="pg-hitung">{isi.length}/{MAKS_ISI}</small>
        </div>

        <div className="pg-field">
          <label>Foto / bukti (opsional)</label>

          {!foto ? (
            <div
              className={`pg-drop ${seret ? 'seret' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => inputFoto.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && inputFoto.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setSeret(true) }}
              onDragLeave={() => setSeret(false)}
              onDrop={(e) => {
                e.preventDefault()
                setSeret(false)
                pilihFoto(e.dataTransfer.files?.[0])
              }}
            >
              <CloudUpload size={30} />
              <strong>Klik untuk mengunggah foto</strong>
              <span>atau drag &amp; drop</span>
              <small>JPG, PNG (maks. 2 MB)</small>
            </div>
          ) : (
            <div className="pg-preview">
              <img src={preview} alt="Pratinjau foto" />
              <div>
                <strong>{foto.name}</strong>
                <small>{(foto.size / 1024).toFixed(0)} KB</small>
              </div>
              <button type="button" onClick={hapusFoto} aria-label="Hapus foto">
                <X size={18} />
              </button>
            </div>
          )}

          <input
            ref={inputFoto}
            type="file"
            hidden
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={(e) => {
              pilihFoto(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        {pesan && <p className="pg-error">{pesan}</p>}
        {sukses && <p className="pg-sukses">{sukses}</p>}

        <div className="pg-bawah">
          <p className="pg-catatan">
            <BellRing size={16} /> Tayang 1 hari dan masuk ke notifikasi semua pengguna.
          </p>
          <button className="pg-kirim" disabled={kirim}>
            {kirim ? 'Menyimpan...' : 'Terbitkan pengumuman'}
          </button>
        </div>
      </form>

      {/* Daftar */}
      <h3 className="pg-daftar-judul">Daftar pengumuman ({daftar.length})</h3>
      {loading && <p className="pg-info">Memuat...</p>}
      {!loading && daftar.length === 0 && <p className="pg-info">Belum ada pengumuman.</p>}

      {daftar.map((p) => {
        const kedaluwarsa = p.berlaku_sampai ? new Date(p.berlaku_sampai) < new Date() : false
        const tayang = p.aktif && !kedaluwarsa

        let label = 'Tayang'
        if (!p.aktif) label = 'Ditutup'
        else if (kedaluwarsa) label = 'Berakhir (lewat 1 hari)'
        else if (p.berlaku_sampai) label = 'Tayang sampai ' + waktuTampil(p.berlaku_sampai)

        return (
          <article className={`pg-item ${tayang ? '' : 'tutup'}`} key={p.id}>
            <div className="pg-thumb">
              {p.foto_url ? <img src={p.foto_url} alt="" /> : <ImageOff size={24} />}
            </div>
            <div className="pg-item-isi">
              <strong>{p.judul}</strong>
              <p>{p.isi}</p>
              <span className={`pg-tag ${tayang ? 'aktif' : ''}`}>{label}</span>
            </div>
            <div className="pg-item-aksi">
              {p.aktif ? (
                <button type="button" className="pg-btn pg-btn-biru" onClick={() => ubahAktif(p, false)}>
                  <CheckCircle2 size={16} /> Tutup
                </button>
              ) : (
                <button type="button" className="pg-btn pg-btn-biru" onClick={() => ubahAktif(p, true)}>
                  <RotateCcw size={16} /> Tayangkan lagi
                </button>
              )}
              <button type="button" className="pg-btn pg-btn-merah" onClick={() => hapus(p)}>
                <Trash2 size={16} /> Hapus
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}