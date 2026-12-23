import { Link } from 'react-router-dom'
import { Tag, CalendarDays } from 'lucide-react'

const LABEL = {
  hilang: 'Hilang',
  ditemukan: 'Ditemukan',
  dikembalikan: 'Dikembalikan',
}

export default function ItemCard({ item }) {
  return (
    <Link to={`/barang/${item.id}`} className="item-card">
      {item.foto_url ? (
        <img src={item.foto_url} alt={item.nama_barang} />
      ) : (
        <div className="no-foto">Tidak ada foto</div>
      )}
      <div className="item-info">
        <span className={`badge badge-${item.status}`}>
          {LABEL[item.status]}
        </span>
        <h3>{item.nama_barang}</h3>
        <p><Tag size={12} className="hp-ikon" /> {item.lokasi}</p>
        <small><CalendarDays size={12} className="hp-ikon" /> {item.tanggal}</small>
      </div>
    </Link>
  )
}