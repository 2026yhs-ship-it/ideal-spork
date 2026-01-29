import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/button'
import { ProfileImageUpload } from '../components/ProfileImageUpload'
import { ProfileEditModal } from '../components/ProfileEditModal'
import { toast } from 'sonner'

interface Post {
  id: string
  title: string
  content: string
  is_public: boolean
  created_at: string
  tags: string[]
  likes_count?: number
  comments_count?: number
  views_count?: number
}

type SortOption = 'latest' | 'popular' | 'views'
type FilterOption = 'all' | 'public' | 'private'

const MyPosts = ({ userId }: { userId: string }) => {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('latest')
  const [filterBy, setFilterBy] = useState<FilterOption>('all')
  const [hoveredPostId, setHoveredPostId] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetchMyPosts()
  }, [userId, sortBy, filterBy])

  const fetchMyPosts = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('posts')
        .select('id, title, content, is_public, created_at, tags, likes_count, comments_count, views_count')
        .eq('author_id', userId)

      // 필터 적용
      if (filterBy === 'public') {
        query = query.eq('is_public', true)
      } else if (filterBy === 'private') {
        query = query.eq('is_public', false)
      }

      // 정렬 적용
      if (sortBy === 'latest') {
        query = query.order('created_at', { ascending: false })
      } else if (sortBy === 'popular') {
        query = query.order('likes_count', { ascending: false })
          .order('comments_count', { ascending: false })
      } else if (sortBy === 'views') {
        query = query.order('views_count', { ascending: false })
      }

      const { data, error } = await query

      if (error) throw error

      setPosts(data || [])
    } catch (error) {
      console.error('게시글 가져오기 오류:', error)
      toast.error('게시글을 불러오는데 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (postId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!window.confirm('정말 삭제하시겠습니까?')) return

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)

      if (error) throw error

      toast.success('게시글이 삭제되었습니다')
      fetchMyPosts()
    } catch (error) {
      console.error('게시글 삭제 오류:', error)
      toast.error('게시글 삭제에 실패했습니다')
    }
  }

  const handleEdit = (postId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigate(`/edit/${postId}`)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">로딩 중...</p>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">
          {filterBy === 'all' ? '작성한 글이 없습니다.' : 
           filterBy === 'public' ? '공개 글이 없습니다.' : '비공개 글이 없습니다.'}
        </p>
        <Link to="/write">
          <Button variant="default">첫 글 작성하기</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 정렬 및 필터 옵션 */}
      <div className="flex flex-wrap gap-3 mb-4">
        {/* 정렬 */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">정렬:</span>
          <button
            onClick={() => setSortBy('latest')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              sortBy === 'latest'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            최신순
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              sortBy === 'popular'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            인기순
          </button>
          <button
            onClick={() => setSortBy('views')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              sortBy === 'views'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            조회수 순
          </button>
        </div>

        {/* 필터 */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">필터:</span>
          <button
            onClick={() => setFilterBy('all')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              filterBy === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            전체 글
          </button>
          <button
            onClick={() => setFilterBy('public')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              filterBy === 'public'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            공개 글
          </button>
          <button
            onClick={() => setFilterBy('private')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              filterBy === 'private'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            비공개 글
          </button>
        </div>
      </div>

      {/* 게시글 카드 목록 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="relative bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-all duration-200 cursor-pointer group"
            onMouseEnter={() => setHoveredPostId(post.id)}
            onMouseLeave={() => setHoveredPostId(null)}
            onClick={() => navigate(`/post/${post.id}`)}
          >
            {/* 호버 시 수정/삭제 버튼 */}
            {hoveredPostId === post.id && (
              <div className="absolute top-2 right-2 flex gap-2 z-10">
                <button
                  onClick={(e) => handleEdit(post.id, e)}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                >
                  수정
                </button>
                <button
                  onClick={(e) => handleDelete(post.id, e)}
                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
                >
                  삭제
                </button>
              </div>
            )}

            {/* 제목 */}
            <h3 className="text-lg font-semibold mb-2 line-clamp-2 text-gray-900 pr-20">
              {post.title}
            </h3>

            {/* 공개/비공개 표시 */}
            <div className="flex items-center justify-between mb-3">
              <span
                className={`px-2 py-1 text-xs rounded ${
                  post.is_public
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                {post.is_public ? '공개' : '비공개'}
              </span>
            </div>

            {/* 통계 정보 */}
            <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
              <span>👁 {post.views_count || 0}</span>
              <span>❤️ {post.likes_count || 0}</span>
              <span>💬 {post.comments_count || 0}</span>
            </div>

            {/* 작성 날짜 */}
            <p className="text-xs text-gray-500">
              {formatDate(post.created_at)}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

const LikedPosts = ({ userId }: { userId: string }) => {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLikedPosts()
  }, [userId])

  const fetchLikedPosts = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('post_likes')
        .select(`
          post_id,
          posts:post_id (
            id,
            title,
            content,
            is_public,
            created_at,
            tags,
            likes_count,
            comments_count,
            views_count,
            profiles:author_id (
              nickname,
              avatar_url
            )
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error

      const likedPosts = (data || [])
        .map((like: any) => like.posts)
        .filter((post: any) => post !== null)

      setPosts(likedPosts)
    } catch (error) {
      console.error('좋아요한 글 가져오기 오류:', error)
      toast.error('좋아요한 글을 불러오는데 실패했습니다')
    } finally {
      setLoading(false)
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

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">로딩 중...</p>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">좋아요한 글이 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post: any) => (
        <Link
          key={post.id}
          to={`/post/${post.id}`}
          className="block bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-all duration-200"
        >
          <h3 className="text-lg font-semibold mb-2 line-clamp-2 text-gray-900">
            {post.title}
          </h3>
          <div className="flex items-center gap-2 mb-3">
            {post.profiles?.avatar_url ? (
              <img
                src={post.profiles.avatar_url}
                alt={post.profiles.nickname}
                className="w-6 h-6 rounded-full"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                <span className="text-xs text-white">
                  {post.profiles?.nickname?.[0]?.toUpperCase() || 'A'}
                </span>
              </div>
            )}
            <span className="text-sm text-gray-600">
              {post.profiles?.nickname || '익명'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
            <span>👁 {post.views_count || 0}</span>
            <span>❤️ {post.likes_count || 0}</span>
            <span>💬 {post.comments_count || 0}</span>
          </div>
          <p className="text-xs text-gray-500">
            {formatDate(post.created_at)}
          </p>
        </Link>
      ))}
    </div>
  )
}

export const MyPage = () => {
  const { user, profile: contextProfile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [postsCount, setPostsCount] = useState(0)
  const [loadingPostsCount, setLoadingPostsCount] = useState(true)
  const [activeTab, setActiveTab] = useState<'posts' | 'liked'>('posts')
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }

    // 작성한 글 수 가져오기
    fetchPostsCount()
  }, [user, navigate])

  const fetchPostsCount = async () => {
    if (!user) return

    try {
      const { count, error } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('author_id', user.id)

      if (error) throw error
      setPostsCount(count || 0)
    } catch (error) {
      console.error('글 수 가져오기 오류:', error)
    } finally {
      setLoadingPostsCount(false)
    }
  }

  const handleAvatarUpload = async (url: string) => {
    if (!user) return

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('id', user.id)

      if (error) throw error

      await refreshProfile()
    } catch (error) {
      console.error('프로필 사진 업데이트 오류:', error)
      toast.error('프로필 사진 업데이트에 실패했습니다')
    }
  }

  const handleProfileUpdateSuccess = async () => {
    await refreshProfile()
    fetchPostsCount()
  }

  if (!user || !contextProfile) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">로딩 중...</div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 상단 프로필 영역 */}
      <div className="bg-white rounded-lg shadow-sm p-8 mb-6">
        <div className="flex flex-col items-center mb-8">
          {/* 프로필 사진 */}
          <div className="mb-6">
            <ProfileImageUpload
              currentImageUrl={contextProfile.avatar_url}
              userId={user.id}
              onUploadComplete={handleAvatarUpload}
              size={140}
            />
          </div>

          {/* 내 정보 */}
          <div className="text-center space-y-2 mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {contextProfile.nickname}
            </h2>
            <p className="text-gray-600">{user.email}</p>
            <p className="text-gray-700 max-w-md">
              {contextProfile.bio || '한 줄 소개를 작성해주세요'}
            </p>
            <p className="text-sm text-gray-500">
              가입일: {formatDate(contextProfile.created_at)}
            </p>
          </div>

          {/* 통계 정보 */}
          <div className="w-full max-w-md mb-6">
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-blue-600 mb-1">
                {loadingPostsCount ? '...' : postsCount}
              </div>
              <div className="text-sm text-gray-600">작성한 글 수</div>
            </div>
          </div>

          {/* 프로필 편집 버튼 */}
          <Button
            variant="default"
            onClick={() => setIsEditModalOpen(true)}
            className="px-6"
          >
            프로필 편집
          </Button>
        </div>
      </div>

      {/* 탭 메뉴 */}
      <div className="bg-white rounded-lg shadow-sm">
        {/* 탭 헤더 */}
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                activeTab === 'posts'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              작성한 글
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                activeTab === 'liked'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              좋아요한 글
            </button>
          </div>
        </div>

        {/* 탭 내용 */}
        <div className="p-6">
          {activeTab === 'posts' ? (
            <MyPosts userId={user.id} />
          ) : (
            <LikedPosts userId={user.id} />
          )}
        </div>
      </div>

      {/* 프로필 편집 모달 */}
      {contextProfile && (
        <ProfileEditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          userId={user.id}
          currentNickname={contextProfile.nickname}
          currentBio={contextProfile.bio || null}
          currentAvatarUrl={contextProfile.avatar_url || null}
          currentEmailPublic={contextProfile.email_public || false}
          onSuccess={handleProfileUpdateSuccess}
        />
      )}
    </div>
  )
}
