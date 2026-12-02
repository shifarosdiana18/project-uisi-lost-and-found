import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { isEmailKampus } from '../lib/emailKampus'
import { useAuth } from '../context/AuthContext'

const TEKS = {
  masuk: {
    judul: 'Selamat Datang',
    sub: 'Masuk ke akun Anda untuk melanjutkan ke sistem Barang Kampus.',
    tombol: 'Masuk',
  },
  daftar: {
    judul: 'Buat Akun',
    sub: 'Daftar dengan email kampus untuk melapor dan mengklaim barang.',
    tombol: 'Daftar',
  },
  lupa: {
    judul: 'Lupa Password',
    sub: 'Masukkan email kampusmu, kami kirim tautan untuk membuat password baru.',
    tombol: 'Kirim tautan reset',
  },
  passwordBaru: {
    judul: 'Password Baru',
    sub: 'Buat password baru untuk akunmu.',
    tombol: 'Simpan password',
  },
}

function IkonGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/>
      <path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.7l-7.5-5.8c-2.1 1.4-4.8 2.3-8 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
    </svg>
  )
}

export default function AuthCard({ modeAwal = 'masuk' }) {
  const { recovery, selesaiRecovery } = useAuth()
  const [mode, setMode] = useState(modeAwal)
  const [nama, setNama] = useState('')
  const [nim, setNim] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [lihat, setLihat] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem('sesi_habis')) {
      sessionStorage.removeItem('sesi_habis')
      setMode('masuk')
      setInfo('Sesi telah berakhir, silahkan log in kembali.')
    }
  }, [])

  // Pesan kalau Google menolak atau akun non-kampus ditolak database
  useEffect(() => {
    const dariHash = new URLSearchParams(window.location.hash.replace('#', '?'))
    const dariQuery = new URLSearchParams(window.location.search)
    const desc = dariHash.get('error_description') || dariQuery.get('error_description')
    if (desc) {
      setMode('masuk')
      setError(
        desc.includes('Database error')
          ? 'Akun Google ini tidak diizinkan. Gunakan akun kampus (@uisi.ac.id atau @student.uisi.ac.id).'
          : desc.replace(/\+/g, ' ')
      )
    }
  }, [])

  // Kalau pengguna datang dari tautan reset di email, tampilkan form password baru
  const aktif = recovery ? 'passwordBaru' : mode
  const teks = TEKS[aktif]

  function pindah(m) {
    setMode(m)
    setError('')
    setInfo('')
  }

  async function masukGoogle() {
    setError('')
    setInfo('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + '/',
        // Petunjuk tampilan saja (bukan pengaman): arahkan ke domain uisi.ac.id
        queryParams: { hd: 'uisi.ac.id', prompt: 'select_account' },
      },
    })
    if (error) {
      setError('Gagal membuka Google. Coba lagi.')
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    if (aktif !== 'passwordBaru' && !isEmailKampus(email)) {
      setError('Gunakan email kampus (contoh: nama@student.uisi.ac.id).')
      return
    }

    setLoading(true)

    if (aktif === 'masuk') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError('Email atau password salah.')
    }

    if (aktif === 'daftar') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nama, nim } },
      })
      if (error) {
  setError(
    error.message.includes('Database error')
      ? 'Email ini tidak diizinkan. Gunakan email kampus.'
      : error.message
  )
} else if (data.user && data.user.identities?.length === 0) {
  // Email sudah terdaftar (misalnya lewat Google)
  setMode('masuk')
  setInfo('Email ini sudah terdaftar. Masuk dengan Google, atau klik "Lupa password" untuk membuat password.')
} else if (!data.session) {
      } else if (!data.session) {
        // Verifikasi email aktif: pengguna harus klik tautan di emailnya dulu
        setMode('masuk')
        setInfo('Pendaftaran berhasil. Cek email kampusmu untuk verifikasi, lalu masuk.')
      }
    }

    if (aktif === 'lupa') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      if (error) setError('Gagal mengirim tautan. Coba lagi sebentar lagi.')
      else setInfo('Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk emailmu.')
    }

    if (aktif === 'passwordBaru') {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) setError(error.message)
      else selesaiRecovery()
    }

    setLoading(false)
  }

  const tampilGoogle = aktif === 'masuk' || aktif === 'daftar'

  return (
    <>
      <h1>{teks.judul}</h1>
      <p className="subjudul">{teks.sub}</p>

      <form onSubmit={handleSubmit} className="login-form">
        {aktif === 'daftar' && (
          <>
            <input placeholder="Nama lengkap" value={nama}
              onChange={(e) => setNama(e.target.value)} required />
            <input placeholder="NIM" value={nim}
              onChange={(e) => setNim(e.target.value)} required />
          </>
        )}

        {aktif !== 'passwordBaru' && (
          <input type="email" placeholder="Email kampus" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
        )}

        {aktif !== 'lupa' && (
          <div className="input-password">
            <input
              type={lihat ? 'text' : 'password'}
              placeholder={aktif === 'passwordBaru' ? 'Password baru (min. 6 karakter)' : 'Password'}
              value={password}
              minLength={6}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" className="btn-lihat" onClick={() => setLihat(!lihat)}>
              {lihat ? 'Sembunyi' : 'Lihat'}
            </button>
          </div>
        )}

        {error && <p className="error">{error}</p>}
        {info && <p className="info">{info}</p>}

        <button disabled={loading} className="btn-masuk">
  {loading ? 'Memproses...' : teks.tombol}
</button>

    {tampilGoogle && (
  <>
      <div className="pemisah-atau"><span>atau</span></div>
      <button
          type="button"
          className="btn-google"
          onClick={masukGoogle}
          disabled={loading}
    >
        <IkonGoogle />
      Google
    </button>
    </>
    )}
      </form>

      {aktif !== 'passwordBaru' && (
        <div className="tautan-bawah">
          {aktif === 'masuk' && (
            <>
              <button type="button" className="btn-link" onClick={() => pindah('lupa')}>
                Lupa password?
              </button>
              <span>
                Belum punya akun?{' '}
                <button type="button" className="btn-link" onClick={() => pindah('daftar')}>
                  Daftar
                </button>
              </span>
            </>
          )}
          {aktif === 'daftar' && (
            <span>
              Sudah punya akun?{' '}
              <button type="button" className="btn-link" onClick={() => pindah('masuk')}>
                Masuk
              </button>
            </span>
          )}
          {aktif === 'lupa' && (
            <button type="button" className="btn-link" onClick={() => pindah('masuk')}>
              Kembali ke masuk
            </button>
          )}
        </div>
      )}
    </>
  )
}