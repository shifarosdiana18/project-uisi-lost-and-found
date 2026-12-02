import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { teksLog, waktuLalu } from '../../lib/logLabel'

const GRUP = {
  '': 'Semua aktivitas',
  laporan: 'Laporan',
  kategori: 'Kategori',
  lokasi: 'Lokasi',
  pengumuman: 'Pengumuman',
}

export default function RiwayatAktivitas() {
  const [rows, setRows] = useState([])
  const [grup, setGrup] = useState('')
  const [cari, setCari] = useState('')
  const [batas, setBatas] = useState(50)
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    supabase
      .from('activity_log')
      .select('id, aksi, detail, created_at, aktor:profiles!aktor_id(nama)')
      .not('aktor_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(batas)
      .then(({ data, error }) => {
        if (error) setPesan('Gagal memuat riwayat: ' + error.message)
        setRows(data ?? [])
        setLoading(false)
      })
  }, [batas])

  const q = cari.trim().toLowerCase()
  const tampil = rows.filter((r) => {
    if (grup && !r.aksi.includes(grup)) return false
    if (q && !teksLog(r).toLowerCase().includes(q)) return false
    return true
  })

  return (
    <>
      <h2 className="adm-judul">Riwayat Aktivitas Admin</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      <div className="adm-filter">
        <input
          placeholder="Cari aktivitas atau nama admin..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
        <select value={grup} onChange={(e) => setGrup(e.target.value)}>
          {Object.entries(GRUP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="adm-kartu">
        {loading && <p>Memuat...</p>}
        {!loading && tampil.length === 0 && <p className="adm-kosong">Belum ada aktivitas tercatat.</p>}
        <ul className="adm-aktivitas" style={{ marginTop: 0 }}>
          {tampil.map((r) => (
            <li key={r.id}>
              <span>{teksLog(r)}</span>
              <small>
                {waktuLalu(r.created_at)} · {new Date(r.created_at).toLocaleString('id-ID')}
              </small>
            </li>
          ))}
        </ul>

        {rows.length >= batas && (
          <button className="tbl-btn" style={{ marginTop: 12 }} onClick={() => setBatas(batas + 50)}>
            Tampilkan lebih banyak
          </button>
        )}
      </div>
    </>
  )
}