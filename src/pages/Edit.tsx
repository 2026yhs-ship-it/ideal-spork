import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/button'
import { toast } from 'sonner'

export const Edit = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [slug, setSlug] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)

  // 게시글 데이터 불러오기
  useEffect(() => {
    if (!id || !user) {
      if (!user) {
        navigate('/login')
      }
      return
    }

    fetchPost()
  }, [id, user])

  const fetchPost = async () => {
    try {
      const { data: post, error } = await supabase
        .from('posts')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        console.error('게시글 가져오기 오류:', error)
        toast.error('게시글을 불러올 수 없습니다')
        navigate('/')
        return
      }

      // 작성자 확인
      if (!user || post.author_id !== user.id) {
        toast.error('권한이 없습니다')
        setHasPermission(false)
        setTimeout(() => {
          navigate('/')
        }, 2000)
        return
      }

      // 기존 데이터 채우기
      setTitle(post.title || '')
      setContent(post.content || '')
      setTags(post.tags ? post.tags.join(', ') : '')
      setIsPublic(post.is_public ?? true)
      setSlug(post.slug || '')
      setHasPermission(true)
    } catch (error: any) {
      console.error('게시글 가져오기 오류:', error)
      toast.error('게시글을 불러올 수 없습니다')
      navigate('/')
    } finally {
      setFetching(false)
    }
  }

  // 제목 기반 슬러그 자동 생성 (수정 시에는 기존 슬러그 유지)
  useEffect(() => {
    if (title && !slug) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^가-힣a-z0-9\s-]/g, '') // 특수문자 제거
        .replace(/\s+/g, '-') // 공백을 하이픈으로
        .replace(/-+/g, '-') // 연속된 하이픈 제거
        .trim()
        .substring(0, 50) // 최대 50자
      setSlug(generatedSlug || `post-${Date.now()}`)
    }
  }, [title, slug])

  // 태그 개수 제한 (최대 5개)
  const handleTagsChange = (value: string) => {
    const tagArray = value
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .slice(0, 5)
    
    if (tagArray.length <= 5) {
      setTags(value)
    } else {
      toast.warning('태그는 최대 5개까지 입력할 수 있습니다')
      setTags(tagArray.slice(0, 5).join(', '))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!id || !user) {
      toast.error('권한이 없습니다')
      return
    }

    if (!title.trim()) {
      toast.error('제목을 입력해주세요')
      return
    }
    
    if (!content.trim()) {
      toast.error('내용을 입력해주세요')
      return
    }

    setLoading(true)

    try {
      // 작성자 재확인
      const { data: post } = await supabase
        .from('posts')
        .select('author_id')
        .eq('id', id)
        .single()

      if (!post || post.author_id !== user.id) {
        toast.error('권한이 없습니다')
        setLoading(false)
        navigate('/')
        return
      }

      // 태그 처리 (쉼표로 구분, 최대 5개)
      const tagArray = tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
        .slice(0, 5)

      // 슬러그 생성 (제목이 변경된 경우에만)
      let finalSlug = slug || `post-${Date.now()}`
      if (title && title.trim()) {
        const generatedSlug = title
          .toLowerCase()
          .replace(/[^가-힣a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .trim()
          .substring(0, 50)
        
        // 생성된 slug가 유효한 경우에만 처리
        if (generatedSlug && generatedSlug.trim() !== '') {
          // 기존 슬러그와 다르면 중복 확인
          if (generatedSlug !== slug && id) {
            const { data: existingPost } = await supabase
              .from('posts')
              .select('slug')
              .eq('slug', generatedSlug)
              .neq('id', id) // 현재 게시글 제외
              .maybeSingle()

            if (existingPost) {
              finalSlug = `${generatedSlug}-${Date.now()}`
            } else {
              finalSlug = generatedSlug
            }
          } else if (generatedSlug !== slug) {
            // id가 없을 때는 중복 확인만 (새 게시글인 경우)
            const { data: existingPost } = await supabase
              .from('posts')
              .select('slug')
              .eq('slug', generatedSlug)
              .maybeSingle()

            if (existingPost) {
              finalSlug = `${generatedSlug}-${Date.now()}`
            } else {
              finalSlug = generatedSlug
            }
          } else {
            finalSlug = generatedSlug
          }
        } else {
          // 생성된 slug가 유효하지 않으면 타임스탬프 사용
          finalSlug = `post-${Date.now()}`
        }
      }

      // 게시글 업데이트
      const { data, error } = await supabase
        .from('posts')
        .update({
          title: title.trim(),
          content: content.trim(),
          slug: finalSlug,
          tags: tagArray,
          is_public: isPublic,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('게시글 수정 오류:', error)
        if (error.code === '42501') { // 권한 오류
          toast.error('권한이 없습니다')
        } else if (error.code === '23505') { // Unique violation
          toast.error('이미 존재하는 URL 주소입니다. 제목을 변경해주세요.')
        } else {
          toast.error('게시글 수정에 실패했습니다: ' + error.message)
        }
        setLoading(false)
        return
      }

      toast.success('게시글이 수정되었습니다!')
      setTimeout(() => {
        navigate(`/post/${id}`)
      }, 500)
    } catch (error: any) {
      console.error('게시글 수정 오류:', error)
      toast.error('게시글 수정에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (title.trim() || content.trim()) {
      if (window.confirm('수정 중인 내용이 있습니다. 정말 취소하시겠습니까?')) {
        navigate(`/post/${id}`)
      }
    } else {
      navigate(`/post/${id}`)
    }
  }

  // 로딩 중
  if (fetching) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-gray-600">게시글을 불러오는 중...</div>
        </div>
      </div>
    )
  }

  // 권한 없음
  if (!hasPermission) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl font-bold text-red-600 mb-2">권한이 없습니다</div>
          <div className="text-gray-600 mb-4">이 게시글을 수정할 권한이 없습니다.</div>
          <Button onClick={() => navigate('/')}>홈으로 돌아가기</Button>
        </div>
      </div>
    )
  }

  // 로그인 안됨
  if (!user) {
    navigate('/login')
    return null
  }

  const tagCount = tags.split(',').filter(t => t.trim()).length

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto">
        {/* 상단 헤더 - 고정 */}
        <div className="sticky top-0 bg-white border-b shadow-sm z-10">
          <div className="px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900">글 수정</h1>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={loading}
              >
                취소
              </Button>
              <Button
                onClick={handleSubmit}
                variant="default"
                disabled={loading || !title.trim() || !content.trim()}
              >
                {loading ? '저장 중...' : '저장하기'}
              </Button>
            </div>
          </div>
        </div>

        {/* 메인 컨텐츠 */}
        <div className="px-6 py-8">
          <div className="bg-white rounded-lg shadow-sm p-8 space-y-8">
            {/* 제목 입력 - 큰 칸 */}
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-4xl font-bold border-none outline-none placeholder-gray-400 focus:ring-0 p-0 bg-transparent"
                placeholder="제목을 입력하세요"
                disabled={loading}
                autoFocus
              />
            </div>

            <div className="border-t border-gray-200"></div>

            {/* URL 주소 미리보기 */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-600 font-medium">URL 주소:</span>
                <span className="text-blue-600 font-mono break-all">
                  {slug ? `/post/${slug}` : '제목을 입력하면 자동으로 생성됩니다'}
                </span>
              </div>
            </div>

            <div className="border-t border-gray-200"></div>

            {/* 내용 에디터 */}
            <div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={25}
                className="w-full text-base border-none outline-none placeholder-gray-400 focus:ring-0 resize-none p-0 leading-relaxed bg-transparent"
                placeholder="내용을 입력하세요..."
                disabled={loading}
              />
            </div>

            <div className="border-t border-gray-200"></div>

            {/* 태그 입력 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                태그 <span className="text-gray-500 font-normal">(쉼표로 구분, 최대 5개)</span>
                {tagCount > 0 && (
                  <span className="ml-2 text-blue-600">({tagCount}/5)</span>
                )}
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => handleTagsChange(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="예: React, TypeScript, 프론트엔드"
                disabled={loading}
              />
              {tags && tagCount > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tags.split(',').map((tag, index) => {
                    const trimmedTag = tag.trim()
                    if (!trimmedTag || index >= 5) return null
                    return (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full font-medium"
                      >
                        #{trimmedTag}
                      </span>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-gray-200"></div>

            {/* 공개/비공개 설정 */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  공개 설정
                </label>
                <p className="text-sm text-gray-500">
                  {isPublic 
                    ? '모든 사람이 이 글을 볼 수 있습니다' 
                    : '나만 볼 수 있는 비공개 글입니다'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPublic(!isPublic)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  isPublic ? 'bg-blue-600' : 'bg-gray-300'
                }`}
                disabled={loading}
                aria-label={isPublic ? '공개' : '비공개'}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-sm ${
                    isPublic ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
