import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'

interface SearchBarProps {
  className?: string
}

export const SearchBar = ({ className = '' }: SearchBarProps) => {
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  // 최근 검색어 불러오기
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches')
    if (saved) {
      try {
        const searches = JSON.parse(saved)
        setRecentSearches(Array.isArray(searches) ? searches : [])
      } catch (error) {
        console.error('최근 검색어 불러오기 오류:', error)
      }
    }
  }, [])

  // 최근 검색어 저장
  const saveRecentSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) return

    const updated = [
      searchTerm,
      ...recentSearches.filter(s => s !== searchTerm)
    ].slice(0, 10) // 최대 10개만 저장

    setRecentSearches(updated)
    localStorage.setItem('recentSearches', JSON.stringify(updated))
  }

  // 검색 실행
  const handleSearch = (searchTerm?: string) => {
    const term = searchTerm || query.trim()
    if (!term) return

    saveRecentSearch(term)
    setShowSuggestions(false)
    navigate(`/search?q=${encodeURIComponent(term)}`)
  }

  // 입력값 변경
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
    setShowSuggestions(true)
    setSelectedIndex(-1)
  }

  // X 버튼 클릭
  const handleClear = () => {
    setQuery('')
    inputRef.current?.focus()
  }

  // 키보드 이벤트 처리
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (selectedIndex >= 0 && recentSearches.length > 0) {
        handleSearch(recentSearches[selectedIndex])
      } else {
        handleSearch()
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => 
        prev < recentSearches.length - 1 ? prev + 1 : prev
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => prev > 0 ? prev - 1 : -1)
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
      inputRef.current?.blur()
    }
  }

  // 최근 검색어 삭제
  const handleDeleteRecent = (e: React.MouseEvent, index: number) => {
    e.stopPropagation()
    const updated = recentSearches.filter((_, i) => i !== index)
    setRecentSearches(updated)
    localStorage.setItem('recentSearches', JSON.stringify(updated))
  }

  // 최근 검색어 전체 삭제
  const handleClearAllRecent = () => {
    setRecentSearches([])
    localStorage.removeItem('recentSearches')
  }

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        {/* 검색 입력창 */}
        <div className="relative flex items-center">
          {/* 돋보기 아이콘 */}
          <div className="absolute left-3 text-gray-400 pointer-events-none">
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => {
              // 클릭 이벤트가 처리될 시간을 주기 위해 약간의 지연
              setTimeout(() => setShowSuggestions(false), 200)
            }}
            placeholder="검색어를 입력하세요"
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />

          {/* X 버튼 */}
          {query && (
            <button
              onClick={handleClear}
              className="absolute right-3 text-gray-400 hover:text-gray-600 transition-colors"
              type="button"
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
          )}
        </div>

        {/* 최근 검색어 추천 */}
        {showSuggestions && recentSearches.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1 mb-1">
                <span className="text-xs font-medium text-gray-500">최근 검색어</span>
                <button
                  onClick={handleClearAllRecent}
                  className="text-xs text-gray-400 hover:text-gray-600"
                >
                  전체 삭제
                </button>
              </div>
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => handleSearch(search)}
                  onMouseDown={(e) => e.preventDefault()} // blur 이벤트 방지
                  className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-50 rounded transition-colors ${
                    selectedIndex === index ? 'bg-gray-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1">
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span className="text-sm text-gray-700">{search}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteRecent(e, index)}
                    className="text-gray-400 hover:text-gray-600 p-1"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <svg
                      className="w-4 h-4"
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
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
