import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const MENIT = 15                       // batas tidak aktif
const BATAS = MENIT * 60 * 1000
const PERINGATAN = 2 * 60 * 1000       // peringatan muncul 2 menit sebelum habis
const KUNCI = 'aktivitas_terakhir'
const EVENT_AKTIVITAS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']

export default function SessionTimeout() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [sisa, setSisa] = useState(null) // sisa detik, null = tidak ada peringatan

  useEffect(() => {
    if (loading) return

    // Belum login: hapus catatan lama
    if (!user) {
      localStorage.removeItem(KUNCI)
      setSisa(null)
      return
    }

    let sudahKeluar = false
    let terakhirTulis = 0

    const tulis = () => localStorage.setItem(KUNCI, String(Date.now()))
    const terakhirAktif = () => Number(localStorage.getItem(KUNCI)) || Date.now()

    // Login baru belum punya catatan, jadi mulai hitung dari sekarang
    if (!localStorage.getItem(KUNCI)) tulis()

    async function keluar() {
      if (sudahKeluar) return
      sudahKeluar = true
      sessionStorage.setItem('sesi_habis', '1')
      await supabase.auth.signOut()
      localStorage.removeItem(KUNCI)
      navigate('/?auth=masuk', { replace: true })
      window.scrollTo(0, 0)
    }

    function cek() {
      const menganggur = Date.now() - terakhirAktif()
      if (menganggur >= BATAS) {
        keluar()
      } else if (BATAS - menganggur <= PERINGATAN) {
        setSisa(Math.ceil((BATAS - menganggur) / 1000))
      } else {
        setSisa(null)
      }
    }

    // Catat aktivitas (dibatasi tiap 3 detik supaya tidak berat)
    function catat() {
      const sekarang = Date.now()
      if (sekarang - terakhirTulis < 3000) return
      terakhirTulis = sekarang
      tulis()
      setSisa(null)
    }

    EVENT_AKTIVITAS.forEach((e) =>
      window.addEventListener(e, catat, { passive: true })
    )
    document.addEventListener('visibilitychange', cek)
    const timer = setInterval(cek, 1000)
    cek() // langsung cek, untuk kasus sesi lama yang dipulihkan

    return () => {
      EVENT_AKTIVITAS.forEach((e) => window.removeEventListener(e, catat))
      document.removeEventListener('visibilitychange', cek)
      clearInterval(timer)
    }
  }, [user, loading, navigate])

  if (sisa === null) return null

  const menit = Math.floor(sisa / 60)
  const detik = String(sisa % 60).padStart(2, '0')

  return (
    <div className="peringatan-sesi" role="alert">
      <span>
        Sesi akan berakhir dalam {menit}:{detik} karena tidak ada aktivitas.
      </span>
      <button
        onClick={() => {
          localStorage.setItem(KUNCI, String(Date.now()))
          setSisa(null)
        }}
      >
        Tetap masuk
      </button>
    </div>
  )
}