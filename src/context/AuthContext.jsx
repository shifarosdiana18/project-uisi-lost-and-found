import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { isEmailKampus } from '../lib/emailKampus'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(undefined) // undefined = belum dimuat
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(false)

  async function aturSesi(session) {
    const u = session?.user ?? null

    // Penjaga: keluarkan akun yang bukan email kampus
    if (u && !isEmailKampus(u.email)) {
      await supabase.auth.signOut()
      setUser(null)
      setProfile(null)
      return
    }

    setUser(u)
    if (!u) {
      setProfile(null)
      return
    }

    setProfile(undefined)
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', u.id)
      .maybeSingle()
    setProfile(data ?? null)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      await aturSesi(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
  (event, session) => {
    if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    setTimeout(() => aturSesi(session), 0)
  }
)

    return () => listener.subscription.unsubscribe()
  }, [])

  const isAdmin = ['admin', 'superadmin'].includes(profile?.role)
  return (
    <AuthContext.Provider
  value={{
    user,
    profile,
    isAdmin,
    loading,
    recovery,
    selesaiRecovery: () => setRecovery(false),
  }}
>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)