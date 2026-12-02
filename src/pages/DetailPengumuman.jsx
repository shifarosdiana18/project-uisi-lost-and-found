import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Home, ChevronRight, Megaphone, CalendarDays, Clock, MapPin, FileText, Info,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

function tglPanjang(s) {
  return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}
function jamTampil(s) {
  return new Date(s)
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    .replace(':', '.')
}
function tglJam(s) {
  return `${tglPanjang(s)} (pukul ${jamTampil(s)})`
}

export default function DetailPengumuman() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [p, setP] = useState(undefined) // undefined = memuat, null = tidak ada

  useEffect(() => {
    supabase
      .from('pengumuman')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setP(data ?? null))
  }, [id])

  function kembali() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  const atas = (
    <div className="pdt-atas">
      <button type="button" className="pdt-kembali" onClick={kembali}>
        <ArrowLeft size={20} /> Kembali
      </button>
      <span className="pdt-sekat" aria-hidden="true" />
      <nav className="pdt-crumb" aria-label="Breadcrumb">
        <Link to="/" aria-label="Beranda"><Home size={20} /></Link>
        <Link to="/riwayat?tab=pengumuman">Pengumuman</Link>
        <ChevronRight size={16} />
        <span>Detail Pengumuman</span>
      </nav>
    </div>
  )

  if (p === undefined) {
    return <div className="pdt">{atas}<p className="pdt-info">Memuat...</p></div>
  }

  if (p === null) {
    return (
      <div className="pdt">
        {atas}
        <p className="pdt-info">
          Pengumuman tidak ditemukan atau sudah berakhir. Masuk untuk melihat arsip di{' '}
          <Link to="/riwayat?tab=pengumuman">Riwayat Pengumuman</Link>.
        </p>
      </div>
    )
  }

  const tayang = p.aktif && new Date(p.berlaku_sampai) > new Date()

  return (
    <div className="pdt">
      {atas}

      <article className="pdt-kartu">
        <header className="pdt-head">
          <Megaphone size={36} strokeWidth={1.8} />
          <span className="pdt-garis" aria-hidden="true" />
          <h2>Pengumuman Barang Temuan</h2>
        </header>

        <div className="pdt-badan">
          <div className="pdt-atasan">
            <div className="pdt-foto">
              {p.foto_url ? (
                <a href={p.foto_url} target="_blank" rel="noreferrer">
                  <img src={p.foto_url} alt={p.judul} />
                </a>
              ) : (
                <Megaphone size={86} strokeWidth={1.3} />
              )}
            </div>

            <div className="pdt-ringkas">
              <h1>{p.judul}</h1>

              <div className="pdt-meta">
                <div className="pdt-chip">
                  <CalendarDays size={24} />
                  <span>Terbit: {tglJam(p.created_at)}</span>
                </div>
                <div className="pdt-chip">
                  <Clock size={24} />
                  <span>
                    {tayang ? 'Tayang sampai' : 'Berakhir'}: {tglJam(p.berlaku_sampai)}
                  </span>
                </div>
                {p.lokasi && (
                  <div className="pdt-chip">
                    <MapPin size={24} />
                    <span>Lokasi: {p.lokasi}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <hr />

          <section className="pdt-desk">
            <FileText size={24} />
            <div>
              <h3>Deskripsi Barang</h3>
              <p>{p.isi}</p>
            </div>
          </section>

          <hr />

          <section className="pdt-info-box">
            <Info size={32} />
            <span className="pdt-sekat-tegak" aria-hidden="true" />
            <div>
              <h3>Informasi Tambahan</h3>
              <p>
                {tayang
                  ? `Pengumuman ini tayang sampai ${tglJam(p.berlaku_sampai)}. Ikuti petunjuk pengambilan pada deskripsi di atas.`
                  : 'Pengumuman ini sudah berakhir dan disimpan sebagai arsip.'}
              </p>
            </div>
          </section>
        </div>
      </article>
    </div>
  )
}