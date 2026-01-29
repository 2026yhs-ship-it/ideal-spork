import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { highlightText } from '../utils/highlightText.tsx'

interface PostResult {
  id: string
  title: string
  content: string
  created_at: string
  likes_count: number
  comments_count: number
  views_count: number
  is_public: boolean
  profiles: {
    nickname: string
    avatar_url?: string
  }
}

interface UserResult {
  id: string
  nickname: string
  bio?: string
  avatar_url?: string
  email_public: boolean
}

export const Search = () => {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  
  const [posts, setPosts] = useState<PostResult[]>([])
  const [users, setUsers] = useState<UserResult[]>([])
  const [loading, setLoading] = useState(false)
  const [postsLoading, setPostsLoading] = useState(false)
  const [usersLoading, setUsersLoading] = useState(false)

  useEffect(() => {
    if (query.trim()) {
      performSearch(query)
    } else {
      setPosts([])
      setUsers([])
    }
  }, [query])

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return

    setLoading(true)
    setPostsLoading(true)
    setUsersLoading(true)

    try {
      // 글 검색 (제목 또는 내용에 검색어 포함)
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select(`
          id,
          title,
          content,
          created_at,
          likes_count,
          comments_count,
          views_count,
          is_public,
          profiles:author_id (
            nickname,
            avatar_url
          )
        `)
        .or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`)
        .eq('is_public', true) // 공개 글만 검색
        .order('created_at', { ascending: false })
        .limit(50)

      if (postsError) {
        console.error('글 검색 오류:', postsError)
      } else {
        setPosts(postsData || [])
      }

      // 작성자 검색 (닉네임에 검색어 포함)
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('id, nickname, bio, avatar_url, email_public')
        .ilike('nickname', `%${searchQuery}%`)
        .limit(20)

      if (usersError) {
        console.error('작성자 검색 오류:', usersError)
      } else {
        setUsers(usersData || [])
      }
    } catch (error) {
      console.error('검색 오류:', error)
    } finally {
      setLoading(false)
      setPostsLoading(false)
      setUsersLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (!query.trim()) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg">검색어를 입력해주세요</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 검색 결과 헤더 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          검색 결과: <span className="text-blue-600">"{query}"</span>
        </h1>
        <p className="text-gray-600">
          {loading ? '검색 중...' : `${posts.length}개의 글, ${users.length}명의 작성자`}
        </p>
      </div>

      {/* 글 결과 */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <span>📝</span>
          <span>글 결과</span>
          {postsLoading && <span className="text-sm text-gray-500">(검색 중...)</span>}
        </h2>

        {posts.length === 0 && !postsLoading ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <p className="text-gray-600">검색 결과가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/post/${post.id}`}
                className="block bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  {/* 작성자 프로필 */}
                  <div className="flex-shrink-0">
                    {post.profiles?.avatar_url ? (
                      <img
                        src={post.profiles.avatar_url}
                        alt={post.profiles.nickname}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                        <span className="text-lg font-medium text-white">
                          {post.profiles?.nickname?.[0]?.toUpperCase() || 'A'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 글 내용 */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2 text-gray-900 line-clamp-2">
                      {highlightText(post.title, query)}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {highlightText(post.content, query)}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>{post.profiles?.nickname || '익명'}</span>
                      <span>•</span>
                      <span>{formatDate(post.created_at)}</span>
                      <span>•</span>
                      <span>👁 {post.views_count || 0}</span>
                      <span>❤️ {post.likes_count || 0}</span>
                      <span>💬 {post.comments_count || 0}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 작성자 결과 */}
      <div>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <span>👤</span>
          <span>작성자 결과</span>
          {usersLoading && <span className="text-sm text-gray-500">(검색 중...)</span>}
        </h2>

        {users.length === 0 && !usersLoading ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <p className="text-gray-600">검색 결과가 없습니다</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <Link
                key={user.id}
                to={`/user/${user.id}`}
                className="block bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow text-center"
              >
                {/* 프로필 사진 */}
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.nickname}
                    className="w-20 h-20 rounded-full object-cover mx-auto mb-4"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-white">
                      {user.nickname[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}

                {/* 닉네임 */}
                <h3 className="text-lg font-semibold mb-2 text-gray-900">
                  {highlightText(user.nickname, query)}
                </h3>

                {/* 자기소개 */}
                {user.bio && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                    {user.bio}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
