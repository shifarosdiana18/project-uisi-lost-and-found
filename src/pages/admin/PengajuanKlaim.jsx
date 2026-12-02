import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

const CHIP = {
  menunggu: 'chip-menunggu',
  diterima: 'chip-ditemukan',
  selesai: 'chip-ditemukan',
  ditolak: 'chip-ditolak',
}

export default function PengajuanKlaim() {
  const [rows, setRows] = useState([])
  const [tab, setTab] = useState('semua')
  const [cari, setCari] = useState('')
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('claims')
      .select('id, item_id, status, created_at, alasan_tolak, items(id, nama_barang, status), pemohon:profiles!user_id(nama, nim)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setPesan('Gagal memuat pengajuan: ' + error.message)
        setRows(data ?? [])
        setLoading(false)
      })
  }, [])

  // Barang dengan 2 pengajuan aktif atau lebih = berpotensi sengketa
  const aktifPerBarang = {}
  rows.forEach((r) => {
    if (r.status === 'menunggu' || r.status === 'diterima') {
      aktifPerBarang[r.item_id] = (aktifPerBarang[r.item_id] || 0) + 1
    }
  })
  const sengketa = (r) => (aktifPerBarang[r.item_id] || 0) >= 2

  const q = cari.trim().toLowerCase()
  const tampil = rows.filter((r) => {
    if (q && !(r.items?.nama_barang || '').toLowerCase().includes(q)
      && !(r.pemohon?.nama || '').toLowerCase().includes(q)) return false
    if (tab === 'menunggu') return r.status === 'menunggu'
    if (tab === 'sengketa') return sengketa(r)
    if (tab === 'selesai') return ['diterima', 'selesai', 'ditolak'].includes(r.status)
    return true
  })

  const jmlSengketa = new Set(rows.filter(sengketa).map((r) => r.item_id)).size

  return (
    <>
      <h2 className="adm-judul">Pantau Pengajuan Klaim</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      <div className="adm-tab">
        {[
          ['semua', `Semua (${rows.length})`],
          ['menunggu', 'Menunggu keputusan'],
          ['sengketa', `Berpotensi sengketa (${jmlSengketa})`],
          ['selesai', 'Sudah diputuskan'],
        ].map(([k, label]) => (
          <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      <div className="adm-filter">
        <input
          placeholder="Cari nama barang atau pemohon..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
      </div>

      <div className="adm-tabel-wrap">
        <table className="adm-tabel">
          <thead>
            <tr>
              <th>Barang</th><th>Pemohon</th><th>Status</th>
              <th>Tanggal</th><th>Catatan</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="5">Memuat...</td></tr>}
            {!loading && tampil.length === 0 && <tr><td colSpan="5">Tidak ada pengajuan.</td></tr>}
            {tampil.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.items ? <Link to={`/barang/${r.items.id}`}>{r.items.nama_barang}</Link> : '-'}
                </td>
                <td>
                  {r.pemohon?.nama || '-'}
                  {r.pemohon?.nim && <small> ({r.pemohon.nim})</small>}
                </td>
                <td><span className={`adm-chip ${CHIP[r.status] || ''}`}>{r.status}</span></td>
                <td>{new Date(r.created_at).toLocaleDateString('id-ID')}</td>
                <td>
                  {sengketa(r) && (
                    <span className="adm-chip chip-ditolak">
                      {aktifPerBarang[r.item_id]} pengajuan pada barang ini
                    </span>
                  )}
                  {r.status === 'ditolak' && r.alasan_tolak && <small>{r.alasan_tolak}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}