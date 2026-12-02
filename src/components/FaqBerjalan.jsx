import { HelpCircle, ChevronDown, Heart } from 'lucide-react'

const FAQ = [
  {
    t: 'Siapa saja yang bisa memakai UISI Lost & Found?',
    j: 'Seluruh civitas UISI dengan email kampus (@uisi.ac.id atau @student.uisi.ac.id). Pengunjung tanpa akun tetap bisa melihat daftar barang.',
  },
  {
    t: 'Bagaimana jika saya menemukan barang tetapi tidak sempat menyimpannya?',
    j: 'Unggah foto beserta detail lokasi barang ditemukan, atau titipkan ke petugas keamanan atau ruang Kemahasiswaan terdekat agar pemiliknya mudah mengambil.',
  },
  {
    t: 'Apakah data pribadi saya aman?',
    j: 'Ya. Identitas penemu dirahasiakan dari mahasiswa lain, dan komunikasi berjalan lewat fitur Pesan (DM) setelah pengajuan disetujui, tanpa membagikan nomor pribadi.',
  },
  {
    t: 'Bagaimana cara membuktikan bahwa barang itu milik saya?',
    j: 'Penemu menulis pertanyaan verifikasi. Kamu menjawabnya dan bisa menambahkan foto bukti. Penemu yang memutuskan menyetujui atau menolak pengajuanmu.',
  },
  {
    t: 'Apa yang terjadi pada laporan yang lama belum selesai?',
    j: 'Barang temuan yang belum diklaim lebih dari 30 hari akan ditindaklanjuti admin sesuai kebijakan kampus, misalnya diserahkan ke pos keamanan.',
  },
  {
    t: 'Kenapa saya tiba-tiba keluar dari akun?',
    j: 'Demi keamanan, sesi berakhir otomatis setelah 15 menit tanpa aktivitas. Peringatan muncul 2 menit sebelumnya, dan kamu bisa memilih tetap masuk.',
  },
  {
    t: 'Bagaimana jika ada postingan yang mencurigakan?',
    j: 'Gunakan tombol Laporkan postingan ini di halaman detail barang. Laporanmu akan ditinjau admin dan postingan bermasalah bisa ditindak.',
  },
]

function Baris({ data, balik }) {
  const ganda = [...data, ...data] // diduplikasi agar putarannya tanpa putus
  return (
    <div className="faq-baris">
      <div className={`faq-trek${balik ? ' balik' : ''}`}>
        {ganda.map((f, i) => (
          <details className={`faq-kartu${i >= data.length ? ' dobel' : ''}`} key={i}>
            <summary>
              <HelpCircle size={28} />
              <strong>{f.t}</strong>
              <ChevronDown size={20} className="faq-panah" />
            </summary>
            <p>{f.j}</p>
          </details>
        ))}
      </div>
    </div>
  )
}

export default function FaqBerjalan() {
  return (
    <section className="faq-marquee" id="faq">
      <h2>FAQ</h2>
      <p className="faq-sub">Pertanyaan yang sering diajukan</p>

      <Baris data={FAQ.slice(0, 4)} />
      <Baris data={FAQ.slice(4)} balik />

      <p className="faq-penutup">
        <Heart size={22} /> Mari bersama wujudkan lingkungan kampus yang lebih peduli dan tertib.
      </p>
    </section>
  )
}