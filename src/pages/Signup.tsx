import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/button'
import { toast } from 'sonner'

export const Signup = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // 입력값 검증
      if (!email.trim()) {
        toast.error('이메일을 입력해주세요')
        setLoading(false)
        return
      }

      // 이메일 형식 검증
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email.trim())) {
        toast.error('올바른 이메일 형식을 입력해주세요')
        setLoading(false)
        return
      }

      if (!password.trim()) {
        toast.error('비밀번호를 입력해주세요')
        setLoading(false)
        return
      }

      // 비밀번호 길이 검증
      if (password.length < 8) {
        toast.error('비밀번호는 8자 이상이어야 합니다')
        setLoading(false)
        return
      }

      if (!nickname.trim()) {
        toast.error('닉네임을 입력해주세요')
        setLoading(false)
        return
      }

      // 자기소개 길이 검증
      if (bio.length > 200) {
        toast.error('자기소개는 200자 이내로 작성해주세요')
        setLoading(false)
        return
      }

      // 닉네임 중복 확인
      const { data: existingNickname, error: nicknameError } = await supabase
        .from('profiles')
        .select('nickname')
        .eq('nickname', nickname)
        .maybeSingle()

      // 에러가 있고 데이터가 있으면 중복
      if (nicknameError && nicknameError.code !== 'PGRST116') {
        console.error('닉네임 확인 오류:', nicknameError)
        // RLS 오류가 아닌 경우에만 에러 표시
        if (nicknameError.code !== '42501') {
          toast.error('닉네임 확인 중 오류가 발생했습니다')
          setLoading(false)
          return
        }
      }

      if (existingNickname) {
        toast.error('이미 사용 중인 닉네임입니다')
        setLoading(false)
        return
      }

      // 회원가입 (메타데이터에 닉네임과 자기소개 포함)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          data: {
            nickname: nickname.trim(),
            bio: bio.trim() || null,
          },
          emailRedirectTo: `${window.location.origin}/login`
        }
      })

      if (authError) {
        console.error('회원가입 오류:', authError)
        
        // 구체적인 에러 메시지 표시
        if (authError.message.includes('already registered') || 
            authError.message.includes('already exists') ||
            authError.message.includes('User already registered')) {
          toast.error('이미 가입된 이메일입니다')
        } else if (authError.message.includes('Password')) {
          toast.error('비밀번호 형식이 올바르지 않습니다')
        } else if (authError.message.includes('Email')) {
          toast.error('이메일 형식이 올바르지 않습니다')
        } else {
          toast.error(`회원가입 실패: ${authError.message}`)
        }
        setLoading(false)
        return
      }

      if (!authData.user) {
        toast.error('회원가입에 실패했습니다')
        setLoading(false)
        return
      }

      if (authData.user) {
        toast.success('회원가입이 완료되었습니다!')
        
        // 이메일 확인이 필요한 경우
        if (authData.user.identities && authData.user.identities.length === 0) {
          toast.info('이메일을 확인해주세요')
        }
        
        // 로그인 페이지로 이동
        setTimeout(() => {
          navigate('/login')
        }, 1500)
      }
    } catch (error: any) {
      console.error('회원가입 예외:', error)
      toast.error(`회원가입 중 오류가 발생했습니다: ${error?.message || '알 수 없는 오류'}`)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-center mb-8">회원가입</h1>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 이메일 */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-2 text-gray-700">
              이메일 주소 <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="example@email.com"
              required
              disabled={loading}
            />
          </div>

          {/* 비밀번호 */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-2 text-gray-700">
              비밀번호 <span className="text-red-500">*</span>
              <span className="text-xs text-gray-500 ml-2">(8자 이상)</span>
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="••••••••"
              required
              minLength={8}
              disabled={loading}
            />
          </div>

          {/* 닉네임 */}
          <div>
            <label htmlFor="nickname" className="block text-sm font-medium mb-2 text-gray-700">
              닉네임 <span className="text-red-500">*</span>
            </label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="닉네임을 입력하세요"
              required
              disabled={loading}
            />
          </div>

          {/* 자기소개 */}
          <div>
            <label htmlFor="bio" className="block text-sm font-medium mb-2 text-gray-700">
              자기소개 <span className="text-gray-500 text-xs">(선택, 200자 이내)</span>
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              maxLength={200}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="자신을 소개해주세요"
              disabled={loading}
            />
            <div className="text-right text-xs text-gray-500 mt-1">
              {bio.length} / 200
            </div>
          </div>

          {/* 회원가입 버튼 */}
          <Button 
            type="submit" 
            variant="default" 
            className="w-full h-11 text-base"
            disabled={loading}
          >
            {loading ? '처리 중...' : '회원가입'}
          </Button>
        </form>

        {/* 로그인 링크 */}
        <p className="text-center mt-6 text-sm text-gray-600">
          이미 계정이 있으신가요?{' '}
          <Link 
            to="/login" 
            className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
          >
            로그인
          </Link>
        </p>
      </div>
    </div>
  )
}
