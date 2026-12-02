import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

export default function DropdownFilter({ ikon, placeholder, pilihan, nilai, onChange }) {
  const [buka, setBuka] = useState(false)
  const terpilih = pilihan.find((p) => p.nilai === nilai)

  return (
    <div className="dd">
      <button
        type="button"
        className={`dd-btn ${terpilih ? 'terisi' : ''}`}
        onClick={() => setBuka(!buka)}
      >
        {ikon}
        <span>{terpilih ? terpilih.label : placeholder}</span>
        <ChevronDown size={18} />
      </button>

      {buka && (
        <>
          <div className="dd-tutup" onClick={() => setBuka(false)} />
          <div className="dd-menu">
            {pilihan.map((p) => (
              <button
                type="button"
                key={p.nilai}
                className={nilai === p.nilai ? 'aktif' : ''}
                onClick={() => {
                  // Klik pilihan yang sudah aktif = batalkan filter
                  onChange(nilai === p.nilai ? '' : p.nilai)
                  setBuka(false)
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}