import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/button'
import { ImageUpload } from '../components/ImageUpload'
import { toast } from 'sonner'

export const Write = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [slug, setSlug] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!user) {
    navigate('/login')
    return null
  }

  // 제목 기반 슬러그 자동 생성
  useEffect(() => {
    if (title && title.trim()) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^가-힣a-z0-9\s-]/g, '') // 특수문자 제거
        .replace(/\s+/g, '-') // 공백을 하이픈으로
        .replace(/-+/g, '-') // 연속된 하이픈 제거
        .trim()
        .substring(0, 50) // 최대 50자
      
      // 생성된 slug가 유효한 경우에만 설정
      if (generatedSlug && generatedSlug.trim() !== '') {
        setSlug(generatedSlug)
      } else {
        setSlug(`post-${Date.now()}`)
      }
    } else {
      setSlug('')
    }
  }, [title])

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
      // 태그 처리 (쉼표로 구분, 최대 5개)
      const tagArray = tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
        .slice(0, 5)

      // 슬러그 중복 확인 및 생성
      let finalSlug = slug || `post-${Date.now()}`
      
      // 슬러그가 유효한 경우에만 중복 확인
      if (finalSlug && finalSlug.trim() !== '') {
        const { data: existingPost } = await supabase
          .from('posts')
          .select('slug')
          .eq('slug', finalSlug)
          .maybeSingle()

        if (existingPost) {
          // 슬러그가 중복되면 타임스탬프 추가
          finalSlug = `${slug || 'post'}-${Date.now()}`
        }
      } else {
        // 슬러그가 없으면 타임스탬프로 생성
        finalSlug = `post-${Date.now()}`
      }

      // 사용자 프로필 정보 가져오기
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (!profile) {
        toast.error('프로필을 찾을 수 없습니다')
        setLoading(false)
        return
      }

      // 게시글 저장
      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: user.id,
          title: title.trim(),
          content: content.trim(),
          slug: finalSlug,
          tags: tagArray,
          is_public: isPublic,
          thumbnail_url: thumbnailUrl,
        })
        .select()
        .single()

      if (error) {
        console.error('게시글 작성 오류:', error)
        if (error.code === '23505') { // Unique violation
          toast.error('이미 존재하는 URL 주소입니다. 제목을 변경해주세요.')
        } else {
          toast.error('게시글 작성에 실패했습니다: ' + error.message)
        }
        setLoading(false)
        return
      }

      toast.success('게시글이 발행되었습니다!')
      setTimeout(() => {
        navigate(`/post/${data.id}`)
      }, 500)
    } catch (error: any) {
      console.error('게시글 작성 오류:', error)
      toast.error('게시글 작성에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (title.trim() || content.trim()) {
      if (window.confirm('작성 중인 내용이 있습니다. 정말 취소하시겠습니까?')) {
        navigate('/')
      }
    } else {
      navigate('/')
    }
  }

  const tagCount = tags.split(',').filter(t => t.trim()).length

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto">
        {/* 상단 헤더 - 고정 */}
        <div className="sticky top-0 bg-white border-b shadow-sm z-10">
          <div className="px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900">새 글 작성</h1>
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
                {loading ? '발행 중...' : '발행하기'}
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

            {/* 대표 이미지 업로드 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                대표 이미지 <span className="text-gray-500 font-normal">(선택)</span>
              </label>
              {user && (
                <ImageUpload
                  userId={user.id}
                  currentImageUrl={thumbnailUrl}
                  onUploadComplete={(url) => setThumbnailUrl(url)}
                  onRemove={() => setThumbnailUrl(null)}
                />
              )}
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
