import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SessionTimeout from './components/SessionTimeout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import SuperAdminRoute from './components/SuperAdminRoute'
import AdminLayout from './components/AdminLayout'
import { useAuth } from './context/AuthContext'
import { LaporProvider } from './context/LaporContext'
import Home from './pages/Home'
import ItemDetail from './pages/ItemDetail'
import EditBarang from './pages/EditBarang'
import LaporanSaya from './pages/LaporanSaya'
import Pesan from './pages/Pesan'
import Request from './pages/Request'
import Riwayat from './pages/Riwayat'
import SuperAdmin from './pages/SuperAdmin'
import DashboardAdmin from './pages/admin/Dashboard'
import KelolaLaporan from './pages/admin/KelolaLaporan'
import Bermasalah from './pages/admin/Bermasalah'
import KelolaMaster from './pages/admin/KelolaMaster'
import Ekspor from './pages/admin/Ekspor'
import PengajuanKlaim from './pages/admin/PengajuanKlaim'
import Kedaluwarsa from './pages/admin/Kedaluwarsa'
import RiwayatAktivitas from './pages/admin/RiwayatAktivitas'
import Pengumuman from './pages/admin/Pengumuman'
import DetailPengumuman from './pages/DetailPengumuman'


function KeBeranda({ mode }) {
  const location = useLocation()
  return <Navigate to={`/?auth=${mode}`} replace state={location.state} />
}

function Segera({ judul }) {
  return (
    <div className="adm-kartu">
      <h3>{judul}</h3>
      <p>Halaman ini dikerjakan di tahap berikutnya.</p>
    </div>
  )
}

function HanyaSuperadmin({ children }) {
  const { isSuperadmin } = useAuth()
  return isSuperadmin ? children : <p>Halaman ini hanya untuk superadmin.</p>
}

export default function App() {
  const { pathname } = useLocation()
  const modeAdmin = pathname.startsWith('/admin') || pathname.startsWith('/pesan')

  return (
    <LaporProvider>
      {!modeAdmin && <Navbar />}
      <SessionTimeout />
      <main className={modeAdmin ? '' : 'container'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<KeBeranda mode="masuk" />} />
          <Route path="/register" element={<KeBeranda mode="daftar" />} />
          <Route path="/barang/:id" element={<ItemDetail />} />
          <Route path="/pengumuman/:id" element={<DetailPengumuman />} />
          <Route path="/barang/:id/edit" element={<ProtectedRoute><EditBarang /></ProtectedRoute>} />
          <Route path="/lapor" element={<Navigate to="/" replace state={{ bukaLapor: true }} />} />
          <Route path="/laporan-saya" element={<ProtectedRoute><LaporanSaya /></ProtectedRoute>} />
          <Route path="/request" element={<ProtectedRoute><Request /></ProtectedRoute>} />
          <Route path="/riwayat" element={<ProtectedRoute><Riwayat /></ProtectedRoute>} />
          <Route path="/pesan/:id" element={<ProtectedRoute><Pesan /></ProtectedRoute>} />
          <Route path="/superadmin" element={<SuperAdminRoute><SuperAdmin /></SuperAdminRoute>} />

          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<DashboardAdmin />} />
            <Route path="laporan" element={<KelolaLaporan />} />
            <Route path="bermasalah" element={<Bermasalah />} />
            <Route path="kategori" element={<KelolaMaster tabel="categories" judul="Kelola Kategori" />} />
            <Route path="lokasi" element={<KelolaMaster tabel="lokasi" judul="Kelola Lokasi" perKampus />} />
            <Route path="ekspor" element={<Ekspor />} />
            <Route path="klaim" element={<PengajuanKlaim />} />
            <Route path="pengumuman" element={<Pengumuman />} />
            <Route path="kedaluwarsa" element={<Kedaluwarsa />} />
            <Route path="riwayat" element={<RiwayatAktivitas />} />
            <Route path="pengguna" element={<HanyaSuperadmin><Segera judul="Kelola Pengguna" /></HanyaSuperadmin>} />
            <Route path="hak-akses" element={<HanyaSuperadmin><Segera judul="Kelola Hak Akses" /></HanyaSuperadmin>} />
            <Route path="audit" element={<HanyaSuperadmin><Segera judul="Audit Log Sistem" /></HanyaSuperadmin>} />
            <Route path="pengaturan" element={<HanyaSuperadmin><Segera judul="Pengaturan Sistem" /></HanyaSuperadmin>} />
            <Route path="perubahan" element={<HanyaSuperadmin><Segera judul="Riwayat Perubahan Sistem" /></HanyaSuperadmin>} />
          </Route>
        </Routes>
      </main>
      {!modeAdmin && <Footer />}
    </LaporProvider>
  )
}