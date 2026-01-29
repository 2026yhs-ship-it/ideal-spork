import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/button'
import { Modal } from '../components/ui/modal'
import { CommentSection } from '../components/CommentSection'
import { toast } from 'sonner'

interface Post {
  id: string
  title: string
  content: string
  slug: string
  tags: string[]
  is_public: boolean
  created_at: string
  author_id: string
  likes_count: number
  profiles: {
    nickname: string
    avatar_url?: string
  }
}

export const Detail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [likesCount, setLikesCount] = useState(0)
  const [isLiked, setIsLiked] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isLiking, setIsLiking] = useState(false)

  const fetchPost = useCallback(async () => {
    if (!id) {
      toast.error('게시글 ID가 없습니다')
      navigate('/')
      return
    }

    // id 유효성 검사 (UUID 형식인지 확인)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      console.error('잘못된 게시글 ID 형식:', id)
      toast.error('잘못된 게시글 주소입니다')
      navigate('/')
      return
    }

    setLoading(true)
    try {
      // 먼저 간단한 쿼리로 테스트
      const { data, error } = await supabase
        .from('posts')
        .select(`
          id,
          title,
          content,
          slug,
          tags,
          is_public,
          created_at,
          author_id,
          likes_count,
          comments_count,
          views_count,
          thumbnail_url,
          profiles:author_id (
            nickname,
            avatar_url
          )
        `)
        .eq('id', id)
        .maybeSingle()

      if (error) {
        // RLS 오류나 데이터 없음 오류는 조용히 처리
        if (error.code === '42501' || error.code === 'PGRST116') {
          toast.error('게시글을 찾을 수 없습니다')
          navigate('/')
          return
        }
        // 400 오류 등 다른 오류는 상세 정보 로깅
        console.error('게시글 가져오기 오류:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          postId: id,
          errorObject: error
        })
        toast.error('게시글을 불러올 수 없습니다')
        navigate('/')
        return
      }

      if (!data) {
        toast.error('게시글을 찾을 수 없습니다')
        navigate('/')
        return
      }

      // 비공개 게시글인데 작성자가 아니면 접근 불가
      // user는 최신 값을 참조하도록 클로저 사용
      const currentUser = user
      if (!data.is_public && (!currentUser || currentUser.id !== data.author_id)) {
        toast.error('접근 권한이 없습니다')
        navigate('/')
        return
      }

      setPost(data)
      setLikesCount(data.likes_count || 0)

      // 사용자가 좋아요를 눌렀는지 확인 (별도 useEffect에서 처리)
    } catch (error: any) {
      console.error('게시글 가져오기 예외 오류:', error)
      toast.error('게시글을 불러올 수 없습니다')
      navigate('/')
    } finally {
      setLoading(false)
    }
  }, [id, navigate, user]) // user를 의존성에 포함하되, useEffect에서 id만 감시

  useEffect(() => {
    // id가 없으면 홈으로 리다이렉트
    if (!id) {
      toast.error('잘못된 게시글 주소입니다')
      navigate('/')
      return
    }

    // id가 변경될 때만 fetchPost 호출 (user 변경은 무시)
    fetchPost()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // user 변경 시에만 좋아요 상태 확인
  useEffect(() => {
    if (post && user) {
      checkUserLike(post.id, user.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, post])

  const checkUserLike = async (postId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .from('post_likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle()

      if (error) {
        if (error.code !== 'PGRST116' && error.code !== '42501') {
          console.error('좋아요 확인 오류:', error)
        }
        setIsLiked(false)
        return
      }

      setIsLiked(!!data)
    } catch (error) {
      console.error('좋아요 확인 오류:', error)
      setIsLiked(false)
    }
  }

  const handleLike = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다')
      navigate('/login')
      return
    }

    if (!post || isLiking) return

    setIsLiking(true)
    try {
      if (isLiked) {
        // 좋아요 취소
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id)

        if (error) throw error

        setLikesCount(Math.max(0, likesCount - 1))
        setIsLiked(false)
        toast.success('좋아요를 취소했습니다')
      } else {
        // 좋아요 추가
        const { error } = await supabase
          .from('post_likes')
          .insert({
            post_id: post.id,
            user_id: user.id
          })

        if (error) {
          // 이미 좋아요를 눌렀을 수 있음
          if (error.code === '23505') {
            setIsLiked(true)
            setLikesCount(likesCount + 1)
          } else {
            throw error
          }
        } else {
          setLikesCount(likesCount + 1)
          setIsLiked(true)
          toast.success('좋아요를 눌렀습니다')
        }
      }
    } catch (error: any) {
      console.error('좋아요 오류:', error)
      toast.error('좋아요 처리에 실패했습니다')
    } finally {
      setIsLiking(false)
    }
  }

  const handleShare = async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      toast.success('주소가 복사되었습니다')
    } catch (error) {
      // 폴백: 텍스트 영역에 복사
      const textArea = document.createElement('textarea')
      textArea.value = url
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      toast.success('주소가 복사되었습니다')
    }
  }

  const handleDelete = async () => {
    if (!post || !user || user.id !== post.author_id) return

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id)

      if (error) throw error

      toast.success('게시글이 삭제되었습니다')
      navigate('/')
    } catch (error) {
      console.error('게시글 삭제 오류:', error)
      toast.error('게시글 삭제에 실패했습니다')
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    const day = date.getDate()
    return `${year}년 ${month}월 ${day}일`
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">로딩 중...</div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <p className="text-gray-600 mb-4">게시글을 찾을 수 없습니다.</p>
          <Button onClick={() => navigate('/')}>홈으로 돌아가기</Button>
        </div>
      </div>
    )
  }

  const isAuthor = user?.id === post.author_id

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <article className="bg-white rounded-lg shadow-sm p-8">
        {/* 헤더 영역 */}
        <div className="mb-8">
          {/* 제목 */}
          <div className="flex items-start justify-between mb-6">
            <h1 className="text-4xl font-bold flex-1">{post.title}</h1>
            {!post.is_public && (
              <span className="ml-4 px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded-full">
                비공개
              </span>
            )}
          </div>

          {/* 작성자 정보 */}
          <div className="flex items-center gap-4 pb-6 border-b">
            <div className="flex items-center gap-3">
              {post.profiles?.avatar_url ? (
                <img
                  src={post.profiles.avatar_url}
                  alt={post.profiles.nickname}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                  <span className="text-lg font-medium text-white">
                    {post.profiles?.nickname?.[0]?.toUpperCase()}
                  </span>
                </div>
              )}
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900">
                  {post.profiles?.nickname || '익명'}
                </span>
                <span className="text-sm text-gray-500">
                  {formatDate(post.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* 태그들 */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-6">
              {post.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 본문 - 에디터 내용 */}
        <div className="prose max-w-none mb-8">
          <div className="text-lg leading-relaxed whitespace-pre-wrap break-words">
            {post.content.split('\n').map((line, index) => (
              <p key={index} className="mb-4">
                {line || '\u00A0'}
              </p>
            ))}
          </div>
        </div>

        {/* 하단 버튼들 */}
        <div className="flex items-center justify-between pt-6 border-t">
          <div className="flex items-center gap-4">
            {/* 좋아요 버튼 */}
            <button
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                isLiked
                  ? 'text-red-600 hover:text-red-700'
                  : 'text-gray-600 hover:text-gray-700'
              } ${isLiking ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {/* 하트 아이콘 */}
              {isLiked ? (
                // 빨간 하트 (채워진 하트)
                <svg
                  className="w-6 h-6 fill-red-600 transition-transform hover:scale-110"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              ) : (
                // 빈 하트 (아웃라인 하트)
                <svg
                  className="w-6 h-6 stroke-gray-600 fill-none transition-transform hover:scale-110"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              )}
              {/* 좋아요 수 표시 */}
              <span className="font-medium text-sm">
                {likesCount > 0 ? `${likesCount}명이 좋아합니다` : '좋아요'}
              </span>
            </button>

            {/* 공유 버튼 */}
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                />
              </svg>
              <span className="font-medium">공유</span>
            </button>
          </div>

          {/* 작성자 액션 버튼 */}
          {isAuthor && (
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(`/edit/${post.id}`)}
              >
                수정
              </Button>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteModal(true)}
              >
                삭제
              </Button>
            </div>
          )}
        </div>
      </article>

      {/* 댓글 섹션 */}
      {post && <CommentSection postId={post.id} />}

      {/* 목록으로 돌아가기 */}
      <div className="mt-8 text-center">
        <Link
          to="/"
          className="inline-block text-blue-600 hover:text-blue-700 hover:underline"
        >
          ← 목록으로 돌아가기
        </Link>
      </div>

      {/* 삭제 확인 모달 */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="게시글 삭제"
        message="정말 삭제하시겠습니까? 삭제된 게시글은 복구할 수 없습니다."
        confirmText="삭제"
        cancelText="취소"
        onConfirm={handleDelete}
        variant="destructive"
      />
    </div>
  )
}
