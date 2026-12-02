import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function KelolaMaster({ tabel, judul, perKampus = false }) {
  const [rows, setRows] = useState([])
  const [kampus, setKampus] = useState('A')
  const [nama, setNama] = useState('')
  const [editId, setEditId] = useState(null)
  const [editNama, setEditNama] = useState('')
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase.from(tabel).select('*').order('nama')
    if (error) setPesan('Gagal memuat data: ' + error.message)
    setRows(data ?? [])
  }

  useEffect(() => {
    setRows([])
    muat()
  }, [tabel])

  async function tambah(e) {
    e.preventDefault()
    setPesan('')
    const baris = { nama: nama.trim() }
    if (perKampus) baris.kampus = kampus
    const { error } = await supabase.from(tabel).insert(baris)
    if (error) {
      setPesan(error.code === '23505' ? 'Nama itu sudah ada.' : 'Gagal menambah: ' + error.message)
    } else {
      setNama('')
      muat()
    }
  }

  async function simpan(id) {
    setPesan('')
    const { error } = await supabase.from(tabel).update({ nama: editNama.trim() }).eq('id', id)
    if (error) {
      setPesan(error.code === '23505' ? 'Nama itu sudah ada.' : 'Gagal menyimpan perubahan.')
    } else {
      setEditId(null)
      muat()
    }
  }

  async function hapus(r) {
    if (!window.confirm(`Hapus "${r.nama}"?`)) return
    setPesan('')
    const { error } = await supabase.from(tabel).delete().eq('id', r.id)
    if (error) {
      setPesan(
        error.code === '23503'
          ? `"${r.nama}" masih dipakai oleh laporan, jadi tidak bisa dihapus.`
          : 'Gagal menghapus.'
      )
    } else {
      muat()
    }
  }

  const tampil = perKampus ? rows.filter((r) => r.kampus === kampus) : rows

  return (
    <>
      <h2 className="adm-judul">{judul}</h2>
      {pesan && <p className="adm-pesan">{pesan}</p>}

      {perKampus && (
        <div className="adm-tab">
          <button className={kampus === 'A' ? 'aktif' : ''} onClick={() => setKampus('A')}>Kampus A</button>
          <button className={kampus === 'B' ? 'aktif' : ''} onClick={() => setKampus('B')}>Kampus B</button>
        </div>
      )}

      <form className="adm-filter" onSubmit={tambah}>
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder={perKampus ? `Nama lokasi baru di Kampus ${kampus}` : 'Nama kategori baru'}
          required
        />
        <button className="tbl-btn hijau">Tambah</button>
      </form>

      <div className="adm-tabel-wrap">
        <table className="adm-tabel">
          <thead><tr><th>Nama</th><th style={{ width: 220 }}>Aksi</th></tr></thead>
          <tbody>
            {tampil.length === 0 && <tr><td colSpan="2">Belum ada data.</td></tr>}
            {tampil.map((r) => (
              <tr key={r.id}>
                <td>
                  {editId === r.id ? (
                    <input
                      className="adm-input-edit"
                      value={editNama}
                      onChange={(e) => setEditNama(e.target.value)}
                      autoFocus
                    />
                  ) : (
                    r.nama
                  )}
                </td>
                <td>
                  <div className="adm-aksi">
                    {editId === r.id ? (
                      <>
                        <button className="tbl-btn hijau" onClick={() => simpan(r.id)}>Simpan</button>
                        <button className="tbl-btn" onClick={() => setEditId(null)}>Batal</button>
                      </>
                    ) : (
                      <>
                        <button
                          className="tbl-btn"
                          onClick={() => { setEditId(r.id); setEditNama(r.nama) }}
                        >
                          Ubah
                        </button>
                        <button className="tbl-btn merah" onClick={() => hapus(r)}>Hapus</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}