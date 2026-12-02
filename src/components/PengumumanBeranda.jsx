import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Megaphone, ChevronRight, ChevronLeft, CalendarDays, Clock } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

const MAKS_TAMPIL = 5

function tglPanjang(s) {
  return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}
function jamTampil(s) {
  return new Date(s)
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    .replace(':', '.')
}

export default function PengumumanBeranda() {
  const [daftar, setDaftar] = useState([])
  const [idx, setIdx] = useState(0)
  const sentuhAwal = useRef(null)

  useEffect(() => {
    supabase
      .from('pengumuman')
      .select('*')
      .eq('aktif', true)
      .gt('berlaku_sampai', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(MAKS_TAMPIL)
      .then(({ data }) => setDaftar(data ?? []))
  }, [])

  // Tidak ada pengumuman aktif: bagian ini tidak ditampilkan
  if (daftar.length === 0) return null

  const banyak = daftar.length > 1
  const p = daftar[Math.min(idx, daftar.length - 1)]

  function ke(i) {
    setIdx(Math.max(0, Math.min(daftar.length - 1, i)))
  }

  // Swipe di layar sentuh
  function sentuhMulai(e) {
    sentuhAwal.current = e.touches[0].clientX
  }
  function sentuhSelesai(e) {
    if (sentuhAwal.current === null) return
    const selisih = e.changedTouches[0].clientX - sentuhAwal.current
    sentuhAwal.current = null
    if (selisih < -50) ke(idx + 1)
    if (selisih > 50) ke(idx - 1)
  }

  return (
    <section id="pengumuman" className="pu">
      <header className="pu-head">
        <span className="pu-ikon"><Megaphone size={34} strokeWidth={1.8} /></span>
        <span className="pu-garis" aria-hidden="true" />
        <h2>Pengumuman Barang Temuan</h2>

        {banyak && (
          <div className="pu-nav">
            <button type="button" onClick={() => ke(idx - 1)} disabled={idx === 0} aria-label="Sebelumnya">
              <ChevronLeft size={20} />
            </button>
            <span>{idx + 1}/{daftar.length}</span>
            <button
              type="button"
              onClick={() => ke(idx + 1)}
              disabled={idx === daftar.length - 1}
              aria-label="Berikutnya"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        <Link to="/riwayat?tab=pengumuman" className="pu-semua">
          Lihat Semua <ChevronRight size={18} />
        </Link>
      </header>

      {/* Hanya satu pengumuman yang tampil */}
      <Link
        to={`/pengumuman/${p.id}`}
        className="pu-kartu"
        key={p.id}
        onTouchStart={sentuhMulai}
        onTouchEnd={sentuhSelesai}
      >
        <div className="pu-foto">
          {p.foto_url ? (
            <img src={p.foto_url} alt={p.judul} />
          ) : (
            <Megaphone size={64} strokeWidth={1.4} />
          )}
        </div>

        <div className="pu-isi">
          <span className="pu-badge">Informasi</span>
          <h3>{p.judul}</h3>
          <p>{p.isi}</p>
          <div className="pu-meta">
            <span><CalendarDays size={18} /> {tglPanjang(p.created_at)}</span>
            <i aria-hidden="true" />
            <span><Clock size={18} /> Tayang sampai {jamTampil(p.berlaku_sampai)}</span>
          </div>
        </div>

        <span className="pu-panah" aria-label="Lihat detail"><ChevronRight size={22} /></span>
      </Link>

      {banyak && (
        <div className="pu-titik">
          {daftar.map((d, i) => (
            <button
              type="button"
              key={d.id}
              className={i === idx ? 'aktif' : ''}
              onClick={() => ke(i)}
              aria-label={`Pengumuman ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}