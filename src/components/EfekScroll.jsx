import { useEffect } from 'react'

// [selector, arah awal]
const TARGET = [
  ['.hero-judul', 'translateY(40px)'],
  ['.hero-kiri', 'translateY(40px)'],
  ['.info-teks', 'translateX(-50px)'],
  ['.info-gambar', 'translateX(50px)'],
  ['.info-fitur-item', 'translateY(40px)'],
  ['.info-panduan > h2, .info-sub', 'translateY(30px)'],
  ['.info-langkah-item', 'translateY(50px)'],
  ['.info-faq > h2', 'translateY(30px)'],
  ['.info-faq-item', 'scale(0.9)'],
  ['.barang-head, .filter-kampus, .filter-bar', 'translateY(30px)'],
  ['.ajakan-login', 'scale(0.92)'],
]

export default function EfekScroll() {
  useEffect(() => {
    // Hormati pengguna yang mematikan animasi di perangkatnya
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const data = new Map()

    const pengamat = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return
          const { arah, urutan } = data.get(target)
          target.style.opacity = ''
          target.animate(
            [
              { opacity: 0, transform: arah },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 700,
              delay: urutan * 120, // muncul bergantian
              easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
              fill: 'backwards',
            }
          )
          pengamat.unobserve(target)
        })
      },
      { threshold: 0.15 }
    )

    TARGET.forEach(([selector, arah]) => {
      document.querySelectorAll(selector).forEach((el, urutan) => {
        data.set(el, { arah, urutan })
        el.style.opacity = '0'
        pengamat.observe(el)
      })
    })

    return () => {
      pengamat.disconnect()
      data.forEach((_, el) => (el.style.opacity = ''))
    }
  }, [])

  return null
}