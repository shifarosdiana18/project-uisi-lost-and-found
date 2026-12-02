import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive, AlertTriangle, CheckCircle2, Users, Download, Tag, Info, ArrowRight,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const LABEL_STATUS = { hilang: 'Hilang', ditemukan: 'Ditemukan', dikembalikan: 'Dikembalikan' }

// Status laporan bermasalah yang dianggap sudah ditinjau (sesuaikan dengan tabel reports-mu)
const SUDAH_DITINJAU = ['selesai', 'ditinjau', 'ditangani', 'ditolak', 'diabaikan']

function enamBulan() {
  const n = new Date()
  const hasil = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(n.getFullYear(), n.getMonth() - i, 1)
    hasil.push({ y: d.getFullYear(), m: d.getMonth(), label: BULAN[d.getMonth()] })
  }
  return hasil
}

// Jenis awal laporan: barang temuan selalu punya pertanyaan verifikasi
function jenisLaporan(i) {
  if (i.status === 'hilang') return 'hilang'
  if (i.status === 'ditemukan' || i.pertanyaan_verifikasi) return 'ditemukan'
  return 'hilang'
}

function Grafik({ bulan, hilang, ditemukan }) {
  const W = 520, H = 200, kiri = 30, kanan = 12, atas = 14, bawah = 28
  const maks = Math.max(4, ...hilang, ...ditemukan)
  const x = (i) => kiri + (i * (W - kiri - kanan)) / (bulan.length - 1)
  const y = (v) => atas + (1 - v / maks) * (H - atas - bawah)
  const garis = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  const skala = Array.from({ length: maks + 1 }, (_, i) => i)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="dsh-svg" role="img" aria-label="Tren laporan 6 bulan">
      {skala.map((v) => (
        <g key={v}>
          <line x1={kiri} x2={W - kanan} y1={y(v)} y2={y(v)} className="dsh-grid" />
          <text x={kiri - 8} y={y(v) + 4} textAnchor="end" className="dsh-sumbu">{v}</text>
        </g>
      ))}
      {bulan.map((b, i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="dsh-sumbu">{b.label}</text>
      ))}
      <path d={garis(hilang)} className="dsh-garis hilang" />
      <path d={garis(ditemukan)} className="dsh-garis ditemukan" />
      {hilang.map((v, i) => <circle key={'h' + i} cx={x(i)} cy={y(v)} r="4" className="dsh-titik hilang" />)}
      {ditemukan.map((v, i) => <circle key={'d' + i} cx={x(i)} cy={y(v)} r="4" className="dsh-titik ditemukan" />)}
    </svg>
  )
}

