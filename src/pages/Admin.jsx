import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, CheckSquare, ClipboardList, Tags, MapPin, LogOut, Home,
  FileText, Search, CheckCircle2, Users,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const MENU = [
  { id: 'dashboard', label: 'Dashboard', Ikon: LayoutDashboard },
  { id: 'verifikasi', label: 'Dilaporkan', Ikon: CheckSquare },
  { id: 'laporan', label: 'Semua Laporan', Ikon: ClipboardList },
  { id: 'kategori', label: 'Kategori', Ikon: Tags },
  { id: 'lokasi', label: 'Lokasi', Ikon: MapPin },
]

const LABEL_MODERASI = { menunggu: 'Disembunyikan', disetujui: 'Tampil', ditolak: 'Ditolak' }
const WARNA = ['#f97316', '#fdba74', '#fed7aa', '#d1d5db']

/* ===== Grafik garis ===== */
function GrafikTren({ data }) {
  const W = 640, H = 260, L = 36, R = 16, T = 16, B = 32
  const maks = Math.max(4, ...data.flatMap((d) => [d.hilang, d.ditemukan]))
  const atas = Math.ceil(maks / 4) * 4
  const x = (i) => L + (i * (W - L - R)) / (data.length - 1)
  const y = (v) => T + (H - T - B) * (1 - v / atas)
  const garis = (k) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[k])}`).join(' ')
  const area = (k) => `${garis(k)} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="adm-svg" role="img" aria-label="Tren laporan bulanan">
      {[0, 1, 2, 3, 4].map((t) => {
        const v = (t * atas) / 4
        return (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1e4da" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b7280">{v}</text>
          </g>
        )
      })}
      {data.map((d, i) => (
        <text key={d.key} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="#374151">
          {d.label}
        </text>
      ))}

      <path d={area('ditemukan')} fill="#fdba74" opacity="0.18" />
      <path d={area('hilang')} fill="#f97316" opacity="0.14" />
      <path d={garis('ditemukan')} fill="none" stroke="#fdba74" strokeWidth="3" />
      <path d={garis('hilang')} fill="none" stroke="#f97316" strokeWidth="3" />

      {data.map((d, i) => (
        <g key={d.key}>
          <circle cx={x(i)} cy={y(d.hilang)} r="5" fill="#f97316" stroke="white" strokeWidth="2">
            <title>{`${d.label}: ${d.hilang} barang hilang`}</title>
          </circle>
          <circle cx={x(i)} cy={y(d.ditemukan)} r="5" fill="#fdba74" stroke="white" strokeWidth="2">
            <title>{`${d.label}: ${d.ditemukan} barang ditemukan`}</title>
          </circle>
        </g>
      ))}
    </svg>
  )
}

/* ===== Grafik donat ===== */
function GrafikDonat({ bagian, total }) {
  const r = 70
  const keliling = 2 * Math.PI * r
  let geser = 0
  return (
    <svg viewBox="0 0 200 200" className="adm-donat" role="img" aria-label="Kategori barang">
      <circle cx="100" cy="100" r={r} fill="none" stroke="#f3f4f6" strokeWidth="30" />
      {total > 0 &&
        bagian.map((b, i) => {
          const panjang = (b.jumlah / total) * keliling
          const el = (
            <circle
              key={b.nama}
              cx="100" cy="100" r={r}
              fill="none"
              stroke={WARNA[i % WARNA.length]}
              strokeWidth="30"
              strokeDasharray={`${panjang} ${keliling - panjang}`}
              strokeDashoffset={-geser}
              transform="rotate(-90 100 100)"
            >
              <title>{`${b.nama}: ${b.jumlah}`}</title>
            </circle>
          )
          geser += panjang
          return el
        })}
      <text x="100" y="104" textAnchor="middle" fontSize="30" fontWeight="800" fill="#111827">{total}</text>
      <text x="100" y="126" textAnchor="middle" fontSize="13" fill="#6b7280">Total</text>
    </svg>
  )
}

