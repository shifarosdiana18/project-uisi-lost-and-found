import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, X, CloudUpload, CalendarDays,
  ShieldCheck, Zap, Users, Mail, FileText, Search, CheckCircle2,
  MapPin, LayoutGrid, CircleCheck, TrendingUp, PackageOpen, Megaphone, ChevronDown,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useLapor } from '../context/LaporContext'
import ItemCard from '../components/ItemCard'
import AuthCard from '../components/AuthCard'
import KalenderRentang from '../components/KalenderRentang'
import PengumumanBeranda from '../components/PengumumanBeranda' // PENGUMUMAN
import FaqBerjalan from '../components/FaqBerjalan'
import useParallax from '../lib/useParallax'
import EfekScroll from '../components/EfekScroll'

// Tanggal lokal (bukan UTC) supaya tidak meleset sehari di WIB
function tglLokal(d) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
function hariLalu(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return tglLokal(d)
}

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
function tglTampil(s) {
  if (!s) return ''
  const [y, m, d] = s.split('-')
  return `${Number(d)} ${BULAN_PENDEK[Number(m) - 1]} ${y}`
}

// Foto hero dashboard versi HP (file ada di folder public)
const FOTO_HERO = ['/Kampus.jpg', '/Laporan.jpg', '/bg-mobile.jpg']

// Kotak filter berikon
function Pilih({ ikon: Ikon, children }) {
  return (
    <div className="pilih">
      <Ikon size={18} />
      {children}
      <ChevronDown size={14} className="hp-panah" />
    </div>
  )
}

const FITUR = [
  {
    ikon: ShieldCheck,
    judul: 'Terintegrasi Akun Kampus',
    teks: 'Hanya dapat diakses menggunakan email resmi @uisi.ac.id untuk menjaga keamanan data.',
  },
  {
    ikon: Zap,
    judul: 'Pencarian Cepat & Terstruktur',
    teks: 'Dilengkapi filter lokasi kampus, kategori barang, dan status terkini.',
  },
  {
    ikon: Users,
    judul: 'Terhubung dengan Etalase Kemahasiswaan',
    teks: 'Barang temuan dapat dititipkan secara aman di ruang Kemahasiswaan dan dipantau statusnya.',
  },
]

const LANGKAH = [
  {
    ikon: Mail,
    judul: 'Masuk dengan Email UISI',
    teks: 'Klik tombol Masuk dan menggunakan akun email institusi (@uisi.ac.id) yang aktif.',
  },
  {
    ikon: FileText,
    judul: 'Buat Laporan Baru',
    teks: 'Pilih menu Lapor Barang, tentukan jenis laporan (Barang Hilang atau Barang Temuan), unggah foto, pilih lokasi, dan tulis ciri-ciri barang.',
  },
  {
    ikon: Search,
    judul: 'Pantau & Hubungi Penemu',
    teks: 'Gunakan kolom pencarian dan filter untuk menemukan kecocokan barang, lalu ajukan pengambilan dan lanjutkan lewat fitur Pesan (DM).',
  },
  {
    ikon: CheckCircle2,
    judul: 'Konfirmasi & Pengambilan',
    teks: 'Setelah barang dikembalikan, perbarui status menjadi "Sudah Ditemukan / Diambil" atau ambil langsung di ruang Kemahasiswaan.',
  },
]