export default function Dashboard() {
  const [items, setItems] = useState([])        // bahan grafik dan kategori
  const [terbaru, setTerbaru] = useState([])    // 5 laporan terakhir
  const [stat, setStat] = useState({ total: 0, ditemukan: 0, dikembalikan: 0, menunggu: 0, klaim: 0 })
  const [bermasalah, setBermasalah] = useState(0)
  const [pengguna, setPengguna] = useState(0)
  const [jmlKategori, setJmlKategori] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const cacah = (tabel) => supabase.from(tabel).select('id', { count: 'exact', head: true })
    const jumlah = (q) => q.then((r) => r.count ?? 0)

    async function muat() {
      const [semua, terakhir, rep, total, ditemukan, kembali, menunggu, klaim, user, kat] =
        await Promise.all([
          supabase
            .from('items')
            .select('status, pertanyaan_verifikasi, created_at, categories(nama)')
            .range(0, 4999),
          supabase
            .from('items')
            .select('id, nama_barang, status, lokasi, created_at, categories(nama)')
            .order('created_at', { ascending: false })
            .limit(5),
          supabase.from('reports').select('*'),
          jumlah(cacah('items')),
          jumlah(cacah('items').eq('status', 'ditemukan')),
          jumlah(cacah('items').eq('status', 'dikembalikan')),
          jumlah(cacah('items').eq('moderasi', 'menunggu')),
          jumlah(cacah('claims').eq('status', 'menunggu')),
          jumlah(cacah('profiles')),
          jumlah(cacah('categories')),
        ])

      if (semua.error) setError('Gagal memuat data: ' + semua.error.message)

      setItems(semua.data ?? [])
      setTerbaru(terakhir.data ?? [])
      setBermasalah(
        (rep.data ?? []).filter((r) => !r.status || !SUDAH_DITINJAU.includes(r.status)).length
      )
      setStat({ total, ditemukan, dikembalikan: kembali, menunggu, klaim })
      setPengguna(user)
      setJmlKategori(kat)
      setLoading(false)
    }
    muat()
  }, [])

  const bulan = useMemo(enamBulan, [])

  const hitungBulanan = (jenis) =>
    bulan.map(
      (b) =>
        items.filter((i) => {
          const t = new Date(i.created_at)
          return jenisLaporan(i) === jenis && t.getFullYear() === b.y && t.getMonth() === b.m
        }).length
    )
  const hilang = hitungBulanan('hilang')
  const ditemukan = hitungBulanan('ditemukan')

  const perKategori = useMemo(() => {
    const peta = {}
    items.forEach((i) => {
      const n = i.categories?.nama || 'Tanpa kategori'
      peta[n] = (peta[n] || 0) + 1
    })
    return Object.entries(peta).sort((p, q) => q[1] - p[1]).slice(0, 5)
  }, [items])

  const kategoriKosong = Math.max(0, jmlKategori - perKategori.length)
  const periode = `${bulan[0].label} – ${bulan[5].label}`

  return (
    <div className="dsh">
      <header className="dsh-head">
        <div>
          <h1>Dashboard Lost and Found UISI</h1>
          <p>Bersama menjaga barang berharga di lingkungan kampus</p>
        </div>
        <div className="dsh-head-aksi">
          <span className="dsh-periode">{periode}</span>
          <Link to="/admin/ekspor" className="dsh-ekspor">
            <Download size={16} /> Ekspor Laporan
          </Link>
        </div>
      </header>

      {error && <p className="dsh-error">{error}</p>}

      {/* Kartu statistik */}
      <section className="dsh-stat">
        <div className="dsh-kartu">
          <div className="dsh-kartu-atas">
            <div><strong>Total Laporan</strong><small>Laporan masuk</small></div>
            <span className="dsh-ikon"><Archive size={16} /></span>
          </div>
          <div className="dsh-kartu-bawah">
            <b>{loading ? '–' : stat.total}</b>
            <span className={`dsh-lencana ${stat.menunggu > 0 ? 'peringatan' : ''}`}>
              {stat.menunggu > 0 ? `${stat.menunggu} menunggu verifikasi` : 'Tercatat'}
            </span>
          </div>
        </div>

        <div className="dsh-kartu">
          <div className="dsh-kartu-atas">
            <div><strong>Laporan Bermasalah</strong><small>Perlu tinjauan</small></div>
            <span className="dsh-ikon bahaya"><AlertTriangle size={16} /></span>
          </div>
          <div className="dsh-kartu-bawah">
            <b>{loading ? '–' : bermasalah}</b>
            <span className={`dsh-lencana ${bermasalah > 0 ? 'peringatan' : 'tenang'}`}>
              {bermasalah > 0 ? 'Perlu dicek' : 'Status aman'}
            </span>
          </div>
        </div>

        <div className="dsh-kartu">
          <div className="dsh-kartu-atas">
            <div><strong>Barang Ditemukan</strong><small>Terverifikasi</small></div>
            <span className="dsh-ikon sukses"><CheckCircle2 size={16} /></span>
          </div>
          <div className="dsh-kartu-bawah">
            <b>{loading ? '–' : stat.ditemukan}</b>
            <span className="dsh-lencana tenang">{stat.dikembalikan} dikembalikan</span>
          </div>
        </div>

        <div className="dsh-kartu">
          <div className="dsh-kartu-atas">
            <div><strong>Total Pengguna</strong><small>Civitas aktif</small></div>
            <span className="dsh-ikon"><Users size={16} /></span>
          </div>
          <div className="dsh-kartu-bawah">
            <b>{loading ? '–' : pengguna}</b>
            <span className="dsh-lencana">Akun terdaftar</span>
          </div>
        </div>
      </section>

      {/* Grafik + kategori */}
      <section className="dsh-tengah">
        <div className="dsh-panel">
          <div className="dsh-panel-head">
            <div>
              <h2>Tren Laporan 6 Bulan</h2>
              <small>Perbandingan laporan barang hilang dan ditemukan</small>
            </div>
            <div className="dsh-legenda">
              <span><i className="hilang" /> Barang Hilang</span>
              <span><i className="ditemukan" /> Barang Ditemukan</span>
            </div>
          </div>
          <Grafik bulan={bulan} hilang={hilang} ditemukan={ditemukan} />
        </div>

        <div className="dsh-panel">
          <div className="dsh-panel-head">
            <div>
              <h2><Tag size={16} /> Laporan per Kategori</h2>
              <small>Distribusi kategori tercatat</small>
            </div>
            <span className="dsh-lencana">{stat.total} Total</span>
          </div>

          {perKategori.length === 0 && !loading && <p className="dsh-kosong">Belum ada laporan.</p>}
          {perKategori.map(([nama, jml]) => {
            const persen = Math.round((jml / items.length) * 100)
            return (
              <div className="dsh-kat" key={nama}>
                <div className="dsh-kat-baris">
                  <span>{nama}</span>
                  <span className="dsh-angka">{jml} ({persen}%)</span>
                </div>
                <div className="dsh-bar"><div style={{ width: `${persen}%` }} /></div>
              </div>
            )
          })}

          {kategoriKosong > 0 && (
            <div className="dsh-catatan">
              <Info size={15} />
              <span>{kategoriKosong} kategori lain belum memiliki laporan masuk.</span>
            </div>
          )}

          <div className="dsh-panel-kaki">
            <small>{jmlKategori} kategori aktif</small>
            <Link to="/admin/kategori">Kelola Kategori <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      {/* Tabel terbaru */}
      <section className="dsh-tabel-wrap">
        <div className="dsh-tabel-head">
          <div>
            <h2>Ringkasan Laporan Terbaru</h2>
            <small>Daftar laporan terkini yang masuk ke sistem kampus</small>
          </div>
          <Link to="/admin/laporan">Lihat Semua Laporan <ArrowRight size={14} /></Link>
        </div>

        <div className="dsh-scroll">
          <table className="dsh-tabel">
            <thead>
              <tr><th>Barang</th><th>Kategori</th><th>Lokasi</th><th>Periode</th><th>Status</th></tr>
            </thead>
            <tbody>
              {terbaru.map((i) => {
                const t = new Date(i.created_at)
                return (
                  <tr key={i.id}>
                    <td><b>{i.nama_barang}</b></td>
                    <td>{i.categories?.nama || '-'}</td>
                    <td>{i.lokasi || '-'}</td>
                    <td className="dsh-angka">{BULAN[t.getMonth()]} {t.getFullYear()}</td>
                    <td>
                      <span className={`dsh-status ${i.status}`}>
                        {LABEL_STATUS[i.status] || i.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {!loading && terbaru.length === 0 && (
                <tr><td colSpan="5" className="dsh-kosong">Belum ada laporan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}