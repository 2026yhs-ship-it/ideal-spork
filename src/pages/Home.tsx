import { useEffect, useState, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface Post {
  id: string
  title: string
  content: string
  slug: string
  tags: string[] | null
  is_public: boolean
  created_at: string
  author_id: string
  thumbnail_url: string | null
  likes_count: number
  comments_count: number
  views_count: number
  profiles: {
    nickname: string
    email: string
  }
}

type SortOption = 'latest' | 'popular'

const POSTS_PER_PAGE = 12

// 그라데이션 색상 배열
const gradients = [
  'from-blue-400 via-purple-500 to-pink-500',
  'from-green-400 via-blue-500 to-purple-500',
  'from-yellow-400 via-orange-500 to-red-500',
  'from-pink-400 via-red-500 to-orange-500',
  'from-cyan-400 via-blue-500 to-indigo-500',
  'from-purple-400 via-pink-500 to-red-500',
]

const getGradient = (index: number) => {
  return gradients[index % gradients.length]
}

// 스켈레톤 카드 컴포넌트
const SkeletonCard = () => (
  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm animate-pulse">
    <div className="h-48 bg-gray-200"></div>
    <div className="p-6">
      <div className="h-6 bg-gray-200 rounded mb-3"></div>
      <div className="h-4 bg-gray-200 rounded mb-2"></div>
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
        <div className="h-4 bg-gray-200 rounded w-24"></div>
      </div>
      <div className="flex gap-4">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
      </div>
    </div>
  </div>
)

export const Home = () => {
  const { user } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('latest')
  const [page, setPage] = useState(0)
  const observerTarget = useRef<HTMLDivElement>(null)

  const fetchPosts = useCallback(async (pageNum: number, reset: boolean = false) => {
    try {
      if (reset) {
        setLoading(true)
      } else {
        setLoadingMore(true)
      }

      let query = supabase
        .from('posts')
        .select(`
          *,
          profiles:author_id (
            nickname,
            email,
            avatar_url
          )
        `)
        .range(pageNum * POSTS_PER_PAGE, (pageNum + 1) * POSTS_PER_PAGE - 1)

      // 로그인한 사용자는 자신의 비공개 글도 볼 수 있음
      if (user) {
        query = query.or(`is_public.eq.true,author_id.eq.${user.id}`)
      } else {
        query = query.eq('is_public', true)
      }

      // 정렬 옵션
      if (sortBy === 'latest') {
        query = query.order('created_at', { ascending: false })
      } else {
        // 인기순: 좋아요 + 댓글 수 합계
        query = query.order('likes_count', { ascending: false })
          .order('comments_count', { ascending: false })
          .order('created_at', { ascending: false })
      }

      const { data, error } = await query

      if (error) {
        // RLS 오류는 조용히 처리
        if (error.code === '42501') {
          console.warn('권한 오류:', error.message)
          if (reset) {
            setPosts([])
          }
        } else {
          throw error
        }
        return
      }

      if (reset) {
        setPosts(data || [])
      } else {
        setPosts(prev => [...prev, ...(data || [])])
      }

      // 더 불러올 데이터가 있는지 확인
      setHasMore((data?.length || 0) === POSTS_PER_PAGE)
    } catch (error) {
      console.error('게시글 가져오기 오류:', error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [user, sortBy])

  // 초기 로드 및 정렬 변경 시
  useEffect(() => {
    setPage(0)
    setHasMore(true)
    fetchPosts(0, true)
  }, [sortBy])

  // 무한 스크롤
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = page + 1
          setPage(nextPage)
          fetchPosts(nextPage, false)
        }
      },
      { threshold: 0.1 }
    )

    if (observerTarget.current) {
      observer.observe(observerTarget.current)
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current)
      }
    }
  }, [hasMore, loadingMore, loading, page, fetchPosts])

  // 내용 미리보기 생성 (HTML 태그 제거)
  const getPreview = (content: string, maxLength: number = 150) => {
    const text = content.replace(/<[^>]*>/g, '').replace(/\n/g, ' ')
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }

  // 작성자 이니셜 생성
  const getInitials = (nickname: string, email: string) => {
    if (nickname) {
      return nickname[0].toUpperCase()
    }
    return email ? email[0].toUpperCase() : 'U'
  }

  if (loading && posts.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold">최근 게시글</h1>
        </div>
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
        <h1 className="text-4xl font-bold">최근 게시글</h1>
        
        {/* 정렬 옵션 */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSortBy('latest')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              sortBy === 'latest'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            최신순
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              sortBy === 'popular'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            인기순
          </button>
        </div>
      </div>

      {/* 게시글 목록 */}
      {posts.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg mb-4">아직 게시글이 없습니다.</p>
          {user && (
            <Link
              to="/write"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              첫 게시글 작성하기
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, index) => (
              <Link
                key={post.id}
                to={`/post/${post.id}`}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-1"
              >
                {/* 대표 이미지 또는 그라데이션 */}
                <div className={`h-48 ${
                  post.thumbnail_url
                    ? 'bg-cover bg-center'
                    : `bg-gradient-to-br ${getGradient(index)}`
                }`}
                style={post.thumbnail_url ? { backgroundImage: `url(${post.thumbnail_url})` } : {}}
                >
                  {!post.thumbnail_url && (
                    <div className="h-full flex items-center justify-center">
                      <span className="text-white text-4xl font-bold opacity-50">
                        {post.title[0]?.toUpperCase() || 'B'}
                      </span>
                    </div>
                  )}
                </div>

                {/* 카드 내용 */}
                <div className="p-6">
                  {/* 제목 */}
                  <h2 className="text-xl font-bold mb-2 line-clamp-2 text-gray-900">
                    {post.title}
                  </h2>

                  {/* 내용 미리보기 */}
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {getPreview(post.content)}
                  </p>

                  {/* 태그 */}
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {post.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                        >
                          #{tag}
                        </span>
                      ))}
                      {post.tags.length > 3 && (
                        <span className="px-2 py-1 text-xs text-gray-500">
                          +{post.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 작성자 정보 */}
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm font-semibold">
                      {getInitials(post.profiles?.nickname || '', post.profiles?.email || '')}
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {post.profiles?.nickname || '익명'}
                    </span>
                    {!post.is_public && user?.id === post.author_id && (
                      <span className="ml-auto px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded">
                        비공개
                      </span>
                    )}
                  </div>

                  {/* 통계 정보 */}
                  <div className="flex items-center gap-4 text-sm text-gray-500 pt-4 border-t">
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                      <span>{post.likes_count}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span>{post.comments_count}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      <span>{post.views_count}</span>
                    </div>
                    <span className="ml-auto">
                      {new Date(post.created_at).toLocaleDateString('ko-KR', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* 무한 스크롤 감지 및 로딩 */}
          {loadingMore && (
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mt-6">
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {/* 무한 스크롤 타겟 */}
          <div ref={observerTarget} className="h-10" />

          {!hasMore && posts.length > 0 && (
            <div className="text-center py-8 text-gray-500">
              모든 게시글을 불러왔습니다.
            </div>
          )}
        </>
      )}
    </div>
  )
}
