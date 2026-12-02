import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function EditBarang() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [daftarLokasi, setDaftarLokasi] = useState([])
  const [item, setItem] = useState(null)
  const [form, setForm] = useState(null)
  const [detailLokasi, setDetailLokasi] = useState('')
  const [fotoBaru, setFotoBaru] = useState(null)
  const [loading, setLoading] = useState(true)
  const [simpan, setSimpan] = useState(false)
  const [error, setError] = useState('')

  function ubah(kolom, nilai) {
    setForm((f) => ({ ...f, [kolom]: nilai }))
  }

  useEffect(() => {
    async function muat() {
      const [it, cat, lok] = await Promise.all([
        supabase.from('items').select('*').eq('id', id).maybeSingle(),
        supabase.from('categories').select('*').order('nama'),
        supabase.from('lokasi').select('*').order('nama'),
      ])
      setCategories(cat.data ?? [])
      setDaftarLokasi(lok.data ?? [])

      const data = it.data
      setItem(data)
      if (data) {
        setForm({
          nama_barang: data.nama_barang || '',
          category_id: data.category_id || '',
          deskripsi: data.deskripsi || '',
          kampus: data.kampus || '',
          lokasi_id: data.lokasi_id || '',
          tanggal: data.tanggal || '',
          pertanyaan_verifikasi: data.pertanyaan_verifikasi || '',
        })

        // Ambil detail lokasi: buang nama lokasi di depan teks gabungan "Nama - detail"
        const namaLok = (lok.data ?? []).find((l) => l.id === data.lokasi_id)?.nama
        let detail = data.lokasi || ''
        if (namaLok) {
          if (detail === namaLok) detail = ''
          else if (detail.startsWith(namaLok + ' - ')) detail = detail.slice(namaLok.length + 3)
        }
        setDetailLokasi(detail)
      }
      setLoading(false)
    }
    muat()
  }, [id])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (fotoBaru && fotoBaru.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.')
      return
    }

    setSimpan(true)
    let fotoUrl = item.foto_url

    if (fotoBaru) {
      const ext = fotoBaru.name.split('.').pop()
      const path = `${user.id}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('item-photos')
        .upload(path, fotoBaru)
      if (uploadError) {
        setError('Gagal mengunggah foto.')
        setSimpan(false)
        return
      }
      fotoUrl = supabase.storage.from('item-photos').getPublicUrl(path).data.publicUrl
    }

    const namaLokasi = daftarLokasi.find((l) => l.id === form.lokasi_id)?.nama || ''
    const lokasiGabung = [namaLokasi, detailLokasi.trim()].filter(Boolean).join(' - ')
    const barangTemuan = item.status === 'ditemukan' || !!item.pertanyaan_verifikasi

    const { error: updateError } = await supabase
      .from('items')
      .update({
        nama_barang: form.nama_barang,
        category_id: form.category_id || null,
        deskripsi: form.deskripsi,
        kampus: form.kampus || null,
        lokasi_id: form.lokasi_id || null,
        lokasi: lokasiGabung,
        tanggal: form.tanggal,
        foto_url: fotoUrl,
        pertanyaan_verifikasi: barangTemuan ? form.pertanyaan_verifikasi : null,
      })
      .eq('id', id)

    setSimpan(false)
    if (updateError) setError('Gagal menyimpan perubahan: ' + updateError.message)
    else navigate(`/barang/${id}`)
  }

  if (loading) return <p>Memuat...</p>
  if (!item) return <p>Laporan tidak ditemukan. <Link to="/">Kembali</Link></p>

  const boleh = user && (user.id === item.user_id || isAdmin)
  if (!boleh) return <p>Kamu tidak punya akses untuk mengedit laporan ini. <Link to="/">Kembali</Link></p>

  const barangTemuan = item.status === 'ditemukan' || !!item.pertanyaan_verifikasi
  const lokasiKampus = daftarLokasi.filter((l) => l.kampus === form.kampus)

  return (
    <div className="auth-box form-lapor">
      <h1>Edit Laporan</h1>
      <form onSubmit={handleSubmit}>
        <label>Nama barang</label>
        <input value={form.nama_barang}
          onChange={(e) => ubah('nama_barang', e.target.value)} required />

        <label>Kategori</label>
        <select value={form.category_id}
          onChange={(e) => ubah('category_id', e.target.value)} required>
          <option value="">Pilih kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.nama}</option>
          ))}
        </select>

        <label>Deskripsi</label>
        <textarea value={form.deskripsi} rows={3}
          onChange={(e) => ubah('deskripsi', e.target.value)} />

        <label>Kampus</label>
        <select value={form.kampus}
          onChange={(e) => { ubah('kampus', e.target.value); ubah('lokasi_id', '') }} required>
          <option value="">Pilih kampus</option>
          <option value="A">Kampus A</option>
          <option value="B">Kampus B</option>
        </select>

        <label>Lokasi</label>
        <select value={form.lokasi_id}
          onChange={(e) => ubah('lokasi_id', e.target.value)} disabled={!form.kampus}>
          <option value="">{form.kampus ? 'Pilih lokasi' : 'Pilih kampus dulu'}</option>
          {lokasiKampus.map((l) => (
            <option key={l.id} value={l.id}>{l.nama}</option>
          ))}
        </select>

        <label>Detail lokasi (opsional)</label>
        <input value={detailLokasi}
          onChange={(e) => setDetailLokasi(e.target.value)}
          placeholder="Contoh: lantai 2, dekat tangga" />

        <label>Tanggal</label>
        <input type="date" value={form.tanggal}
          onChange={(e) => ubah('tanggal', e.target.value)} required />

        {barangTemuan && (
          <>
            <label>Pertanyaan verifikasi untuk calon pemilik</label>
            <input value={form.pertanyaan_verifikasi}
              onChange={(e) => ubah('pertanyaan_verifikasi', e.target.value)} required />
          </>
        )}

        <label>Foto (kosongkan jika tidak ingin mengganti, maks. 2 MB)</label>
        {item.foto_url && !fotoBaru && (
          <img src={item.foto_url} alt="Foto saat ini" style={{ maxWidth: 200, borderRadius: 8 }} />
        )}
        <input type="file" accept="image/*"
          onChange={(e) => setFotoBaru(e.target.files[0] ?? null)} />

        {error && <p className="error">{error}</p>}
        <button disabled={simpan}>{simpan ? 'Menyimpan...' : 'Simpan perubahan'}</button>
        <Link to={`/barang/${id}`} className="btn btn-outline">Batal</Link>
      </form>
    </div>
  )
}