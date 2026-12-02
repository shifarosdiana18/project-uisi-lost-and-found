import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function Bermasalah() {
  const [tab, setTab] = useState('menunggu')
  const [rows, setRows] = useState([])
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(true)

  async function muat() {
    const { data, error } = await supabase
      .from('reports')
      .select('id, item_id, alasan, status, keputusan, created_at, items(id, nama_barang, moderasi), pelapor:profiles!pelapor_id(nama)')
      .order('created_at', { ascending: false })
    if (error) setPesan('Gagal memuat: ' + error.message)
    setRows(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    muat()
  }, [])

  async function putuskan(r, keputusan) {
    setPesan('')

    if (keputusan === 'disembunyikan') {
      const alasan = window.prompt('Alasan menyembunyikan (terlihat oleh pemilik laporan):', r.alasan)
      if (alasan === null) return
      const { error } = await supabase
        .from('items')
        .update({ moderasi: 'ditolak', catatan_admin: alasan })
        .eq('id', r.item_id)
      if (error) return setPesan('Gagal menyembunyikan laporan.')
    }

    if (keputusan === 'dipulihkan') {
      const { error } = await supabase
        .from('items')
        .update({ moderasi: 'disetujui', catatan_admin: null })
        .eq('id', r.item_id)
      if (error) return setPesan('Gagal memulihkan laporan.')
    }

    // Semua laporan masalah untuk barang ini ikut selesai
    await supabase
      .from('reports')
      .update({ status: 'selesai', keputusan })
      .eq('item_id', r.item_id)
      .eq('status', 'menunggu')
    muat()
  }

  const tampil = rows.filter((r) => r.status === tab)
  const jmlMenunggu = rows.filter((r) => r.status === 'menunggu').length

  return (
    <>
      <h2 className="adm-judul">Laporan Bermasalah</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      <div className="adm-tab">
        <button className={tab === 'menunggu' ? 'aktif' : ''} onClick={() => setTab('menunggu')}>
          Perlu ditinjau ({jmlMenunggu})
        </button>
        <button className={tab === 'selesai' ? 'aktif' : ''} onClick={() => setTab('selesai')}>
          Sudah ditangani
        </button>
      </div>

      <div className="adm-tabel-wrap">
        <table className="adm-tabel">
          <thead>
            <tr>
              <th>Barang</th><th>Alasan pelaporan</th><th>Dilaporkan oleh</th>
              <th>Tanggal</th><th>Status</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="6">Memuat...</td></tr>}
            {!loading && tampil.length === 0 && <tr><td colSpan="6">Tidak ada data.</td></tr>}
            {tampil.map((r) => {
              const tersembunyi = r.items?.moderasi !== 'disetujui'
              return (
                <tr key={r.id}>
                  <td>
                    {r.items ? <Link to={`/barang/${r.items.id}`}>{r.items.nama_barang}</Link> : '-'}
                  </td>
                  <td>{r.alasan}</td>
                  <td>{r.pelapor?.nama || '-'}</td>
                  <td>{new Date(r.created_at).toLocaleDateString('id-ID')}</td>
                  <td>
                    {tersembunyi
                      ? <span className="adm-chip chip-ditolak">disembunyikan</span>
                      : <span className="adm-chip chip-ditemukan">tampil</span>}
                    {r.keputusan && <small> ({r.keputusan})</small>}
                  </td>
                  <td>
                    <div className="adm-aksi">
                      {!tersembunyi && r.status === 'menunggu' && (
                        <>
                          <button className="tbl-btn" onClick={() => putuskan(r, 'diabaikan')}>Abaikan</button>
                          <button className="tbl-btn merah" onClick={() => putuskan(r, 'disembunyikan')}>
                            Sembunyikan
                          </button>
                        </>
                      )}
                      {tersembunyi && (
                        <button className="tbl-btn hijau" onClick={() => putuskan(r, 'dipulihkan')}>
                          Pulihkan
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}