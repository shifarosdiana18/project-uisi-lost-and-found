import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Megaphone, Search, Gift, Tag, MapPin, CloudUpload, Send,
  CheckCircle2, Info, X,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const MAKS_BYTE = 2 * 1024 * 1024
const TIPE_BOLEH = ['image/jpeg', 'image/png']

// Tanggal lokal (bukan UTC) supaya tidak meleset sehari di WIB
function hariIni() {
  const d = new Date()
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}

export default function LaporBarang({ onTutup }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const inputFoto = useRef(null)

  const [categories, setCategories] = useState([])
  const [daftarLokasi, setDaftarLokasi] = useState([])

  const [status, setStatus] = useState('hilang')
  const [namaBarang, setNamaBarang] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [kampus, setKampus] = useState('')
  const [lokasiId, setLokasiId] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [tanggal, setTanggal] = useState(hariIni())
  const [pertanyaan, setPertanyaan] = useState('')
  const [foto, setFoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [seret, setSeret] = useState(false)
  const [error, setError] = useState('')
  const [errorFoto, setErrorFoto] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.from('categories').select('*').order('nama')
      .then(({ data }) => setCategories(data ?? []))
    supabase.from('lokasi').select('*').order('nama')
      .then(({ data }) => setDaftarLokasi(data ?? []))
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
    setErrorFoto('')
    if (!file) return
    if (!TIPE_BOLEH.includes(file.type)) {
      setErrorFoto('Format foto harus JPG atau PNG.')
      return
    }
    if (file.size > MAKS_BYTE) {
      setErrorFoto('Ukuran foto maksimal 2 MB.')
      return
    }
    setFoto(file)
  }

  function hapusFoto() {
    setFoto(null)
    setErrorFoto('')
    if (inputFoto.current) inputFoto.current.value = ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!categoryId) return setError('Pilih kategori barang.')
    if (!lokasiId) return setError('Pilih kampus dan lokasi.')
    if (!deskripsi.trim()) return setError('Deskripsi wajib diisi.')

    setLoading(true)
    let fotoUrl = null

    if (foto) {
      const ext = foto.type === 'image/png' ? 'png' : 'jpg'
      const path = `${user.id}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('item-photos')
        .upload(path, foto, { contentType: foto.type })
      if (uploadError) {
        setError('Gagal mengunggah foto.')
        setLoading(false)
        return
      }
      fotoUrl = supabase.storage.from('item-photos').getPublicUrl(path).data.publicUrl
    }

    const lok = daftarLokasi.find((l) => String(l.id) === String(lokasiId))
    const { error: insertError } = await supabase.from('items').insert({
      user_id: user.id,
      nama_barang: namaBarang.trim(),
      category_id: categoryId || null,
      deskripsi: deskripsi.trim(),
      lokasi: lok?.nama || '',
      lokasi_id: lokasiId,
      kampus,
      tanggal,
      status,
      foto_url: fotoUrl,
      pertanyaan_verifikasi: status === 'ditemukan' ? pertanyaan : null,
    })

    setLoading(false)
    if (insertError) {
      setError('Gagal menyimpan laporan: ' + insertError.message)
    } else {
      onTutup?.()
      alert('Laporan berhasil dipublikasikan.')
      navigate('/laporan-saya')
    }
  }

  const lokasiKampus = daftarLokasi.filter((l) => l.kampus === kampus)

  return (
    <div className="lb-pop" role="dialog" aria-modal="true" aria-label="Lapor Barang">
      <button type="button" className="lb-pop-tutup" onClick={onTutup} aria-label="Tutup">
        <X size={22} />
      </button>

      <div className="lb-kartu">
        {/* Form */}
        <form className="lb-form" onSubmit={handleSubmit}>
          <div className="lb-kepala">
            <span className="lb-kepala-ikon"><Megaphone size={26} /></span>
            <div>
              <h2>Lapor Barang</h2>
              <p>Isi detail barang dengan lengkap dan jelas.</p>
            </div>
          </div>

          <div className="lb-grid">
            {/* Jenis laporan */}
            <div className="lb-field">
              <label>Jenis Laporan <b>*</b></label>
              <div className="lb-jenis">
                <button
                  type="button"
                  className={status === 'hilang' ? 'aktif' : ''}
                  onClick={() => setStatus('hilang')}
                >
                  <Search size={17} /> Barang Hilang
                </button>
                <button
                  type="button"
                  className={status === 'ditemukan' ? 'aktif' : ''}
                  onClick={() => setStatus('ditemukan')}
                >
                  <Gift size={17} /> Barang Ditemukan
                </button>
              </div>
            </div>

            {/* Nama barang */}
            <div className="lb-field">
              <label>Nama Barang <b>*</b></label>
              <input
                className="lb-input"
                value={namaBarang}
                onChange={(e) => setNamaBarang(e.target.value)}
                placeholder="Contoh: Dompet hitam"
                required
              />
            </div>

            {/* Kategori */}
            <div className="lb-field">
              <label>Kategori <b>*</b></label>
              <div className="lb-ikon-wrap">
                <Tag size={18} />
                <select
                  className="lb-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nama}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Kampus + lokasi */}
            <div className="lb-field">
              <label>Lokasi <b>*</b></label>
              <div className="lb-dua">
                <div className="lb-ikon-wrap">
                  <MapPin size={18} />
                  <select
                    className="lb-input"
                    value={kampus}
                    onChange={(e) => { setKampus(e.target.value); setLokasiId('') }}
                    required
                  >
                    <option value="">Pilih kampus</option>
                    <option value="A">Kampus A</option>
                    <option value="B">Kampus B</option>
                  </select>
                </div>
                <div className="lb-ikon-wrap">
                  <select
                    className="lb-input lb-tanpa-ikon"
                    value={lokasiId}
                    onChange={(e) => setLokasiId(e.target.value)}
                    disabled={!kampus}
                    required
                  >
                    <option value="">{kampus ? 'Pilih lokasi' : 'Pilih kampus dulu'}</option>
                    {lokasiKampus.map((l) => (
                      <option key={l.id} value={l.id}>{l.nama}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Deskripsi */}
            <div className="lb-field lb-penuh">
              <label>Deskripsi <b>*</b></label>
              <div className="lb-area-wrap">
                <textarea
                  className="lb-input"
                  rows={4}
                  maxLength={500}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Ceritakan detail barang (warna, merek, isi, dll) ..."
                  required
                />
                <small>{deskripsi.length}/500</small>
              </div>
            </div>

            {/* Pertanyaan verifikasi (barang temuan) */}
            {status === 'ditemukan' && (
              <div className="lb-field lb-penuh">
                <label>Pertanyaan verifikasi untuk calon pemilik <b>*</b></label>
                <input
                  className="lb-input"
                  value={pertanyaan}
                  onChange={(e) => setPertanyaan(e.target.value)}
                  placeholder="Contoh: Apa warna casing HP-nya?"
                  required
                />
                <small className="lb-bantu">
                  Tulis ciri yang hanya diketahui pemilik asli. Jangan cantumkan jawabannya di deskripsi.
                </small>
              </div>
            )}

            {/* Tanggal */}
            <div className="lb-field">
              <label>Tanggal {status === 'hilang' ? 'Kehilangan' : 'Ditemukan'} <b>*</b></label>
              <input
                className="lb-input"
                type="date"
                value={tanggal}
                max={hariIni()}
                onChange={(e) => setTanggal(e.target.value)}
                required
              />
            </div>

            {/* Foto */}
            <div className="lb-field">
              <label>Foto (opsional, maks. 2 MB)</label>

              {!foto ? (
                <div
                  className={`lb-drop ${seret ? 'seret' : ''}`}
                  onClick={() => inputFoto.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setSeret(true) }}
                  onDragLeave={() => setSeret(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setSeret(false)
                    pilihFoto(e.dataTransfer.files?.[0])
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && inputFoto.current?.click()}
                >
                  <CloudUpload size={30} />
                  <strong>Klik untuk mengunggah foto</strong>
                  <span>atau drag &amp; drop</span>
                  <small>JPG, PNG (Max. 2MB)</small>
                </div>
              ) : (
                <div className="lb-preview">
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
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                hidden
                onChange={(e) => {
                  pilihFoto(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              {errorFoto && <p className="lb-error">{errorFoto}</p>}
            </div>
          </div>

          {error && <p className="lb-error">{error}</p>}

          <div className="lb-aksi">
            <button type="button" className="lb-kembali" onClick={onTutup}>
              Batal
            </button>
            <button className="lb-kirim" disabled={loading}>
              <Send size={18} /> {loading ? 'Menyimpan...' : 'Kirim Laporan'}
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}