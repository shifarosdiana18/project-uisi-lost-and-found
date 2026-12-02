import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { History, Package, Megaphone } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import ItemRow from '../components/ItemRow'
import RiwayatPengumuman from '../components/RiwayatPengumuman'

export default function Riwayat() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'pengumuman' ? 'pengumuman' : 'barang'

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  function ganti(t) {
    setParams(t === 'pengumuman' ? { tab: 'pengumuman' } : {}, { replace: true })
  }

  useEffect(() => {
    supabase
      .from('items')
      .select('*, categories(nama)')
      .eq('moderasi', 'disetujui')
      .eq('status', 'dikembalikan')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setItems(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="dash">
      <span className="crumb"><History size={16} /> Riwayat</span>
      <div className="dash-head">
        <div>
          <h2 className="dash-title">
            {tab === 'barang' ? 'Riwayat Pengembalian' : 'Riwayat Pengumuman'}
          </h2>
          <p className="dash-sub">
            {tab === 'barang'
              ? 'Semua barang hilang atau ditemukan yang sudah kembali ke pemiliknya.'
              : 'Semua pengumuman yang pernah diterbitkan, termasuk yang sudah berakhir.'}
          </p>
        </div>
      </div>

      <div className="rw-tab">
        <button type="button" className={tab === 'barang' ? 'aktif' : ''} onClick={() => ganti('barang')}>
          <Package size={18} /> Riwayat Barang
        </button>
        <button type="button" className={tab === 'pengumuman' ? 'aktif' : ''} onClick={() => ganti('pengumuman')}>
          <Megaphone size={18} /> Riwayat Pengumuman
        </button>
      </div>

      {tab === 'barang' ? (
        <>
          {loading && <p>Memuat...</p>}
          {!loading && items.length === 0 && <p>Belum ada barang yang dikembalikan.</p>}

          <div className="daftar-barang">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </div>
        </>
      ) : (
        <RiwayatPengumuman />
      )}
    </div>
  )
}