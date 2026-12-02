import { useEffect, useState } from 'react'
import { Bell, Megaphone } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function NotifPengumuman() {
  const { user } = useAuth()
  const [daftar, setDaftar] = useState([])
  const [buka, setBuka] = useState(false)

  async function muat() {
    const { data } = await supabase
      .from('notif_pengumuman')
      .select('id, dibaca, created_at, pengumuman(judul, tempat_ambil, berlaku_sampai)')
      .order('created_at', { ascending: false })
      .limit(15)
    setDaftar(data ?? [])
  }

  useEffect(() => {
    if (user) muat()
  }, [user?.id])

  const belumBaca = daftar.filter((n) => !n.dibaca).length

  async function bukaDaftar() {
    setBuka(!buka)
    if (!buka && belumBaca > 0) {
      await supabase.from('notif_pengumuman').update({ dibaca: true }).eq('dibaca', false)
      setTimeout(muat, 1500)
    }
  }

  if (!user) return null

  return (
    <div className="np">
      <button type="button" className="np-bel" onClick={bukaDaftar} aria-label="Notifikasi pengumuman">
        <Bell size={20} />
        {belumBaca > 0 && <span className="np-titik">{belumBaca}</span>}
      </button>

      {buka && (
        <div className="np-kotak">
          <strong>Pengumuman</strong>
          {daftar.length === 0 && <p>Belum ada pengumuman.</p>}
          {daftar.map((n) => (
            <a key={n.id} href="/#pengumuman" className="np-item" onClick={() => setBuka(false)}>
              <Megaphone size={16} />
              <span>
                <b>{n.pengumuman?.judul}</b>
                <small>Ambil di: {n.pengumuman?.tempat_ambil}</small>
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}