export default function Admin() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('dashboard')

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [daftarLokasi, setDaftarLokasi] = useState([])
  const [laporan, setLaporan] = useState({}) // { [itemId]: { jumlah, alasan: [] } }
  const [jumlahUser, setJumlahUser] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // Dilaporkan
  const [alasan, setAlasan] = useState({})
  const [formTolak, setFormTolak] = useState(null)

  // Semua laporan
  const [cari, setCari] = useState('')
  const [filterModerasi, setFilterModerasi] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Kategori
  const [namaBaru, setNamaBaru] = useState('')
  const [edit, setEdit] = useState(null)

  // Lokasi
  const [lokBaru, setLokBaru] = useState({ kampus: 'A', nama: '' })

  async function muat() {
    setError('')
    const [it, cat, us, lp, lk] = await Promise.all([
      supabase
        .from('items')
        .select('*, categories(nama), profiles(nama)')
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('nama'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('laporan_masalah').select('item_id, alasan'),
      supabase.from('lokasi').select('*').order('kampus').order('nama'),
    ])
    if (it.error) setError('Gagal memuat laporan: ' + it.error.message)
    setItems(it.data ?? [])
    setCategories(cat.data ?? [])
    setJumlahUser(us.count ?? 0)
    setDaftarLokasi(lk.data ?? [])

    const peta = {}
    ;(lp.data ?? []).forEach((r) => {
      peta[r.item_id] ??= { jumlah: 0, alasan: [] }
      peta[r.item_id].jumlah++
      if (!peta[r.item_id].alasan.includes(r.alasan)) peta[r.item_id].alasan.push(r.alasan)
    })
    setLaporan(peta)
    setLoading(false)
  }

  useEffect(() => { muat() }, [])

  function beriInfo(teks) {
    setInfo(teks)
    setTimeout(() => setInfo(''), 3000)
  }

  async function keluar() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  /* ===== Data grafik ===== */
  const stat = useMemo(() => {
    const n = (fn) => items.filter(fn).length
    return {
      total: items.length,
      menunggu: n((i) => i.moderasi === 'menunggu'),
      hilang: n((i) => i.status === 'hilang'),
      ditemukan: n((i) => i.status !== 'hilang'),
    }
  }, [items])

  const tren = useMemo(() => {
    const now = new Date()
    const arr = []
    for (let k = 5; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1)
      arr.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('id-ID', { month: 'short' }),
        hilang: 0,
        ditemukan: 0,
      })
    }
    items.forEach((i) => {
      const d = new Date(i.created_at)
      const b = arr.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`)
      if (!b) return
      if (i.status === 'hilang') b.hilang++
      else b.ditemukan++
    })
    return arr
  }, [items])

  const bagianKategori = useMemo(() => {
    const hitung = {}
    items.forEach((i) => {
      const nama = i.categories?.nama || 'Tanpa kategori'
      hitung[nama] = (hitung[nama] || 0) + 1
    })
    const urut = Object.entries(hitung)
      .map(([nama, jumlah]) => ({ nama, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah)
    const atas = urut.slice(0, 3)
    const sisa = urut.slice(3).reduce((s, k) => s + k.jumlah, 0)
    if (sisa > 0) atas.push({ nama: 'Lainnya', jumlah: sisa })
    return atas
  }, [items])

  const antrean = items.filter((i) => i.moderasi === 'menunggu')
  const daftarLaporan = items.filter((i) => {
    if (filterModerasi && i.moderasi !== filterModerasi) return false
    if (filterStatus && i.status !== filterStatus) return false
    if (cari.trim() && !i.nama_barang.toLowerCase().includes(cari.trim().toLowerCase())) return false
    return true
  })

  /* ===== Aksi laporan ===== */
  async function pulihkan(id) {
    const { error } = await supabase
      .from('items').update({ moderasi: 'disetujui', catatan_admin: null }).eq('id', id)
    if (error) return setError(error.message)
    await supabase.from('laporan_masalah').delete().eq('item_id', id)
    beriInfo('Laporan dipulihkan dan tampil kembali di beranda.')
    muat()
  }

  async function sembunyikan(id) {
    const teks = (alasan[id] || '').trim()
    if (!teks) return setError('Tulis alasan dulu.')
    const { error } = await supabase
      .from('items').update({ moderasi: 'ditolak', catatan_admin: teks }).eq('id', id)
    if (error) return setError(error.message)
    setFormTolak(null)
    setAlasan((a) => ({ ...a, [id]: '' }))
    beriInfo('Laporan disembunyikan permanen.')
    muat()
  }

  async function hapusLaporan(id, nama) {
    if (!window.confirm(`Hapus laporan "${nama}"? Tindakan ini tidak bisa dibatalkan.`)) return
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) return setError(error.message)
    beriInfo('Laporan dihapus.')
    muat()
  }

  /* ===== Aksi kategori ===== */
  async function tambahKategori(e) {
    e.preventDefault()
    const nama = namaBaru.trim()
    if (!nama) return
    const { error } = await supabase.from('categories').insert({ nama })
    if (error) return setError('Gagal menambah kategori: ' + error.message)
    setNamaBaru('')
    beriInfo('Kategori ditambahkan.')
    muat()
  }

  async function simpanKategori() {
    const nama = edit.nama.trim()
    if (!nama) return
    const { error } = await supabase.from('categories').update({ nama }).eq('id', edit.id)
    if (error) return setError('Gagal mengubah kategori: ' + error.message)
    setEdit(null)
    beriInfo('Kategori diperbarui.')
    muat()
  }

  async function hapusKategori(k) {
    const dipakai = items.filter((i) => i.category_id === k.id).length
    const pesan = dipakai
      ? `Kategori "${k.nama}" dipakai ${dipakai} laporan. Tetap hapus?`
      : `Hapus kategori "${k.nama}"?`
    if (!window.confirm(pesan)) return
    const { error } = await supabase.from('categories').delete().eq('id', k.id)
    if (error) {
      return setError('Kategori tidak bisa dihapus karena masih dipakai laporan. Ubah kategori laporan itu dulu.')
    }
    beriInfo('Kategori dihapus.')
    muat()
  }

  /* ===== Aksi lokasi ===== */
  async function tambahLokasi(e) {
    e.preventDefault()
    const nama = lokBaru.nama.trim()
    if (!nama) return
    const { error } = await supabase.from('lokasi').insert({ kampus: lokBaru.kampus, nama })
    if (error) return setError('Gagal menambah lokasi: ' + error.message)
    setLokBaru({ ...lokBaru, nama: '' })
    beriInfo('Lokasi ditambahkan.')
    muat()
  }

  async function hapusLokasi(l) {
    if (!window.confirm(`Hapus lokasi "${l.nama}" (Kampus ${l.kampus})?`)) return
    const { error } = await supabase.from('lokasi').delete().eq('id', l.id)
    if (error) return setError('Gagal menghapus lokasi: ' + error.message)
    beriInfo('Lokasi dihapus.')
    muat()
  }

  const judul = MENU.find((m) => m.id === tab)?.label
  const subjudul = {
    dashboard: 'Pantau aktivitas dan kelola laporan UISI Lost&Found dengan mudah.',
    verifikasi: 'Laporan yang disembunyikan otomatis setelah banyak dilaporkan mahasiswa.',
    laporan: 'Pantau semua laporan yang masuk dan hapus yang bermasalah.',
    kategori: 'Kelola kategori barang yang bisa dipilih saat melapor.',
    lokasi: 'Kelola daftar lokasi per kampus yang bisa dipilih saat melapor.',
  }[tab]

  return (
    <div className="adm-layout">
      {/* ===== Sidebar ===== */}
      <aside className="adm-side">
        <Link to="/" className="adm-logo">
          <img src="/logo-uisi.png" alt="UISI" />
        </Link>

        <nav>
          {MENU.map(({ id, label, Ikon }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'aktif' : ''}
              onClick={() => { setTab(id); setError('') }}
            >
              <Ikon size={20} /> {label}
              {id === 'verifikasi' && stat.menunggu > 0 && (
                <span className="adm-badge">{stat.menunggu}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="adm-side-bawah">
          <Link to="/"><Home size={20} /> Ke Beranda</Link>
          <button type="button" className="adm-keluar" onClick={keluar}>
            <LogOut size={20} /> Keluar
          </button>
        </div>
      </aside>

      {/* ===== Konten ===== */}
      <div className="adm-main">
        <header className="adm-atas">
          <strong className="adm-brand"><span>UISI</span> LOST&amp;FOUND</strong>
          <div className="adm-user">
            <span className="adm-avatar">{(profile?.nama || 'A')[0].toUpperCase()}</span>
            {profile?.nama || 'Admin'}
          </div>
        </header>

        <div className="adm-isi">
          <h1>{tab === 'dashboard' ? 'Dashboard Admin' : judul}</h1>
          <p className="adm-sub">{subjudul}</p>

          {error && <p className="error">{error}</p>}
          {info && <p className="info">{info}</p>}
          {loading && <p>Memuat...</p>}

          {/* ===== DASHBOARD ===== */}
          {!loading && tab === 'dashboard' && (
            <>
              <div className="adm-stat">
                <div className="adm-kartu">
                  <span className="adm-ikon"><FileText size={26} /></span>
                  <div><small>Total Laporan</small><strong>{stat.total}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><Search size={26} /></span>
                  <div><small>Barang Hilang</small><strong>{stat.hilang}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><CheckCircle2 size={26} /></span>
                  <div><small>Barang Ditemukan</small><strong>{stat.ditemukan}</strong></div>
                </div>
                <div className="adm-kartu">
                  <span className="adm-ikon"><Users size={26} /></span>
                  <div><small>Total Pengguna</small><strong>{jumlahUser}</strong></div>
                </div>
              </div>

              <div className="adm-grafik">
                <section className="adm-box">
                  <div className="adm-box-head">
                    <h2>Tren Laporan Bulanan</h2>
                    <div className="adm-legend">
                      <span><i style={{ background: '#f97316' }} /> Barang Hilang</span>
                      <span><i style={{ background: '#fdba74' }} /> Barang Ditemukan</span>
                    </div>
                  </div>
                  <GrafikTren data={tren} />
                </section>

                <section className="adm-box">
                  <div className="adm-box-head"><h2>Kategori Barang</h2></div>
                  <div className="adm-donat-wrap">
                    <GrafikDonat bagian={bagianKategori} total={stat.total} />
                    <ul className="adm-donat-legend">
                      {bagianKategori.length === 0 && <li>Belum ada data.</li>}
                      {bagianKategori.map((b, i) => (
                        <li key={b.nama}>
                          <i style={{ background: WARNA[i % WARNA.length] }} />
                          <span>{b.nama}</span>
                          <strong>{Math.round((b.jumlah / stat.total) * 100)}%</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* ===== DILAPORKAN ===== */}
          {!loading && tab === 'verifikasi' && (
            <>
              {antrean.length === 0 && (
                <div className="adm-box"><p>Tidak ada laporan yang perlu diperiksa.</p></div>
              )}
              <div className="adm-antrean">
                {antrean.map((i) => (
                  <div key={i.id} className="adm-box adm-antrean-item">
                    {i.foto_url
                      ? <img src={i.foto_url} alt={i.nama_barang} />
                      : <div className="adm-kosong">Tanpa foto</div>}
                    <div>
                      <span className={`badge badge-${i.status}`}>{i.status}</span>
                      <h3>{i.nama_barang}</h3>
                      <p>
                        {i.categories?.nama ?? 'Tanpa kategori'} &middot;{' '}
                        {i.kampus ? `Kampus ${i.kampus}` : '-'} &middot; {i.lokasi} &middot; {i.tanggal}
                      </p>
                      <p>{i.deskripsi || 'Tidak ada deskripsi.'}</p>
                      {i.pertanyaan_verifikasi && (
                        <p><strong>Pertanyaan verifikasi:</strong> {i.pertanyaan_verifikasi}</p>
                      )}
                      <p className="adm-kecil">Pelapor: {i.profiles?.nama || '-'}</p>
                      <p className="adm-kecil">
                        Dilaporkan {laporan[i.id]?.jumlah ?? 0} kali
                        {laporan[i.id]?.alasan.length ? ` (${laporan[i.id].alasan.join(', ')})` : ''}
                      </p>

                      {formTolak === i.id ? (
                        <div className="adm-aksi">
                          <input
                            placeholder="Alasan disembunyikan permanen"
                            value={alasan[i.id] || ''}
                            onChange={(e) => setAlasan({ ...alasan, [i.id]: e.target.value })}
                          />
                          <button className="btn-tolak" onClick={() => sembunyikan(i.id)}>Kirim</button>
                          <button className="btn-abu" onClick={() => setFormTolak(null)}>Batal</button>
                        </div>
                      ) : (
                        <div className="adm-aksi">
                          <button className="btn-setuju" onClick={() => pulihkan(i.id)}>Pulihkan</button>
                          <button className="btn-tolak" onClick={() => { setFormTolak(i.id); setError('') }}>
                            Sembunyikan permanen
                          </button>
                          <Link to={`/barang/${i.id}`} className="btn-abu">Lihat detail</Link>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ===== SEMUA LAPORAN ===== */}
          {!loading && tab === 'laporan' && (
            <section className="adm-box">
              <div className="adm-filter">
                <input placeholder="Cari nama barang..." value={cari} onChange={(e) => setCari(e.target.value)} />
                <select value={filterModerasi} onChange={(e) => setFilterModerasi(e.target.value)}>
                  <option value="">Semua tampilan</option>
                  <option value="disetujui">Tampil</option>
                  <option value="menunggu">Disembunyikan</option>
                  <option value="ditolak">Ditolak</option>
                </select>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="">Semua status</option>
                  <option value="hilang">Hilang</option>
                  <option value="ditemukan">Ditemukan</option>
                  <option value="dikembalikan">Dikembalikan (arsip)</option>
                </select>
              </div>

              <div className="adm-tabel-wrap">
                <table className="adm-tabel">
                  <thead>
                    <tr>
                      <th>Barang</th><th>Pelapor</th><th>Tanggal</th>
                      <th>Tampilan</th><th>Status</th><th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daftarLaporan.length === 0 && (
                      <tr><td colSpan="6">Tidak ada laporan yang cocok.</td></tr>
                    )}
                    {daftarLaporan.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <Link to={`/barang/${i.id}`}>{i.nama_barang}</Link>
                          <small>{i.categories?.nama ?? '-'}</small>
                        </td>
                        <td>{i.profiles?.nama || '-'}</td>
                        <td>{i.tanggal}</td>
                        <td><span className={`mod mod-${i.moderasi}`}>{LABEL_MODERASI[i.moderasi]}</span></td>
                        <td><span className={`badge badge-${i.status}`}>{i.status}</span></td>
                        <td>
                          <button className="btn-tolak kecil" onClick={() => hapusLaporan(i.id, i.nama_barang)}>
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ===== KATEGORI ===== */}
          {!loading && tab === 'kategori' && (
            <section className="adm-box">
              <form className="adm-filter" onSubmit={tambahKategori}>
                <input
                  placeholder="Nama kategori baru, contoh: Elektronik"
                  value={namaBaru}
                  onChange={(e) => setNamaBaru(e.target.value)}
                />
                <button className="btn-setuju">Tambah</button>
              </form>

              <div className="adm-tabel-wrap">
                <table className="adm-tabel">
                  <thead><tr><th>Nama kategori</th><th>Jumlah laporan</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {categories.length === 0 && <tr><td colSpan="3">Belum ada kategori.</td></tr>}
                    {categories.map((k) => (
                      <tr key={k.id}>
                        <td>
                          {edit?.id === k.id
                            ? <input value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} autoFocus />
                            : k.nama}
                        </td>
                        <td>{items.filter((i) => i.category_id === k.id).length}</td>
                        <td>
                          {edit?.id === k.id ? (
                            <>
                              <button className="btn-setuju kecil" onClick={simpanKategori}>Simpan</button>{' '}
                              <button className="btn-abu kecil" onClick={() => setEdit(null)}>Batal</button>
                            </>
                          ) : (
                            <>
                              <button className="btn-abu kecil" onClick={() => setEdit({ id: k.id, nama: k.nama })}>Ubah</button>{' '}
                              <button className="btn-tolak kecil" onClick={() => hapusKategori(k)}>Hapus</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ===== LOKASI ===== */}
          {!loading && tab === 'lokasi' && (
            <section className="adm-box">
              <form className="adm-filter" onSubmit={tambahLokasi}>
                <select
                  value={lokBaru.kampus}
                  onChange={(e) => setLokBaru({ ...lokBaru, kampus: e.target.value })}
                >
                  <option value="A">Kampus A</option>
                  <option value="B">Kampus B</option>
                </select>
                <input
                  placeholder="Nama lokasi, contoh: Perpustakaan"
                  value={lokBaru.nama}
                  onChange={(e) => setLokBaru({ ...lokBaru, nama: e.target.value })}
                />
                <button className="btn-setuju">Tambah</button>
              </form>

              <div className="adm-tabel-wrap">
                <table className="adm-tabel">
                  <thead>
                    <tr><th>Kampus</th><th>Lokasi</th><th>Jumlah laporan</th><th>Aksi</th></tr>
                  </thead>
                  <tbody>
                    {daftarLokasi.length === 0 && <tr><td colSpan="4">Belum ada lokasi.</td></tr>}
                    {daftarLokasi.map((l) => (
                      <tr key={l.id}>
                        <td>Kampus {l.kampus}</td>
                        <td>{l.nama}</td>
                        <td>{items.filter((i) => i.lokasi_id === l.id).length}</td>
                        <td>
                          <button className="btn-tolak kecil" onClick={() => hapusLokasi(l)}>Hapus</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}