export default function Home() {
  const { user, recovery } = useAuth()
  const { bukaLapor } = useLapor()
  const location = useLocation()
  const navigate = useNavigate()
  useParallax()
  const [slide, setSlide] = useState(0)
  const [searchParams, setSearchParams] = useSearchParams()

  const tamu = !user || recovery

  const modeAuth = searchParams.get('auth')
  const popupTerbuka = tamu && (modeAuth === 'masuk' || modeAuth === 'daftar' || recovery)

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [daftarLokasi, setDaftarLokasi] = useState([])
  const [search, setSearch] = useState('')
  const [cariInput, setCariInput] = useState('')
  const [kampus, setKampus] = useState('')
  const [lokasiId, setLokasiId] = useState('')
  const [kategori, setKategori] = useState('')
  const [status, setStatus] = useState('')
  const [waktu, setWaktu] = useState('') // '', 'hari', 'minggu', 'bulan', 'tanggal'
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [kalenderBuka, setKalenderBuka] = useState(false)
  const [muatUlang, setMuatUlang] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function tutupPopup() {
    setSearchParams({}, { replace: true })
  }

  function gantiWaktu(v) {
    setWaktu(v)
    setKalenderBuka(v === 'tanggal')
  }

  function resetFilter() {
    setSearch('')
    setCariInput('')
    setKampus('')
    setLokasiId('')
    setKategori('')
    setStatus('')
    setWaktu('')
    setDari('')
    setSampai('')
    setKalenderBuka(false)
  }

  // Muat ulang daftar setelah laporan baru terkirim lewat popup
  useEffect(() => {
    const f = () => setMuatUlang((n) => n + 1)
    window.addEventListener('laporan-baru', f)
    return () => window.removeEventListener('laporan-baru', f)
  }, [])

  // Setelah login, kembali ke halaman yang tadi dituju (kalau ada)
  useEffect(() => {
    const tujuan = location.state?.dari
    if (user && !recovery && tujuan) navigate(tujuan, { replace: true })
  }, [user, recovery, location.state, navigate])

  // Setelah login, bersihkan ?auth=... dari alamat
  useEffect(() => {
    if (user && !recovery && searchParams.get('auth')) {
      setSearchParams({}, { replace: true })
    }
  }, [user, recovery])

  // Setelah login Google: buang sisa #access_token dari alamat
  useEffect(() => {
    if (user && !recovery && window.location.hash.includes('access_token')) {
      navigate('/', { replace: true })
    }
  }, [user, recovery])

  // Scroll ke #tentang / #panduan / #faq / #pengumuman / #daftar-barang (aman dari hash token)
  useEffect(() => {
    if (location.hash && !location.hash.includes('access_token')) {
      // Di HP hero tamu disembunyikan, jadi #beranda berarti paling atas
      if (location.hash === '#beranda') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      try {
        const el = document.querySelector(location.hash)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      } catch {
        /* hash tidak valid, abaikan */
      }
    }
  }, [location.hash])

  // Tutup popup dengan tombol Esc
  useEffect(() => {
    if (!popupTerbuka || recovery) return
    const onKey = (e) => e.key === 'Escape' && tutupPopup()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [popupTerbuka, recovery])

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .order('nama')
      .then(({ data }) => setCategories(data ?? []))
  }, [])

  useEffect(() => {
    supabase
      .from('lokasi')
      .select('*')
      .order('nama')
      .then(({ data }) => setDaftarLokasi(data ?? []))
  }, [])

  useEffect(() => {
    let batal = false // mencegah hasil permintaan lama menimpa yang baru

    async function ambilBarang() {
      setLoading(true)
      setError('')

      let query = supabase
        .from('items')
        .select('*')
        .eq('moderasi', 'disetujui')
        .order('created_at', { ascending: false })

      if (status) query = query.eq('status', status)
      else if (!waktu) query = query.neq('status', 'dikembalikan') // arsip disembunyikan kalau tidak ada filter waktu

      // Lokasi sudah menentukan kampus, jadi kampus hanya dipakai kalau lokasi belum dipilih
      if (lokasiId) query = query.eq('lokasi_id', lokasiId)
      else if (kampus) query = query.eq('kampus', kampus)

      if (kategori) query = query.eq('category_id', kategori)
      if (search.trim()) query = query.ilike('nama_barang', `%${search.trim()}%`)

      if (waktu === 'hari') query = query.gte('tanggal', hariLalu(0))
      if (waktu === 'minggu') query = query.gte('tanggal', hariLalu(7))
      if (waktu === 'bulan') query = query.gte('tanggal', hariLalu(30))
      if (waktu === 'tanggal') {
        if (dari) query = query.gte('tanggal', dari)
        if (sampai) query = query.lte('tanggal', sampai)
      }

      const { data, error } = await query
      if (batal) return
      if (error) setError('Gagal memuat data barang: ' + error.message)
      else setItems(data)
      setLoading(false)
    }

    ambilBarang()
    return () => { batal = true }
  }, [search, kampus, lokasiId, kategori, status, waktu, dari, sampai, muatUlang])

  const labelRentang = !dari
    ? 'Pilih tanggal di kalender'
    : dari === sampai || !sampai
    ? tglTampil(dari)
    : `${tglTampil(dari)} - ${tglTampil(sampai)}`

  return (
    <div className={tamu ? 'landing hp' : 'landing dashboard hp'}>
      <div className="landing-bg" />
      {tamu && <EfekScroll />}

      {/* Hero (hanya tamu) */}
      {tamu && (
        <section id="beranda" className="hero-landing">
          <div className="hero-judul">
            <span className="hero-outline" aria-hidden="true">LOST &amp; FOUND</span>
            <h1>UISI LOST &amp; FOUND</h1>
            <p className="hero-tagline">TEMUKAN KEMBALI BARANGMU</p>
          </div>

          <div className="hero-kiri">
            <h2>
              Temukan barang hilang<br />
              dan temukan kembali barangmu
            </h2>
            <p>
              Platform untuk melaporkan dan mencari barang hilang di lingkungan UISI.
            </p>
            <a href="#daftar-barang" className="btn-hero">
              Jelajahi Barang <ArrowRight size={20} />
            </a>
          </div>
        </section>
      )}

      {/* Hero dashboard: pengguna login, dan tamu khusus di HP */}
      {(
        <section className={tamu ? 'hero-dash hp-saja' : 'hero-dash'}>
          <div
            className="hp-hero-foto"
            style={{ backgroundImage: `url(${FOTO_HERO[slide]})` }}
            aria-hidden="true"
          />
          <div className="hero-dash-isi">
            <h1>LOST &amp; FOUND</h1>
            <h2>Hai, Sobat UISI!</h2>
            <p>
              Ada barang yang hilang atau menemukan sesuatu di sekitar kampus? Yuk, jangan
              biarkan barang tersebut kehilangan jejak pemiliknya!
            </p>
            <p>
              Melalui UISI LOST&amp;FOUND, kamu bisa melaporkan barang hilang, melihat barang
              temuan, dan membantu sesama mahasiswa menemukan kembali barang berharga mereka.
            </p>
            <p>
              Satu laporan darimu bisa menjadi kabar baik bagi orang lain. Mari saling peduli
              dan bantu sesama warga UISI!
            </p>
            <button type="button" className="hero-dash-btn" onClick={tamu ? () => setSearchParams({ auth: 'masuk' }) : bukaLapor}>
              <CloudUpload size={20} className="hp-sembunyi" />
              <Megaphone size={20} className="hp-ikon" /> Lapor Kehilangan <ArrowRight size={18} />
            </button>
          </div>
          <div className="hp-titik">
            {FOTO_HERO.map((f, i) => (
              <button
                type="button"
                key={f}
                className={i === slide ? 'aktif' : ''}
                onClick={() => setSlide(i)}
                aria-label={`Foto ${i + 1}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popup login (dirender ke body supaya di atas footer) */}
      {popupTerbuka &&
        createPortal(
          <div
            className="auth-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget && !recovery) tutupPopup()
            }}
          >
            <div className="login-card glass auth-popup">
              {!recovery && (
                <button
                  type="button"
                  className="auth-tutup"
                  aria-label="Tutup"
                  onClick={tutupPopup}
                >
                  <X size={20} />
                </button>
              )}
              <AuthCard key={modeAuth} modeAwal={modeAuth === 'daftar' ? 'daftar' : 'masuk'} />
            </div>
          </div>,
          document.body
        )}

      {/* Tentang, Panduan, FAQ (hanya tamu) */}
      {tamu && (
        <>
          <section id="tentang" className="info-wrap info-tentang">
            <div className="info-teks">
              <h2>
                Menghubungkan Kembali Barang Berharga dengan Pemiliknya di Lingkungan UISI
              </h2>
              <p>
                UISI Lost and Found adalah platform informasi resmi bagi
                seluruh Keluarga Mahasiswa (KM) Universitas Internasional Semen Indonesia.
                Sistem ini hadir untuk menggantikan penyebaran informasi barang hilang yang
                tersebar di berbagai grup pesan, sehingga proses pelaporan, pencarian, dan
                pengembalian barang di area Kampus A maupun Kampus B menjadi lebih cepat,
                terpusat, dan terverifikasi.
              </p>
              <button
                type="button"
                className="info-btn"
                onClick={() => setSearchParams({ auth: 'daftar' })}
              >
                Mulai Sekarang <ArrowRight size={16} />
              </button>
            </div>

            <div className="info-gambar">
              <img src="/LostFound.png" alt="Lost & Found" />
            </div>
          </section>

          <section className="info-wrap info-fitur">
            {FITUR.map((f) => (
              <div className="info-fitur-item" key={f.judul}>
                <f.ikon size={38} strokeWidth={1.6} />
                <div>
                  <strong>{f.judul}</strong>
                  <p>{f.teks}</p>
                </div>
              </div>
            ))}
          </section>

          <section id="panduan" className="info-wrap info-panduan">
            <h2>Panduan Singkat Penggunaan Platform</h2>
            <p className="info-sub">
              Ikuti empat langkah mudah berikut untuk melaporkan kehilangan atau membantu
              mengembalikan barang temuan di kampus.
            </p>
            <div className="info-langkah">
              {LANGKAH.map((l, i) => (
                <div className="info-langkah-item" key={l.judul}>
                  <span className="info-no">{i + 1}</span>
                  <span className="info-ikon"><l.ikon size={26} /></span>
                  <div>
                    <strong>{l.judul}</strong>
                    <p>{l.teks}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <FaqBerjalan />
        </>
      )}

      {/* PENGUMUMAN: barang temuan petugas (PKTL, keamanan, dll). Tidak tampil kalau kosong */}
      <PengumumanBeranda />

      {/* Daftar barang */}
      <section id="daftar-barang" className="panel-kaca barang-tamu">
        <div className="barang-head">
          <div>
            <h2 className="barang-judul">Barang Hilang & Ditemukan</h2>
            <p className="barang-sub">
              {tamu
                ? 'Cari barang yang kamu butuhkan atau laporkan barang yang hilang/ditemukan di lingkungan UISI.'
                : 'Temukan Barang, Temukan Kembali. Cari atau filter laporan barang di sekitar kampus UISI.'}
            </p>
          </div>
        </div>

        {/* Pilihan kampus */}
        <div className="filter-kampus">
          {[
            { v: '', label: 'Semua Kampus' },
            { v: 'A', label: 'Kampus A' },
            { v: 'B', label: 'Kampus B' },
          ].map((k) => (
            <button
              key={k.v}
              type="button"
              className={kampus === k.v ? 'aktif' : ''}
              onClick={() => { setKampus(k.v); setLokasiId('') }}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="filter-bar">
          <form
            className="pilih pilih-cari"
            onSubmit={(e) => { e.preventDefault(); setSearch(cariInput) }}
          >
            <Search size={18} />
            <input
              placeholder="Cari nama barang..."
              value={cariInput}
              onChange={(e) => setCariInput(e.target.value)}
            />
            <button type="submit" className="btn-cari">Cari</button>
          </form>

          <Pilih ikon={MapPin}>
            <select value={lokasiId} onChange={(e) => setLokasiId(e.target.value)}>
              <option value="">Semua Lokasi</option>
              {daftarLokasi
                .filter((l) => !kampus || l.kampus === kampus)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {kampus ? l.nama : `${l.nama} (Kampus ${l.kampus})`}
                  </option>
                ))}
            </select>
          </Pilih>

          <Pilih ikon={LayoutGrid}>
            <select value={kategori} onChange={(e) => setKategori(e.target.value)}>
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.nama}</option>
              ))}
            </select>
          </Pilih>

          <Pilih ikon={CircleCheck}>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="hilang">Hilang</option>
              <option value="ditemukan">Ditemukan</option>
              <option value="dikembalikan">Arsip (sudah dikembalikan)</option>
            </select>
          </Pilih>

          <Pilih ikon={TrendingUp}>
            <select value={waktu} onChange={(e) => gantiWaktu(e.target.value)}>
              <option value="">Semua Waktu</option>
              <option value="hari">Hari ini</option>
              <option value="minggu">7 hari terakhir</option>
              <option value="bulan">30 hari terakhir</option>
              <option value="tanggal">Pilih tanggal</option>
            </select>
          </Pilih>
        </div>

        {/* Filter tanggal: kalender dropdown kecil di bawah tombol */}
        {waktu === 'tanggal' && (
          <div className="filter-tanggal">
            <div className="tanggal-wrap">
              <button
                type="button"
                className="btn-tanggal"
                onClick={() => setKalenderBuka(!kalenderBuka)}
              >
                <CalendarDays size={18} /> {labelRentang}
              </button>

              {kalenderBuka && (
                <KalenderRentang
                  dari={dari}
                  sampai={sampai}
                  onPilih={(a, b) => { setDari(a); setSampai(b) }}
                  onTutup={() => setKalenderBuka(false)}
                />
              )}
            </div>

            {dari && (
              <button
                type="button"
                className="btn-link"
                onClick={() => { setDari(''); setSampai('') }}
              >
                Hapus tanggal
              </button>
            )}
          </div>
        )}

        {loading && <p className="barang-info">Memuat...</p>}
        {error && <p className="error">{error}</p>}

        {!loading && !error && items.length === 0 && (
          <div className="kosong-kartu">
            <img
              src="/Kosong.png"
              alt=""
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <h3>Belum ada barang yang cocok 🔍</h3>
            <p>Coba ubah kata kunci pencarian Anda atau gunakan filter kampus dan kategori lainnya.</p>
            <button type="button" className="btn-reset" onClick={resetFilter}>
              Reset Filter
            </button>
          </div>
        )}

        <div className="item-grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>

        {tamu && (
          <div className="ajakan-login">
            <span className="ajakan-ikon"><PackageOpen size={64} strokeWidth={1.4} /></span>
            <div>
              <h3>Ingin melapor barang atau mengajukan pengambilan?</h3>
              <p>Masuk atau daftar terlebih dahulu untuk menggunakan fitur ini.</p>
              <button className="btn-ajakan" onClick={() => setSearchParams({ auth: 'masuk' })}>
                Masuk dulu <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}