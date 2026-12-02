import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

const pad = (n) => String(n).padStart(2, '0')
const fmt = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`

export default function KalenderRentang({ dari, sampai, onPilih, onTutup }) {
  const sekarang = new Date()
  const hariIni = fmt(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate())
  const awal = dari ? new Date(dari + 'T00:00:00') : sekarang

  const [tahun, setTahun] = useState(awal.getFullYear())
  const [bulan, setBulan] = useState(awal.getMonth())
  const [a, setA] = useState(dari || '')     // tanggal awal (draft)
  const [b, setB] = useState(sampai || '')   // tanggal akhir (draft)

  function geser(arah) {
    let m = bulan + arah
    let t = tahun
    if (m < 0) { m = 11; t-- }
    if (m > 11) { m = 0; t++ }
    setBulan(m)
    setTahun(t)
  }

  function klikTanggal(tgl) {
    if (!a || (a && b)) {
      setA(tgl)
      setB('')
    } else if (tgl < a) {
      setB(a)
      setA(tgl)
    } else {
      setB(tgl)
    }
  }

  // Susun sel kalender (minggu mulai Senin)
  const offset = (new Date(tahun, bulan, 1).getDay() + 6) % 7
  const jumlahHari = new Date(tahun, bulan + 1, 0).getDate()
  const sel = []
  for (let i = 0; i < offset; i++) sel.push(null)
  for (let d = 1; d <= jumlahHari; d++) sel.push(fmt(tahun, bulan, d))

  const daftarTahun = []
  for (let t = sekarang.getFullYear() - 5; t <= sekarang.getFullYear() + 1; t++) daftarTahun.push(t)

  const ujung = b || a

  return (
    <div className="kal-overlay" onClick={(e) => e.target === e.currentTarget && onTutup()}>
      <div className="kal">
        <div className="kal-head">
          <button type="button" className="kal-panah" onClick={() => geser(-1)} aria-label="Bulan sebelumnya">
            <ChevronLeft size={20} />
          </button>
          <div className="kal-pilih">
            <select value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>
              {BULAN.map((n, i) => <option key={n} value={i}>{n}</option>)}
            </select>
            <select value={tahun} onChange={(e) => setTahun(Number(e.target.value))}>
              {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <button type="button" className="kal-panah" onClick={() => geser(1)} aria-label="Bulan berikutnya">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="kal-grid kal-hari">
          {HARI.map((h) => <span key={h}>{h}</span>)}
        </div>

        <div className="kal-grid">
          {sel.map((tgl, i) => {
            if (!tgl) return <span key={'k' + i} />
            const awalRentang = tgl === a
            const akhirRentang = tgl === ujung
            const dalam = a && ujung && tgl > a && tgl < ujung
            const kelas = [
              'kal-tgl',
              tgl === hariIni ? 'hari-ini' : '',
              dalam ? 'dalam' : '',
              awalRentang || akhirRentang ? 'ujung' : '',
              awalRentang && ujung && a !== ujung ? 'ujung-kiri' : '',
              akhirRentang && a !== ujung ? 'ujung-kanan' : '',
            ].join(' ')
            return (
              <button key={tgl} type="button" className={kelas} onClick={() => klikTanggal(tgl)}>
                {Number(tgl.slice(8))}
              </button>
            )
          })}
        </div>

        <p className="kal-info">
          {!a && 'Pilih tanggal awal'}
          {a && !b && 'Pilih tanggal akhir (atau klik Terapkan untuk satu hari)'}
          {a && b && 'Rentang dipilih'}
        </p>

        <div className="kal-aksi">
          <button type="button" className="kal-hapus" onClick={() => { setA(''); setB('') }}>
            Hapus
          </button>
          <button type="button" className="kal-batal" onClick={onTutup}>Batal</button>
          <button
            type="button"
            className="kal-terapkan"
            disabled={!a}
            onClick={() => { onPilih(a, b || a); onTutup() }}
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>
  )
}