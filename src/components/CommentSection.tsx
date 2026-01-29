import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from './ui/button'
import { formatTimeAgo } from '../utils/timeUtils'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

interface Comment {
  id: string
  content: string
  created_at: string
  updated_at: string
  author_id: string
  deleted_at: string | null
  profiles: {
    nickname: string
    email: string
  }
  likes_count?: number
}

interface CommentSectionProps {
  postId: string
}

const COMMENTS_PER_PAGE = 20

export const CommentSection = ({ postId }: CommentSectionProps) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(0)
  const [newComment, setNewComment] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set())
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    fetchComments(0, true)
    if (user) {
      fetchUserLikes()
    }
  }, [postId, user])

  const fetchUserLikes = async () => {
    if (!user) return

    try {
      const { data } = await supabase
        .from('comment_likes')
        .select('comment_id')
        .eq('user_id', user.id)

      if (data) {
        setLikedComments(new Set(data.map(like => like.comment_id)))
      }
    } catch (error) {
      console.error('좋아요 가져오기 오류:', error)
    }
  }

  // 텍스트 영역 자동 크기 조절
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [newComment, editContent])

  const fetchComments = async (pageNum: number, reset: boolean = false) => {
    try {
      if (reset) {
        setLoading(true)
      } else {
        setLoadingMore(true)
      }

      let query = supabase
        .from('comments')
        .select(`
          *,
          profiles:author_id (
            nickname,
            email,
            avatar_url
          )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: false })
        .range(pageNum * COMMENTS_PER_PAGE, (pageNum + 1) * COMMENTS_PER_PAGE - 1)

      // 삭제되지 않은 댓글만 가져오기 (작성자는 자신의 삭제된 댓글도 볼 수 있음)
      // RLS 정책에서 처리되므로 여기서는 모든 댓글을 가져옴
      const { data, error } = await query

      // 좋아요 정보도 함께 가져오기
      if (user && data) {
        const commentIds = data.map(c => c.id)
        const { data: likesData } = await supabase
          .from('comment_likes')
          .select('comment_id')
          .eq('user_id', user.id)
          .in('comment_id', commentIds)

        if (likesData) {
          setLikedComments(prev => {
            const newSet = new Set(prev)
            likesData.forEach(like => newSet.add(like.comment_id))
            return newSet
          })
        }
      }

      if (error) throw error

      if (reset) {
        setComments(data || [])
      } else {
        setComments(prev => [...prev, ...(data || [])])
      }

      setHasMore((data?.length || 0) === COMMENTS_PER_PAGE)
    } catch (error) {
      console.error('댓글 가져오기 오류:', error)
      toast.error('댓글을 불러올 수 없습니다')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  const handleSubmit = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다')
      navigate('/login')
      return
    }

    if (!newComment.trim()) {
      toast.error('댓글 내용을 입력해주세요')
      return
    }

    if (newComment.length > 1000) {
      toast.error('댓글은 최대 1000자까지 작성할 수 있습니다')
      return
    }

    setSubmitting(true)

    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          author_id: user.id,
          content: newComment.trim(),
        })
        .select(`
          *,
          profiles:author_id (
            nickname,
            email,
            avatar_url
          )
        `)
        .single()

      if (error) throw error

      setComments(prev => [data, ...prev])
      setNewComment('')
      toast.success('댓글이 작성되었습니다')
    } catch (error: any) {
      console.error('댓글 작성 오류:', error)
      toast.error('댓글 작성에 실패했습니다')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (comment: Comment) => {
    setEditingId(comment.id)
    setEditContent(comment.content)
  }

  const handleUpdate = async (commentId: string) => {
    // 작성자 확인
    const comment = comments.find(c => c.id === commentId)
    if (!comment || comment.author_id !== user?.id) {
      toast.error('권한이 없습니다')
      return
    }

    if (!editContent.trim()) {
      toast.error('댓글 내용을 입력해주세요')
      return
    }

    if (editContent.length > 1000) {
      toast.error('댓글은 최대 1000자까지 작성할 수 있습니다')
      return
    }

    try {
      const { error } = await supabase
        .from('comments')
        .update({
          content: editContent.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', commentId)
        .eq('author_id', user.id) // 작성자만 수정 가능하도록 추가 확인

      if (error) {
        if (error.code === '42501') {
          toast.error('권한이 없습니다')
        } else {
          throw error
        }
        return
      }

      setComments(prev =>
        prev.map(comment =>
          comment.id === commentId
            ? { ...comment, content: editContent.trim(), updated_at: new Date().toISOString() }
            : comment
        )
      )

      setEditingId(null)
      setEditContent('')
      toast.success('댓글이 수정되었습니다')
    } catch (error: any) {
      console.error('댓글 수정 오류:', error)
      toast.error('댓글 수정에 실패했습니다')
    }
  }

  const handleDelete = async (commentId: string) => {
    // 작성자 확인
    const comment = comments.find(c => c.id === commentId)
    if (!comment || comment.author_id !== user?.id) {
      toast.error('권한이 없습니다')
      return
    }

    if (!window.confirm('정말 삭제하시겠습니까?')) {
      return
    }

    try {
      // Soft delete: deleted_at에 현재 시간 설정
      const { error } = await supabase
        .from('comments')
        .update({
          deleted_at: new Date().toISOString(),
        })
        .eq('id', commentId)
        .eq('author_id', user.id) // 작성자만 삭제 가능하도록 추가 확인

      if (error) {
        if (error.code === '42501') {
          toast.error('권한이 없습니다')
        } else {
          throw error
        }
        return
      }

      // 댓글 목록에서 제거하지 않고 deleted_at만 업데이트
      setComments(prev =>
        prev.map(comment =>
          comment.id === commentId
            ? { ...comment, deleted_at: new Date().toISOString() }
            : comment
        )
      )

      toast.success('댓글이 삭제되었습니다')
    } catch (error: any) {
      console.error('댓글 삭제 오류:', error)
      toast.error('댓글 삭제에 실패했습니다')
    }
  }

  const handleLike = async (commentId: string) => {
    if (!user) {
      toast.error('로그인이 필요합니다')
      navigate('/login')
      return
    }

    const isLiked = likedComments.has(commentId)

    try {
      if (isLiked) {
        // 좋아요 취소
        const { error } = await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', user.id)

        if (error) throw error

        setLikedComments(prev => {
          const newSet = new Set(prev)
          newSet.delete(commentId)
          return newSet
        })

        setComments(prev =>
          prev.map(comment =>
            comment.id === commentId
              ? { ...comment, likes_count: (comment.likes_count || 0) - 1 }
              : comment
          )
        )
      } else {
        // 좋아요 추가
        const { error } = await supabase
          .from('comment_likes')
          .insert({
            comment_id: commentId,
            user_id: user.id,
          })

        if (error) throw error

        setLikedComments(prev => new Set(prev).add(commentId))

        setComments(prev =>
          prev.map(comment =>
            comment.id === commentId
              ? { ...comment, likes_count: (comment.likes_count || 0) + 1 }
              : comment
          )
        )
      }
    } catch (error: any) {
      console.error('좋아요 오류:', error)
      toast.error('좋아요 처리에 실패했습니다')
    }
  }

  const handleLoadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchComments(nextPage, false)
  }

  const getInitials = (nickname: string, email: string) => {
    if (nickname) {
      return nickname[0].toUpperCase()
    }
    return email ? email[0].toUpperCase() : 'U'
  }

  if (loading) {
    return (
      <div className="mt-8 bg-white rounded-lg shadow-sm p-8">
        <div className="text-center text-gray-500">댓글을 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="mt-8 bg-white rounded-lg shadow-sm p-8">
      <h2 className="text-2xl font-bold mb-6">댓글 {comments.length}</h2>

      {/* 댓글 입력창 */}
      {!user ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-8">
          <p className="text-gray-600 mb-4">댓글을 쓰려면 로그인하세요</p>
          <Button onClick={() => navigate('/login')}>로그인</Button>
        </div>
      ) : (
        <div className="mb-8">
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-semibold">
                {getInitials(user.email || '', user.email || '')}
              </span>
            </div>
            <div className="flex-1">
              <textarea
                ref={textareaRef}
                value={newComment}
                onChange={(e) => {
                  if (e.target.value.length <= 1000) {
                    setNewComment(e.target.value)
                  }
                }}
                placeholder="댓글을 입력하세요..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none min-h-[100px]"
                rows={3}
                disabled={submitting}
              />
              <div className="flex items-center justify-between mt-2">
                <span className="text-sm text-gray-500">
                  {newComment.length} / 1000
                </span>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !newComment.trim()}
                  size="sm"
                >
                  {submitting ? '작성 중...' : '댓글 작성'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 댓글 목록 */}
      {comments.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          아직 댓글이 없습니다. 첫 댓글을 작성해보세요!
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {comments.map((comment) => {
              const isAuthor = user?.id === comment.author_id
              const isEditing = editingId === comment.id
              const isDeleted = comment.deleted_at !== null

              return (
                <div key={comment.id} className="border-b border-gray-200 pb-6 last:border-0">
                  <div className="flex gap-3">
                    {/* 프로필 사진 */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isDeleted 
                        ? 'bg-gray-300' 
                        : 'bg-gradient-to-br from-blue-400 to-purple-500'
                    }`}>
                      <span className={`font-semibold text-sm ${
                        isDeleted ? 'text-gray-500' : 'text-white'
                      }`}>
                        {getInitials(comment.profiles?.nickname || '', comment.profiles?.email || '')}
                      </span>
                    </div>

                    <div className="flex-1">
                      {/* 작성자 정보 */}
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`font-semibold ${
                          isDeleted ? 'text-gray-400' : 'text-gray-900'
                        }`}>
                          {comment.profiles?.nickname || '익명'}
                        </span>
                        <span className="text-sm text-gray-500">
                          {formatTimeAgo(comment.created_at)}
                        </span>
                        {comment.updated_at !== comment.created_at && !isDeleted && (
                          <span className="text-xs text-gray-400">(수정됨)</span>
                        )}
                      </div>

                      {/* 댓글 내용 */}
                      {isDeleted ? (
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-3">
                          <p className="text-gray-400 italic text-sm">
                            삭제된 댓글입니다
                          </p>
                        </div>
                      ) : isEditing ? (
                        <div>
                          <textarea
                            value={editContent}
                            onChange={(e) => {
                              if (e.target.value.length <= 1000) {
                                setEditContent(e.target.value)
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-2"
                            rows={3}
                            autoFocus
                          />
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">
                              {editContent.length} / 1000
                            </span>
                            <Button
                              size="sm"
                              onClick={() => handleUpdate(comment.id)}
                              disabled={!editContent.trim()}
                            >
                              저장
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingId(null)
                                setEditContent('')
                              }}
                            >
                              취소
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-gray-700 whitespace-pre-wrap break-words mb-3">
                          {comment.content}
                        </p>
                      )}

                      {/* 액션 버튼 */}
                      {!isEditing && !isDeleted && (
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => handleLike(comment.id)}
                            className={`flex items-center gap-1 text-sm transition-colors ${
                              likedComments.has(comment.id)
                                ? 'text-red-600 hover:text-red-700'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            <svg
                              className="w-4 h-4"
                              fill={likedComments.has(comment.id) ? 'currentColor' : 'none'}
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                            </svg>
                            <span>{comment.likes_count || 0}</span>
                          </button>
                          <button
                            className="text-sm text-gray-600 hover:text-gray-900"
                            disabled
                          >
                            답글
                          </button>
                          {/* 본인 댓글만 수정/삭제 버튼 표시 */}
                          {isAuthor && (
                            <>
                              <button
                                onClick={() => handleEdit(comment)}
                                className="text-sm text-blue-600 hover:text-blue-700"
                              >
                                수정
                              </button>
                              <button
                                onClick={() => handleDelete(comment.id)}
                                className="text-sm text-red-600 hover:text-red-700"
                              >
                                삭제
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 더보기 버튼 */}
          {hasMore && (
            <div className="mt-6 text-center">
              <Button
                variant="outline"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? '로딩 중...' : '댓글 더보기'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
