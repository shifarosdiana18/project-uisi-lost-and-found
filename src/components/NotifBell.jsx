import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function NotifBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [daftar, setDaftar] = useState([])
  const [buka, setBuka] = useState(false)

  async function muat() {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(15)
    setDaftar(data ?? [])
  }

  useEffect(() => {
    if (!user) return
    muat()
    const kanal = supabase
      .channel('notif-' + user.id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => muat()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(kanal)
    }
  }, [user?.id])

  if (!user) return null

  const belumBaca = daftar.filter((n) => !n.dibaca).length

  async function buka_(n) {
    setBuka(false)
    if (!n.dibaca) {
      await supabase.from('notifications').update({ dibaca: true }).eq('id', n.id)
      muat()
    }
    if (n.link) navigate(n.link)
  }

  async function bacaSemua() {
    await supabase.from('notifications').update({ dibaca: true }).eq('dibaca', false)
    muat()
  }

  return (
    <div className="notif">
      <button type="button" className="notif-btn" aria-label="Notifikasi"
        onClick={() => setBuka(!buka)}>
        <Bell size={22} />
        {belumBaca > 0 && <span className="notif-badge">{belumBaca > 9 ? '9+' : belumBaca}</span>}
      </button>

      {buka && (
        <>
          <div className="dd-tutup" onClick={() => setBuka(false)} />
          <div className="notif-menu">
            <div className="notif-atas">
              <strong>Notifikasi</strong>
              {belumBaca > 0 && (
                <button type="button" className="btn-link" onClick={bacaSemua}>
                  Tandai semua dibaca
                </button>
              )}
            </div>
            {daftar.length === 0 && <p className="notif-kosong">Belum ada notifikasi.</p>}
            {daftar.map((n) => (
              <button type="button" key={n.id}
                className={`notif-item ${n.dibaca ? '' : 'baru'}`}
                onClick={() => buka_(n)}>
                <strong>{n.judul}</strong>
                <span>{n.isi}</span>
                <small>{new Date(n.created_at).toLocaleString('id-ID')}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}