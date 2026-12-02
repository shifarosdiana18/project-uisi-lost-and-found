import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import LaporBarang from '../pages/LaporBarang'

const LaporContext = createContext({ bukaLapor: () => {} })

export function LaporProvider({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false)
  const [toast, setToast] = useState('')
  const asal = useRef(location.pathname) // halaman tempat popup dibuka

  const bukaLapor = useCallback(() => {
    if (!user) {
      // belum login: setelah login kembali ke halaman ini
      navigate('/?auth=masuk', { state: { dari: location.pathname } })
      return
    }
    asal.current = location.pathname
    setBuka(true)
  }, [user, location.pathname, navigate])

  const tutup = useCallback(() => setBuka(false), [])

  function sukses() {
    setBuka(false)
    setToast('Laporan berhasil dikirim.')
    setTimeout(() => setToast(''), 3000)
    // beri tahu halaman yang sedang terbuka supaya memuat ulang datanya
    window.dispatchEvent(new Event('laporan-baru'))
  }

  // Popup tertutup otomatis kalau halaman berganti (tombol Back, klik menu, dll)
  useEffect(() => {
    if (buka && location.pathname !== asal.current) setBuka(false)
  }, [location.pathname, buka])

  // Link lama /lapor: buka popup di beranda (tanpa memutar history)
  useEffect(() => {
    if (loading || !location.state?.bukaLapor) return
    navigate(location.pathname + location.search, { replace: true, state: null })
    bukaLapor()
  }, [loading, location.state]) // eslint-disable-line

  // Kunci scroll halaman
  useEffect(() => {
    if (!buka) return
    const lama = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = lama }
  }, [buka])

  // Tutup dengan Esc
  useEffect(() => {
    if (!buka) return
    const onKey = (e) => e.key === 'Escape' && tutup()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [buka, tutup])

  return (
    <LaporContext.Provider value={{ bukaLapor }}>
      {children}
      {buka &&
        createPortal(
          <div className="lb-pop-latar" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
            <LaporBarang onTutup={tutup} onSukses={sukses} />
          </div>,
          document.body
        )}
      {toast && createPortal(<div className="toast-ok" role="status">{toast}</div>, document.body)}
    </LaporContext.Provider>
  )
}

export const useLapor = () => useContext(LaporContext)