const AKSI = {
  laporan_baru: 'membuat laporan',
  hapus_laporan: 'menghapus laporan',
  ubah_moderasi: 'mengubah tampilan laporan',
  insert_categories: 'menambah kategori',
  update_categories: 'mengubah kategori',
  delete_categories: 'menghapus kategori',
  insert_lokasi: 'menambah lokasi',
  update_lokasi: 'mengubah lokasi',
  delete_lokasi: 'menghapus lokasi',
  insert_pengumuman: 'membuat pengumuman',
  update_pengumuman: 'mengubah pengumuman',
  delete_pengumuman: 'menghapus pengumuman',
  ubah_peran: 'mengubah peran',
  ubah_status_akun: 'mengubah status akun',
  hapus_akun: 'menghapus akun',
  ubah_pengaturan: 'mengubah pengaturan',
}

export function teksLog(a) {
  if (a.aksi === 'pengguna_baru') return `Pengguna baru mendaftar: ${a.detail}`
  const siapa = a.aktor?.nama || 'Sistem'
  return `${siapa} ${AKSI[a.aksi] || a.aksi}${a.detail ? `: ${a.detail}` : ''}`
}

export function waktuLalu(s) {
  const m = Math.floor((Date.now() - new Date(s).getTime()) / 60000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} menit yang lalu`
  const j = Math.floor(m / 60)
  if (j < 24) return `${j} jam yang lalu`
  return `${Math.floor(j / 24)} hari yang lalu`
}