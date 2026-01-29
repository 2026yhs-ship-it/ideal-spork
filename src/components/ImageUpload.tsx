import { useState, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { resizeImage, validateImageFile } from '../utils/imageUtils'
import { toast } from 'sonner'

interface ImageUploadProps {
  onUploadComplete: (url: string) => void
  onRemove: () => void
  currentImageUrl?: string | null
  userId: string
}

export const ImageUpload = ({ 
  onUploadComplete, 
  onRemove, 
  currentImageUrl,
  userId 
}: ImageUploadProps) => {
  const [preview, setPreview] = useState<string | null>(currentImageUrl || null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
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

    // 이미지 리사이징
    setUploading(true)
    setUploadProgress(30) // 리사이징 시작

    try {
      const resizedBlob = await resizeImage(file, 1920)
      const resizedFile = new File([resizedBlob], file.name, { type: file.type })
      setUploadProgress(60) // 리사이징 완료

      // 파일명 생성 (고유한 이름)
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      // Supabase Storage에 업로드
      setUploadProgress(80) // 업로드 시작
      const { data, error } = await supabase.storage
        .from('post-thumbnails')
        .upload(fileName, resizedFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        throw error
      }

      setUploadProgress(90) // 업로드 완료

      // 공개 URL 가져오기
      const { data: urlData } = supabase.storage
        .from('post-thumbnails')
        .getPublicUrl(data.path)

      if (urlData?.publicUrl) {
        setUploadProgress(100) // 완료
        
        // 기존 미리보기 URL 정리
        if (preview && preview.startsWith('blob:')) {
          URL.revokeObjectURL(preview)
        }
        
        setPreview(urlData.publicUrl)
        onUploadComplete(urlData.publicUrl)
        toast.success('이미지가 업로드되었습니다')
        
        // 잠시 후 진행률 숨기기
        setTimeout(() => {
          setUploadProgress(0)
        }, 500)
      }
    } catch (error: any) {
      console.error('이미지 업로드 오류:', error)
      toast.error('이미지 업로드에 실패했습니다')
      setPreview(null)
      setUploadProgress(0)
    } finally {
      setUploading(false)
    }
  }, [userId, preview, onUploadComplete])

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

  const handleRemove = () => {
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview)
    }
    setPreview(null)
    onRemove()
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-4">
      {preview ? (
        <div className="relative group">
          <div className="relative w-full h-64 rounded-lg overflow-hidden border-2 border-gray-200">
            <img
              src={preview}
              alt="미리보기"
              className="w-full h-full object-cover"
            />
            {uploading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <div className="text-white text-center">
                  <div className="mb-2">업로드 중...</div>
                  <div className="w-64 bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={uploading}
            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="이미지 삭제"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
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
            <div className="space-y-4">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
              <div className="text-gray-600">이미지 처리 중...</div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 text-gray-400">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-lg font-medium text-gray-700">
                  이미지를 드래그하거나 클릭하여 업로드
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  JPG, PNG, GIF, WEBP (최대 5MB)
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
