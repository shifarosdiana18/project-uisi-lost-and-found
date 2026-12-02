import { useEffect } from 'react'

// Menulis posisi scroll ke variabel CSS --py (angka tanpa satuan)
export default function useParallax() {
  useEffect(() => {
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const layarKecil = window.matchMedia('(max-width: 800px)').matches
    if (kurangiGerak || layarKecil) return

    const root = document.documentElement
    let menunggu = false

    function perbarui() {
      root.style.setProperty('--py', Math.min(window.scrollY, 1000))
      menunggu = false
    }
    function saatScroll() {
      if (menunggu) return
      menunggu = true
      requestAnimationFrame(perbarui)
    }

    perbarui()
    window.addEventListener('scroll', saatScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', saatScroll)
      root.style.removeProperty('--py')
    }
  }, [])
}