import { useEffect, useState } from 'react'
import { Megaphone, ImageOff } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

const PER_HALAMAN = 10

function waktuTampil(s) {
  return new Date(s).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })
}

export default function RiwayatPengumuman() {
  const [daftar, setDaftar] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [habis, setHabis] = useState(false)

  async function muat(dari = 0) {
    setLoading(true)
    const { data, error } = await supabase
      .from('pengumuman')
      .select('id, judul, isi, foto_url, aktif, created_at, berlaku_sampai')
      .order('created_at', { ascending: false })
      .range(dari, dari + PER_HALAMAN - 1)

    if (error) {
      setError('Gagal memuat riwayat pengumuman: ' + error.message)
    } else {
      setDaftar((lama) => (dari === 0 ? data : [...lama, ...data]))
      setHabis(data.length < PER_HALAMAN)
    }
    setLoading(false)
  }

  useEffect(() => {
    muat(0)
  }, [])

  return (
    <div className="rp">
      {error && <p className="rp-error">{error}</p>}
      {!loading && !error && daftar.length === 0 && (
        <div className="rp-kosong">
          <Megaphone size={40} />
          <p>Belum ada pengumuman.</p>
        </div>
      )}

      {daftar.map((p) => {
        const tayang = p.aktif && new Date(p.berlaku_sampai) > new Date()
        return (
          <article className="rp-kartu" key={p.id}>
            <div className="rp-foto">
              {p.foto_url ? (
                <a href={p.foto_url} target="_blank" rel="noreferrer">
                  <img src={p.foto_url} alt={p.judul} />
                </a>
              ) : (
                <ImageOff size={26} />
              )}
            </div>
            <div className="rp-isi">
              <div className="rp-atas">
                <h3>{p.judul}</h3>
                <span className={`rp-tag ${tayang ? 'aktif' : ''}`}>
                  {tayang ? 'Sedang tayang' : 'Sudah berakhir'}
                </span>
              </div>
              <small>{waktuTampil(p.created_at)}</small>
              <p>{p.isi}</p>
            </div>
          </article>
        )
      })}

      {loading && <p className="rp-info">Memuat...</p>}
      {!loading && !habis && (
        <button type="button" className="rp-lagi" onClick={() => muat(daftar.length)}>
          Muat lebih banyak
        </button>
      )}
    </div>
  )
}