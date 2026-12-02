import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function KelolaLaporan() {
  const [items, setItems] = useState([])
  const [kategori, setKategori] = useState([])
  const [cari, setCari] = useState('')
  const [fKategori, setFKategori] = useState('')
  const [fKampus, setFKampus] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [batas, setBatas] = useState(25)
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(true)

  async function muat() {
    const { data, error } = await supabase
      .from('items')
      .select('id, nama_barang, status, moderasi, kampus, tanggal, category_id, categories(nama), profiles(nama)')
      .order('created_at', { ascending: false })
    if (error) setPesan('Gagal memuat laporan: ' + error.message)
    setItems(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    muat()
    supabase.from('categories').select('*').order('nama')
      .then(({ data }) => setKategori(data ?? []))
  }, [])

  async function hapus(item) {
    if (!window.confirm(`Hapus laporan "${item.nama_barang}"? Tindakan ini tidak bisa dibatalkan.`)) return
    setPesan('')
    const { error } = await supabase.from('items').delete().eq('id', item.id)
    if (error) setPesan('Gagal menghapus laporan.')
    else muat()
  }

  const q = cari.trim().toLowerCase()
  const tampil = items.filter(
    (i) =>
      (!q || i.nama_barang.toLowerCase().includes(q)) &&
      (!fKategori || i.category_id === fKategori) &&
      (!fKampus || i.kampus === fKampus) &&
      (!fStatus || i.status === fStatus)
  )

  return (
    <>
      <h2 className="adm-judul">Kelola Laporan</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      <div className="adm-filter">
        <input placeholder="Cari nama barang..." value={cari} onChange={(e) => setCari(e.target.value)} />
        <select value={fKategori} onChange={(e) => setFKategori(e.target.value)}>
          <option value="">Semua kategori</option>
          {kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
        <select value={fKampus} onChange={(e) => setFKampus(e.target.value)}>
          <option value="">Semua kampus</option>
          <option value="A">Kampus A</option>
          <option value="B">Kampus B</option>
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="">Semua status</option>
          <option value="hilang">Hilang</option>
          <option value="ditemukan">Ditemukan</option>
          <option value="dikembalikan">Dikembalikan</option>
        </select>
      </div>

      <div className="adm-tabel-wrap">
        <table className="adm-tabel">
          <thead>
            <tr>
              <th>Barang</th><th>Kategori</th><th>Kampus</th><th>Status</th>
              <th>Pelapor</th><th>Tanggal</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="7">Memuat...</td></tr>}
            {!loading && tampil.length === 0 && <tr><td colSpan="7">Tidak ada laporan yang cocok.</td></tr>}
            {tampil.slice(0, batas).map((i) => (
              <tr key={i.id}>
                <td><Link to={`/barang/${i.id}`}>{i.nama_barang}</Link></td>
                <td>{i.categories?.nama || '-'}</td>
                <td>{i.kampus || '-'}</td>
                <td>
                  <span className={`adm-chip chip-${i.status}`}>{i.status}</span>{' '}
                  {i.moderasi === 'ditolak' && <span className="adm-chip chip-ditolak">disembunyikan</span>}
                </td>
                <td>{i.profiles?.nama || '-'}</td>
                <td>{i.tanggal}</td>
                <td>
                  <div className="adm-aksi">
                    <Link to={`/barang/${i.id}`} className="tbl-btn">Lihat</Link>
                    <button className="tbl-btn merah" onClick={() => hapus(i)}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tampil.length > batas && (
        <button className="tbl-btn" style={{ marginTop: 12 }} onClick={() => setBatas(batas + 25)}>
          Tampilkan lebih banyak ({tampil.length - batas} lagi)
        </button>
      )}
    </>
  )
}