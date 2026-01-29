import { useState, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { resizeImage, validateImageFile } from '../utils/imageUtils'
import { toast } from 'sonner'

interface ProfileImageUploadProps {
  currentImageUrl?: string | null
  userId: string
  onUploadComplete: (url: string) => void
  size?: number
}

export const ProfileImageUpload = ({
  currentImageUrl,
  userId,
  onUploadComplete,
  size = 120,
}: ProfileImageUploadProps) => {
  const [preview, setPreview] = useState<string | null>(currentImageUrl || null)
  const [uploading, setUploading] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    // 파일 유효성 검사
    const validation = validateImageFile(file)
    if (!validation.valid) {
      toast.error(validation.error || '파일 업로드에 실패했습니다')
      return
    }

    // 미리보기 생성
    const previewUrl = URL.createObjectURL(file)
    setPreview(previewUrl)

    // 이미지 리사이징 (프로필 사진은 400px로 제한)
    setUploading(true)

    try {
      const resizedBlob = await resizeImage(file, 400)
      const resizedFile = new File([resizedBlob], file.name, { type: file.type })

      // 파일명 생성 (고유한 이름)
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      // Supabase Storage에 업로드 (avatars 버킷 사용, 없으면 post-thumbnails 사용)
      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, resizedFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        // avatars 버킷이 없으면 post-thumbnails 사용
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
            setPreview(urlData.publicUrl)
            onUploadComplete(urlData.publicUrl)
            toast.success('프로필 사진이 업로드되었습니다')
          }
        } else {
          throw error
        }
      } else {
        // 공개 URL 가져오기
        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(data.path)

        if (urlData?.publicUrl) {
          // 기존 미리보기 URL 정리
          if (preview && preview.startsWith('blob:')) {
            URL.revokeObjectURL(preview)
          }
          
          setPreview(urlData.publicUrl)
          onUploadComplete(urlData.publicUrl)
          toast.success('프로필 사진이 업로드되었습니다')
        }
      }
    } catch (error: any) {
      console.error('프로필 사진 업로드 오류:', error)
      toast.error('프로필 사진 업로드에 실패했습니다')
      // 업로드 실패 시 원래 이미지로 복원
      setPreview(currentImageUrl || null)
    } finally {
      setUploading(false)
    }
  }, [userId, preview, currentImageUrl, onUploadComplete])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleClick = () => {
    if (!uploading) {
      fileInputRef.current?.click()
    }
  }

  return (
    <div
      className="relative inline-block cursor-pointer"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onClick={handleClick}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleFileSelect}
        className="hidden"
        disabled={uploading}
      />
      
      {/* 프로필 사진 */}
      <div
        className="relative rounded-full overflow-hidden border-4 border-white shadow-lg transition-all duration-200"
        style={{ width: size, height: size }}
      >
        {preview ? (
          <img
            src={preview}
            alt="프로필 사진"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
            <span className="text-white text-2xl font-bold">
              {userId[0]?.toUpperCase()}
            </span>
          </div>
        )}
        
        {/* 업로드 중 오버레이 */}
        {uploading && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-white border-t-transparent"></div>
          </div>
        )}
        
        {/* 호버 시 변경 버튼 */}
        {!uploading && isHovering && (
          <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center transition-opacity">
            <span className="text-white font-semibold text-sm">변경</span>
          </div>
        )}
      </div>
    </div>
  )
}

// Named export와 default export 모두 제공
export default ProfileImageUpload
export { ProfileImageUpload }
