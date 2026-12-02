import { Link } from 'react-router-dom'
import {
  CreditCard, Shirt, GlassWater, Laptop, KeyRound, ShoppingBag, Wallet, Tag,
  MapPin, Calendar, Eye, CircleAlert, CircleCheck, Package,
} from 'lucide-react'

// Pilih ikon berdasarkan nama kategori
export function IkonKategori({ nama = '', size = 16 }) {
  const n = nama.toLowerCase()
  if (n.includes('dokumen') || n.includes('kartu')) return <CreditCard size={size} />
  if (n.includes('pakaian')) return <Shirt size={size} />
  if (n.includes('botol')) return <GlassWater size={size} />
  if (n.includes('elektronik')) return <Laptop size={size} />
  if (n.includes('kunci')) return <KeyRound size={size} />
  if (n.includes('tas')) return <ShoppingBag size={size} />
  if (n.includes('dompet')) return <Wallet size={size} />
  return <Tag size={size} />
}

const LABEL_STATUS = {
  hilang: 'Barang Hilang',
  ditemukan: 'Barang Ditemukan',
  dikembalikan: 'Sudah Diambil',
}

export default function ItemRow({ item }) {
  const tgl = new Date(item.tanggal + 'T00:00:00').toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
  const jam = new Date(item.created_at).toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit',
  })

  return (
    <div className="row-barang">
      <div className="row-foto">
        {item.foto_url ? (
          <img src={item.foto_url} alt={item.nama_barang} />
        ) : (
          <Package size={32} />
        )}
      </div>

      <div className="row-info">
        <h3>{item.nama_barang}</h3>
        <div className="row-meta">
          <span><IkonKategori nama={item.categories?.nama} /> {item.categories?.nama ?? '-'}</span>
          <span className="sekat" />
          <span><MapPin size={16} /> {item.lokasi}</span>
        </div>
        <p className="row-desk">{item.deskripsi || 'Tidak ada deskripsi.'}</p>
      </div>

      <div className="row-status">
        <span className={`pill pill-${item.status}`}>
          {item.status === 'hilang' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
          {LABEL_STATUS[item.status]}
        </span>
      </div>

      <div className="row-tanggal">
        <Calendar size={20} />
        <div>
          <strong>{tgl}</strong>
          <small>{jam} WIB</small>
        </div>
      </div>

      <Link
        to={`/barang/${item.id}`}
            className="btn-detail btn-ikon"
                aria-label="Lihat detail"
                title="Lihat detail"
    >
        <Eye size={20} />
        </Link>
    </div>
  )
}