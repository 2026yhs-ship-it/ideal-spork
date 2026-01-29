import { useState, useRef, useCallback, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { resizeImage, validateImageFile } from '../utils/imageUtils'
import { toast } from 'sonner'

interface ProfileEditModalProps {
  isOpen: boolean
  onClose: () => void
  userId: string
  currentNickname: string
  currentBio: string | null
  currentAvatarUrl: string | null
  currentEmailPublic: boolean
  onSuccess: () => void
}

export const ProfileEditModal = ({
  isOpen,
  onClose,
  userId,
  currentNickname,
  currentBio,
  currentAvatarUrl,
  currentEmailPublic,
  onSuccess,
}: ProfileEditModalProps) => {
  const [nickname, setNickname] = useState(currentNickname)
  const [bio, setBio] = useState(currentBio || '')
  const [emailPublic, setEmailPublic] = useState(currentEmailPublic)
  const [avatarUrl, setAvatarUrl] = useState(currentAvatarUrl)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 모달이 열릴 때 초기값 설정
  useEffect(() => {
    if (isOpen) {
      setNickname(currentNickname)
      setBio(currentBio || '')
      setEmailPublic(currentEmailPublic)
      setAvatarUrl(currentAvatarUrl)
    }
  }, [isOpen, currentNickname, currentBio, currentEmailPublic, currentAvatarUrl])

  const handleFile = useCallback(async (file: File) => {
    const validation = validateImageFile(file)
    if (!validation.valid) {
      toast.error(validation.error || '파일 업로드에 실패했습니다')
      return
    }

    setUploading(true)
    try {
      const resizedBlob = await resizeImage(file, 400)
      const resizedFile = new File([resizedBlob], file.name, { type: file.type })

      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, resizedFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        if (error.message.includes('Bucket not found')) {
          const { data: fallbackData, error: fallbackError } = await supabase.storage
            .from('post-thumbnails')
            .upload(fileName, resizedFile, {
              cacheControl: '3600',
              upsert: false
            })
          
          if (fallbackError) throw fallbackError
          
          const { data: urlData } = supabase.storage
            .from('post-thumbnails')
            .getPublicUrl(fallbackData.path)
          
          if (urlData?.publicUrl) {
            setAvatarUrl(urlData.publicUrl)
            toast.success('프로필 사진이 업로드되었습니다')
          }
        } else {
          throw error
        }
      } else {
        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(data.path)

        if (urlData?.publicUrl) {
          setAvatarUrl(urlData.publicUrl)
          toast.success('프로필 사진이 업로드되었습니다')
        }
      }
    } catch (error: any) {
      console.error('프로필 사진 업로드 오류:', error)
      toast.error('프로필 사진 업로드에 실패했습니다')
    } finally {
      setUploading(false)
    }
  }, [userId])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }, [handleFile])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleSave = async () => {
    if (!nickname.trim()) {
      toast.error('닉네임을 입력해주세요')
      return
    }

    if (bio.length > 200) {
      toast.error('자기소개는 200자 이내로 작성해주세요')
      return
    }

    setLoading(true)
    try {
      // 닉네임 중복 확인 (변경된 경우)
      if (nickname !== currentNickname) {
        const { data: existingNickname, error: nicknameError } = await supabase
          .from('profiles')
          .select('nickname')
          .eq('nickname', nickname)
          .neq('id', userId)
          .maybeSingle()

        if (nicknameError && nicknameError.code !== 'PGRST116' && nicknameError.code !== '42501') {
          console.error('닉네임 확인 오류:', nicknameError)
          toast.error('닉네임 확인 중 오류가 발생했습니다')
          setLoading(false)
          return
        }

        if (existingNickname) {
          toast.error('이미 사용 중인 닉네임입니다')
          setLoading(false)
          return
        }
      }

      // 프로필 업데이트
      const { error } = await supabase
        .from('profiles')
        .update({
          nickname: nickname.trim(),
          bio: bio.trim() || null,
          avatar_url: avatarUrl || null,
          email_public: emailPublic,
        })
        .eq('id', userId)

      if (error) {
        if (error.code === '42501') {
          toast.error('권한이 없습니다')
        } else {
          throw error
        }
        return
      }

      toast.success('프로필을 수정했습니다')
      onSuccess()
      onClose()
      // 페이지 새로고침
      window.location.reload()
    } catch (error: any) {
      console.error('프로필 업데이트 오류:', error)
      toast.error('프로필 업데이트에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">프로필 편집</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 내용 */}
        <div className="p-6 space-y-6">
          {/* 프로필 사진 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              프로필 사진
            </label>
            <div className="flex items-center gap-6">
              {/* 현재 사진 */}
              <div className="relative">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="프로필 사진"
                    className="w-24 h-24 rounded-full object-cover border-4 border-gray-200"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center border-4 border-gray-200">
                    <span className="text-2xl font-bold text-white">
                      {nickname[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
              </div>

              {/* 업로드 영역 */}
              <div className="flex-1">
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
                    ${isDragging 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                    }
                    ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={uploading}
                  />
                  
                  {uploading ? (
                    <div className="space-y-2">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
                      <p className="text-sm text-gray-600">업로드 중...</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-gray-700 mb-1">
                        사진 변경
                      </p>
                      <p className="text-xs text-gray-500">
                        드래그하거나 클릭하여 업로드
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        JPG, PNG, GIF, WEBP (최대 5MB)
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 닉네임 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              닉네임 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="닉네임을 입력하세요"
              disabled={loading}
              maxLength={20}
            />
          </div>

          {/* 한 줄 소개 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              한 줄 소개 <span className="text-gray-500 text-xs">(200자 이내)</span>
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={200}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="자신을 소개해주세요"
              disabled={loading}
            />
            <div className="text-right text-xs text-gray-500 mt-1">
              {bio.length} / 200
            </div>
          </div>

          {/* 이메일 공개 여부 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              이메일 공개 여부
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEmailPublic(!emailPublic)}
                disabled={loading}
                className={`
                  relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                  ${emailPublic ? 'bg-blue-600' : 'bg-gray-300'}
                  ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                <span
                  className={`
                    inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                    ${emailPublic ? 'translate-x-6' : 'translate-x-1'}
                  `}
                />
              </button>
              <span className="text-sm text-gray-600">
                {emailPublic ? '이메일 공개' : '이메일 비공개'}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {emailPublic 
                ? '다른 사용자가 내 이메일을 볼 수 있습니다' 
                : '다른 사용자가 내 이메일을 볼 수 없습니다'}
            </p>
          </div>
        </div>

        {/* 푸터 */}
        <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  )
}
