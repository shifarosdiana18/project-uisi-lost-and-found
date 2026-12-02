import { useState } from 'react'
import { Download } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

function esc(nilai, pemisah) {
  const s = nilai == null ? '' : String(nilai)
  return s.includes(pemisah) || /["\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function Ekspor() {
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [status, setStatus] = useState('')
  const [kampus, setKampus] = useState('')
  const [pemisah, setPemisah] = useState(';')
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(false)

  async function unduh() {
    setPesan('')
    setLoading(true)

    let q = supabase
      .from('items')
      .select('nama_barang, status, moderasi, kampus, lokasi, tanggal, deskripsi, created_at, categories(nama), profiles(nama)')
      .order('tanggal', { ascending: false })

    if (dari) q = q.gte('tanggal', dari)
    if (sampai) q = q.lte('tanggal', sampai)
    if (status) q = q.eq('status', status)
    if (kampus) q = q.eq('kampus', kampus)

    const { data, error } = await q
    setLoading(false)

    if (error) return setPesan('Gagal mengambil data: ' + error.message)
    if (!data.length) return setPesan('Tidak ada laporan pada filter ini.')

    const kepala = [
      'Nama Barang', 'Status', 'Kategori', 'Kampus', 'Lokasi',
      'Tanggal Kejadian', 'Deskripsi', 'Pelapor', 'Tampil di Beranda', 'Dibuat Pada',
    ]
    const baris = data.map((i) => [
      i.nama_barang,
      i.status,
      i.categories?.nama || '',
      i.kampus || '',
      i.lokasi || '',
      i.tanggal,
      i.deskripsi || '',
      i.profiles?.nama || '',
      i.moderasi === 'disetujui' ? 'Ya' : 'Tidak',
      new Date(i.created_at).toLocaleString('id-ID'),
    ])

    const isi = [kepala, ...baris]
      .map((b) => b.map((v) => esc(v, pemisah)).join(pemisah))
      .join('\r\n')

    // BOM supaya huruf dan tanda baca terbaca benar di Excel
    const blob = new Blob(['\uFEFF' + isi], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan-lost-found-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)

    setPesan(`Berhasil mengunduh ${data.length} laporan.`)
  }

  return (
    <>
      <h2 className="adm-judul">Ekspor Laporan</h2>

      <div className="adm-kartu adm-form">
        <p className="adm-kosong" style={{ marginTop: 0 }}>
          Unduh data laporan untuk dokumentasi atau pelaporan ke pihak kampus. File bisa dibuka di Excel.
        </p>

        <div className="adm-form-baris">
          <div>
            <label>Dari tanggal</label>
            <input type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label>Sampai tanggal</label>
            <input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
        </div>

        <div className="adm-form-baris">
          <div>
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua status</option>
              <option value="hilang">Hilang</option>
              <option value="ditemukan">Ditemukan</option>
              <option value="dikembalikan">Dikembalikan</option>
            </select>
          </div>
          <div>
            <label>Kampus</label>
            <select value={kampus} onChange={(e) => setKampus(e.target.value)}>
              <option value="">Semua kampus</option>
              <option value="A">Kampus A</option>
              <option value="B">Kampus B</option>
            </select>
          </div>
          <div>
            <label>Format pemisah</label>
            <select value={pemisah} onChange={(e) => setPemisah(e.target.value)}>
              <option value=";">Excel Indonesia (titik koma)</option>
              <option value=",">CSV standar (koma)</option>
            </select>
          </div>
        </div>

        {pesan && <p className="adm-info">{pesan}</p>}

        <div className="adm-aksi">
          <button className="tbl-btn hijau" onClick={unduh} disabled={loading}>
            <Download size={16} style={{ verticalAlign: '-3px' }} />{' '}
            {loading ? 'Menyiapkan...' : 'Unduh CSV'}
          </button>
        </div>
      </div>
    </>
  )
}