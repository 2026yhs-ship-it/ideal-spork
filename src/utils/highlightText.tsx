import type { ReactNode } from 'react'

/**
 * 검색어를 강조 표시하는 유틸리티 함수
 * @param text 원본 텍스트
 * @param query 검색어
 * @returns 강조된 텍스트를 포함한 React 요소
 */
export const highlightText = (text: string, query: string): ReactNode => {
  if (!query.trim()) return text

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escaped})`, 'gi')
  const parts = text.split(regex)

  return parts.map((part, index) => {
    if (new RegExp(escaped, 'i').test(part)) {
      return (
        <mark
          key={index}
          className="bg-yellow-300 text-gray-900 px-0.5 rounded"
        >
          {part}
        </mark>
      )
    }
    return part
  })
}
