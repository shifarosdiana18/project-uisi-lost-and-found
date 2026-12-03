import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Pencil, Tag, MapPin, Save } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

function hariIni() {
  const d = new Date()
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}

export default function EditBarang() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [daftarLokasi, setDaftarLokasi] = useState([])
  const [form, setForm] = useState(undefined) // undefined = memuat, null = tidak ada
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.from('categories').select('*').order('nama')
      .then(({ data }) => setCategories(data ?? []))
    supabase.from('lokasi').select('*').order('nama')
      .then(({ data }) => setDaftarLokasi(data ?? []))
    supabase.from('items').select('*').eq('id', id).maybeSingle()
      .then(({ data }) => setForm(data))
  }, [id])

  if (form === undefined) return <p>Memuat...</p>
  if (form === null) return <p>Barang tidak ditemukan.</p>
  if (form.user_id !== user.id && !isAdmin) {
    return <p>Kamu tidak punya akses untuk mengedit laporan ini.</p>
  }

  function ubah(field, nilai) {
    setForm((lama) => ({ ...lama, [field]: nilai }))
  }

  function kembali() {
    if (window.history.length > 1) navigate(-1)
    else navigate(`/barang/${id}`)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.category_id) return setError('Pilih kategori barang.')
    if (!form.lokasi_id) return setError('Pilih kampus dan lokasi.')

    setLoading(true)
    const lok = daftarLokasi.find((l) => String(l.id) === String(form.lokasi_id))

    const { error: err } = await supabase
      .from('items')
      .update({
        nama_barang: form.nama_barang.trim(),
        category_id: form.category_id || null,
        deskripsi: (form.deskripsi || '').trim(),
        kampus: form.kampus,
        lokasi_id: form.lokasi_id,
        lokasi: lok?.nama || form.lokasi,
        detail_lokasi: (form.detail_lokasi || '').trim() || null, // CEK nama kolom
        tanggal: form.tanggal,
        pertanyaan_verifikasi: form.status === 'ditemukan' ? form.pertanyaan_verifikasi : null,
      })
      .eq('id', id)

    setLoading(false)
    if (err) setError('Gagal menyimpan perubahan: ' + err.message)
    else navigate(`/barang/${id}`)
  }

  const lokasiKampus = daftarLokasi.filter((l) => l.kampus === form.kampus)

  return (
    <div className="lb-halaman">
      <div className="lb-kartu">
        <form className="lb-form" onSubmit={handleSubmit}>
          <div className="lb-kepala">
            <span className="lb-kepala-ikon"><Pencil size={26} /></span>
            <div>
              <h2>Edit Laporan</h2>
              <p>Perbarui detail barang dengan lengkap dan jelas.</p>
            </div>
          </div>

          <div className="lb-grid">
            <div className="lb-field">
              <label>Nama Barang <b>*</b></label>
              <input className="lb-input" value={form.nama_barang}
                onChange={(e) => ubah('nama_barang', e.target.value)} required />
            </div>

            <div className="lb-field">
              <label>Kategori <b>*</b></label>
              <div className="lb-ikon-wrap">
                <Tag size={18} />
                <select className="lb-input" value={form.category_id ?? ''}
                  onChange={(e) => ubah('category_id', e.target.value)} required>
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nama}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lb-field">
              <label>Lokasi <b>*</b></label>
              <div className="lb-dua">
                <div className="lb-ikon-wrap">
                  <MapPin size={18} />
                  <select className="lb-input" value={form.kampus ?? ''}
                    onChange={(e) => { ubah('kampus', e.target.value); ubah('lokasi_id', '') }} required>
                    <option value="">Pilih kampus</option>
                    <option value="A">Kampus A</option>
                    <option value="B">Kampus B</option>
                  </select>
                </div>
                <div className="lb-ikon-wrap">
                  <select className="lb-input lb-tanpa-ikon" value={form.lokasi_id ?? ''}
                    onChange={(e) => ubah('lokasi_id', e.target.value)}
                    disabled={!form.kampus} required>
                    <option value="">{form.kampus ? 'Pilih lokasi' : 'Pilih kampus dulu'}</option>
                    {lokasiKampus.map((l) => (
                      <option key={l.id} value={l.id}>{l.nama}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="lb-field">
              <label>Detail Lokasi (opsional)</label>
              <input className="lb-input" value={form.detail_lokasi ?? ''} /* CEK nama kolom */
                onChange={(e) => ubah('detail_lokasi', e.target.value)}
                placeholder="Contoh: lantai 2, dekat tangga" />
            </div>

            <div className="lb-field lb-penuh">
              <label>Deskripsi <b>*</b></label>
              <div className="lb-area-wrap">
                <textarea className="lb-input" rows={4} maxLength={500}
                  value={form.deskripsi ?? ''}
                  onChange={(e) => ubah('deskripsi', e.target.value)} required />
                <small>{(form.deskripsi ?? '').length}/500</small>
              </div>
            </div>

            {form.status === 'ditemukan' && (
              <div className="lb-field lb-penuh">
                <label>Pertanyaan verifikasi <b>*</b></label>
                <input className="lb-input" value={form.pertanyaan_verifikasi ?? ''}
                  onChange={(e) => ubah('pertanyaan_verifikasi', e.target.value)} required />
                <small className="lb-bantu">
                  Tulis ciri yang hanya diketahui pemilik asli. Jangan cantumkan jawabannya di deskripsi.
                </small>
              </div>
            )}

            <div className="lb-field">
              <label>Tanggal {form.status === 'hilang' ? 'Kehilangan' : 'Ditemukan'} <b>*</b></label>
              <input className="lb-input" type="date" value={form.tanggal ?? ''}
                max={hariIni()} onChange={(e) => ubah('tanggal', e.target.value)} required />
            </div>

            {form.foto_url && (
              <div className="lb-field">
                <label>Foto saat ini</label>
                <div className="lb-preview">
                  <img src={form.foto_url} alt="Foto barang" />
                  <div><small>Foto tidak diubah di halaman ini.</small></div>
                </div>
              </div>
            )}
          </div>

          {error && <p className="lb-error">{error}</p>}

          <div className="lb-aksi">
            <button type="button" className="lb-kembali" onClick={kembali}>Batal</button>
            <button className="lb-kirim" disabled={loading}>
              <Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}