import { Link } from 'react-router-dom'
import {
  Mail, Phone, MapPin, Clock, Home, FileText, HelpCircle, ArrowUp, LogIn,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { user, recovery } = useAuth()
  const tamu = !user || recovery

  return (
    <footer className="footer">
      <div className="footer-isi">
        <div className="footer-kolom">
          <h3>UISI Lost &amp; Found</h3>
          <p>
            Platform untuk melaporkan dan mencari barang hilang di lingkungan
            Universitas Internasional Semen Indonesia.
          </p>
        </div>

        <div className="footer-kolom">
          <h3>Tautan</h3>
          <ul>
            <li><Link to="/">Beranda</Link></li>
            {tamu ? (
              <>
                <li><Link to="/#tentang">Tentang</Link></li>
                <li><Link to="/#panduan">Panduan</Link></li>
                <li><Link to="/?auth=masuk">Masuk</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/lapor">Lapor Barang</Link></li>
                <li><Link to="/laporan-saya">Laporan Saya</Link></li>
                <li><Link to="/request">Permintaan</Link></li>
              </>
            )}
          </ul>
        </div>

        <div className="footer-kolom">
          <h3>Hubungi Kami</h3>
          <ul className="footer-kontak">
            <li>
              <MapPin size={18} />
              <span>Pos Satpam / Gedung Kemahasiswaan, Kampus UISI, Gresik</span>
            </li>
            <li>
              <Phone size={18} />
              <a href="https://wa.me/6281234567890" target="_blank" rel="noreferrer">
                +62 812-3456-7890 (WhatsApp)
              </a>
            </li>
            <li>
              <Mail size={18} />
              <a href="mailto:lostfound@uisi.ac.id">lostfound@uisi.ac.id</a>
            </li>
            <li>
              <Clock size={18} />
              <span>Senin - Jumat, 08.00 - 16.00 WIB</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Footer ringkas: hanya tampil di HP, di beranda */}
      {(
        <div className="hp-footer">
          <div className="hp-footer-atas">
            <div className="hp-footer-logo">
              <img src="/logo-uisi.png" alt="UISI" />
            </div>
            <div className="hp-footer-teks">
              <strong>UISI Lost &amp; Found</strong>
              <p>
                Platform untuk melaporkan dan mencari barang hilang di lingkungan
                Universitas Internasional Semen Indonesia.
              </p>
            </div>
            <button
              type="button"
              className="hp-keatas"
              aria-label="Kembali ke atas"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <ArrowUp size={22} />
            </button>
          </div>
          <nav className="hp-footer-nav">
            <Link to="/" className="aktif"><Home size={18} /> Beranda</Link>
            {tamu ? (
              <Link to="/?auth=masuk"><LogIn size={18} /> Masuk</Link>
            ) : (
              <Link to="/laporan-saya"><FileText size={18} /> Laporan Saya</Link>
            )}
            <a href="https://wa.me/6281234567890" target="_blank" rel="noreferrer">
              <HelpCircle size={18} /> Bantuan
            </a>
          </nav>
        </div>
      )}

      <div className="footer-bawah">
        &copy; {new Date().getFullYear()} UISI Lost &amp; Found. Universitas Internasional Semen Indonesia.
      </div>
    </footer>
  )
}