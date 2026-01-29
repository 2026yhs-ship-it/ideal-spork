// 이미지 리사이징 유틸리티
export const resizeImage = (file: File, maxWidth: number = 1920): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      const img = new Image()
      
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height
        
        // 비율 유지하면서 리사이징
        if (width > maxWidth) {
          height = (height * maxWidth) / width
          width = maxWidth
        }
        
        canvas.width = width
        canvas.height = height
        
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas context를 가져올 수 없습니다'))
          return
        }
        
        ctx.drawImage(img, 0, 0, width, height)
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('이미지 변환에 실패했습니다'))
            }
          },
          file.type,
          0.9 // 품질 90%
        )
      }
      
      img.onerror = () => {
        reject(new Error('이미지를 로드할 수 없습니다'))
      }
      
      img.src = e.target?.result as string
    }
    
    reader.onerror = () => {
      reject(new Error('파일을 읽을 수 없습니다'))
    }
    
    reader.readAsDataURL(file)
  })
}

// 파일 유효성 검사
export const validateImageFile = (file: File): { valid: boolean; error?: string } => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  const maxSize = 5 * 1024 * 1024 // 5MB
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'jpg, png, gif, webp 파일만 업로드 가능합니다'
    }
  }
  
  if (file.size > maxSize) {
    return {
      valid: false,
      error: '파일이 너무 큽니다. 최대 5MB까지 업로드 가능합니다'
    }
  }
  
  return { valid: true }
}
