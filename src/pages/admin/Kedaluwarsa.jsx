import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function Kedaluwarsa() {
  const [hari, setHari] = useState(30)
  const [tab, setTab] = useState('belum')
  const [rows, setRows] = useState([])
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(true)

  async function muat() {
    setLoading(true)
    const batas = new Date(Date.now() - hari * 86400000).toISOString()
    const { data, error } = await supabase
      .from('items')
      .select('id, nama_barang, kampus, lokasi, created_at, diserahkan_pos, categories(nama)')
      .eq('status', 'ditemukan')
      .eq('moderasi', 'disetujui')
      .lt('created_at', batas)
      .order('created_at')
    if (error) setPesan('Gagal memuat data: ' + error.message)
    setRows(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    muat()
  }, [hari])

  async function tandai(item, nilai) {
    setPesan('')
    const { error } = await supabase
      .from('items')
      .update({ diserahkan_pos: nilai ? new Date().toISOString() : null })
      .eq('id', item.id)
    if (error) setPesan('Gagal memperbarui: ' + error.message)
    else muat()
  }

  const umur = (s) => Math.floor((Date.now() - new Date(s).getTime()) / 86400000)
  const belum = rows.filter((r) => !r.diserahkan_pos)
  const sudah = rows.filter((r) => r.diserahkan_pos)
  const tampil = tab === 'belum' ? belum : sudah

  return (
    <>
      <h2 className="adm-judul">Barang Kedaluwarsa</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      <p className="adm-kosong">
        Barang temuan yang belum diklaim lebih dari <strong>{hari} hari</strong>. Tindak lanjuti sesuai
        kebijakan kampus, misalnya diserahkan ke pos keamanan, lalu tandai di sini.
      </p>

      <div className="adm-filter">
        <select value={hari} onChange={(e) => setHari(Number(e.target.value))}>
          <option value={30}>Lebih dari 30 hari</option>
          <option value={60}>Lebih dari 60 hari</option>
          <option value={90}>Lebih dari 90 hari</option>
        </select>
      </div>

      <div className="adm-tab">
        <button className={tab === 'belum' ? 'aktif' : ''} onClick={() => setTab('belum')}>
          Perlu ditindaklanjuti ({belum.length})
        </button>
        <button className={tab === 'sudah' ? 'aktif' : ''} onClick={() => setTab('sudah')}>
          Sudah diserahkan ({sudah.length})
        </button>
      </div>

      <div className="adm-tabel-wrap">
        <table className="adm-tabel">
          <thead>
            <tr>
              <th>Barang</th><th>Kategori</th><th>Kampus</th>
              <th>Umur laporan</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="5">Memuat...</td></tr>}
            {!loading && tampil.length === 0 && <tr><td colSpan="5">Tidak ada barang.</td></tr>}
            {tampil.map((r) => (
              <tr key={r.id}>
                <td><Link to={`/barang/${r.id}`}>{r.nama_barang}</Link></td>
                <td>{r.categories?.nama || '-'}</td>
                <td>{r.kampus || '-'}</td>
                <td>
                  {umur(r.created_at)} hari
                  {r.diserahkan_pos && (
                    <small> (diserahkan {new Date(r.diserahkan_pos).toLocaleDateString('id-ID')})</small>
                  )}
                </td>
                <td>
                  <div className="adm-aksi">
                    <Link to={`/barang/${r.id}`} className="tbl-btn">Lihat</Link>
                    {r.diserahkan_pos ? (
                      <button className="tbl-btn" onClick={() => tandai(r, false)}>Batalkan</button>
                    ) : (
                      <button className="tbl-btn hijau" onClick={() => tandai(r, true)}>
                        Tandai diserahkan
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}