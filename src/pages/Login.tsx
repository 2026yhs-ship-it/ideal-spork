import { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/button'
import { toast } from 'sonner'

export const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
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

      if (!password.trim()) {
        toast.error('비밀번호를 입력해주세요')
        setLoading(false)
        return
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      })

      if (error) {
        console.error('로그인 오류:', error)
        
        // 구체적인 에러 메시지 표시
        if (error.message.includes('Invalid login credentials')) {
          toast.error('이메일 또는 비밀번호가 올바르지 않습니다. 다시 확인해주세요.')
        } else if (error.message.includes('Email not confirmed') || 
                   error.message.includes('email_not_confirmed')) {
          toast.error('이메일 인증이 필요합니다. 이메일을 확인해주세요.', {
            action: {
              label: '재전송',
              onClick: async () => {
                try {
                  const { error: resendError } = await supabase.auth.resend({
                    type: 'signup',
                    email: email.trim()
                  })
                  if (resendError) {
                    toast.error('이메일 재전송에 실패했습니다')
                  } else {
                    toast.success('인증 이메일을 재전송했습니다')
                  }
                } catch (err) {
                  console.error('이메일 재전송 오류:', err)
                }
              }
            }
          })
        } else {
          toast.error(`로그인 실패: ${error.message}`)
        }
        setLoading(false)
        return
      }

      if (!data.user) {
        toast.error('로그인에 실패했습니다')
        setLoading(false)
        return
      }

      // 로그인 상태 유지 설정 저장
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true')
      } else {
        localStorage.setItem('rememberMe', 'false')
        // 로그인 상태 유지를 원하지 않는 경우, sessionStorage 플래그 설정
        sessionStorage.setItem('sessionLogin', 'true')
      }

      toast.success('로그인 성공!')
      
      // 원래 가려던 페이지로 이동, 없으면 홈으로 이동
      const from = (location.state as any)?.from || '/'
      setTimeout(() => {
        navigate(from, { replace: true })
      }, 500)
    } catch (error: any) {
      console.error('로그인 예외:', error)
      toast.error(`로그인 중 오류가 발생했습니다: ${error?.message || '알 수 없는 오류'}`)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-center mb-8">로그인</h1>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-2 text-gray-700">
              이메일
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
          
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-2 text-gray-700">
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="••••••••"
              required
              disabled={loading}
            />
          </div>

          {/* 로그인 상태 유지 체크박스 */}
          <div className="flex items-center">
            <input
              id="rememberMe"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-700">
              로그인 상태 유지
            </label>
          </div>
          
          <Button 
            type="submit" 
            variant="default" 
            className="w-full h-11 text-base"
            disabled={loading}
          >
            {loading ? '로그인 중...' : '로그인'}
          </Button>
        </form>
        
        <div className="text-center mt-6 space-y-2">
          <p className="text-sm text-gray-600">
            계정이 없으신가요?{' '}
            <Link 
              to="/signup" 
              className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
            >
              회원가입
            </Link>
          </p>
          <p className="text-sm">
            <button
              type="button"
              onClick={async () => {
                if (!email.trim()) {
                  toast.error('이메일을 입력해주세요')
                  return
                }
                try {
                  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                    redirectTo: `${window.location.origin}/reset-password`
                  })
                  if (error) {
                    toast.error('비밀번호 재설정 이메일 전송에 실패했습니다')
                  } else {
                    toast.success('비밀번호 재설정 링크를 이메일로 보냈습니다')
                  }
                } catch (err) {
                  console.error('비밀번호 재설정 오류:', err)
                  toast.error('비밀번호 재설정 요청에 실패했습니다')
                }
              }}
              className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
            >
              비밀번호를 잊으셨나요?
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
