import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type User = {
  id: string
  email?: string
  created_at: string
  [key: string]: any
}

type Profile = {
  id: string
  nickname: string
  bio?: string
  avatar_url?: string
  email_public?: boolean
  created_at: string
}

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  // 프로필 정보 가져오기
  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) {
        // RLS 오류나 권한 오류는 조용히 처리 (프로필이 아직 생성되지 않았을 수 있음)
        if (error.code !== 'PGRST116' && error.code !== '42501') {
          console.error('프로필 가져오기 오류:', error)
        }
        setProfile(null)
      } else {
        setProfile(data)
      }
    } catch (error) {
      // 예상치 못한 오류만 콘솔에 표시
      console.error('프로필 가져오기 오류:', error)
      setProfile(null)
    }
  }

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id)
    }
  }

  useEffect(() => {
    // 초기 세션 확인
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        // 로그인 상태 유지 체크
        const rememberMe = localStorage.getItem('rememberMe')
        const sessionLogin = sessionStorage.getItem('sessionLogin')
        
        // rememberMe가 false이고 sessionLogin 플래그가 없으면 로그아웃
        if (rememberMe === 'false' && !sessionLogin) {
          await supabase.auth.signOut()
          setUser(null)
          setProfile(null)
          localStorage.removeItem('rememberMe')
        } else {
          setUser(session.user ?? null)
          if (session.user) {
            await fetchProfile(session.user.id)
          }
        }
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    // 인증 상태 변경 리스너
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
