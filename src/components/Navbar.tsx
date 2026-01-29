import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from './ui/button'
import { SearchBar } from './SearchBar'

export const Navbar = () => {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('rememberMe')
    sessionStorage.removeItem('sessionLogin')
    navigate('/')
  }

  return (
    <nav className="border-b bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* 로고 */}
          <Link to="/" className="text-2xl font-bold text-gray-900 flex-shrink-0">
            myblog
          </Link>

          {/* 검색창 */}
          <div className="flex-1 max-w-md mx-4">
            <SearchBar />
          </div>

          {/* 네비게이션 버튼 */}
          <div className="flex items-center gap-4 flex-shrink-0">
            {user ? (
              <>
                <Link to="/write">
                  <Button variant="default">글쓰기</Button>
                </Link>
                <Link to="/mypage">
                  <div className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    {profile?.avatar_url ? (
                      <img 
                        src={profile.avatar_url} 
                        alt={profile.nickname}
                        className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center border-2 border-gray-200">
                        <span className="text-sm font-medium text-white">
                          {profile?.nickname?.[0]?.toUpperCase() || user.email?.[0].toUpperCase()}
                        </span>
                      </div>
                    )}
                    <span className="text-sm font-medium text-gray-700">
                      {profile?.nickname || user.email}
                    </span>
                  </div>
                </Link>
                <Button variant="outline" onClick={handleLogout}>
                  로그아웃
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline">로그인</Button>
                </Link>
                <Link to="/signup">
                  <Button variant="default">회원가입</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
