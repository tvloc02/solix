import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Search, Sparkles, Loader2, FileText, BookOpen, Eye } from 'lucide-react'
import { apiMethods } from '../../services/api'
import toast from 'react-hot-toast'

export default function SmartEvidenceSearchModal({
    isOpen,
    onClose,
    programId,
    programSubCycleId,
    standardId,
    criteriaId,
    onInsertEvidence
}) {
    const [query, setQuery] = useState('')
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState([])
    const [hasSearched, setHasSearched] = useState(false)
    const [selectedResult, setSelectedResult] = useState(null)
    const [viewContent, setViewContent] = useState(null)

    if (!isOpen) return null

    if (typeof document === 'undefined') {
        return null
    }

    const handleSearch = async (e) => {
        e?.preventDefault?.()
        const trimmed = query.trim()
        if (!trimmed) {
            toast.error('Vui lòng nhập câu hỏi hoặc nội dung cần tìm')
            return
        }

        try {
            setLoading(true)
            setResults([])

            let storedAcademicYearId = ''
            let storedProgramSubCycleId = ''
            if (typeof window !== 'undefined') {
                try {
                    const selectedYear = window.localStorage.getItem('selected_academic_year')
                    if (selectedYear) {
                        const parsed = JSON.parse(selectedYear)
                        storedAcademicYearId = String(parsed?._id || parsed?.id || '')
                    }
                } catch {
                }

                try {
                    if (programId && storedAcademicYearId) {
                        storedProgramSubCycleId = window.localStorage.getItem(`selectedProgramSubCycleId_${programId}_${storedAcademicYearId}`) || ''
                    }
                } catch {
                }
            }

            const payload = {
                query: trimmed,
                programId: programId || undefined,
                programSubCycleId: (programSubCycleId || storedProgramSubCycleId) || undefined,
                standardId: standardId || undefined,
                criteriaId: criteriaId || undefined,
                limit: 10
            }

            const response = await apiMethods.files.semanticSearch(payload)
            const data = response.data?.data || response.data || {}
            const list = Array.isArray(data.results) ? data.results : []
            setResults(list)
            setHasSearched(true)
        } catch (error) {
            console.error('Semantic search error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tìm kiếm minh chứng thông minh')
        } finally {
            setLoading(false)
        }
    }

    const handleInsert = (item) => {
        if (onInsertEvidence && item.evidenceId && item.evidenceCode) {
            onInsertEvidence({ id: item.evidenceId, code: item.evidenceCode })
        } else {
            toast.error('Không thể chèn minh chứng vào báo cáo')
            return
        }
        onClose()
    }

    const handleViewContent = (item) => {
        setSelectedResult(item)
        setViewContent(item.fullContent || item.summary || 'Không có nội dung')
    }

    const highlightRelevantText = (text, keywords) => {
        if (!text || !keywords) return text
        
        const keywordArray = Array.isArray(keywords) 
            ? keywords 
            : keywords.split(/\s+/).filter(k => k.length > 0)
        
        let highlightedText = text
        
        keywordArray.forEach(keyword => {
            const regex = new RegExp(`(${keyword})`, 'gi')
            highlightedText = highlightedText.replace(
                regex,
                '<mark style="background-color: #fef08a; font-weight: 500;">$1</mark>'
            )
        })
        
        return highlightedText
    }

    const formatScore = (score) => {
        if (typeof score !== 'number') return ''
        return `${(score * 100).toFixed(1)}%`
    }

    return createPortal(
        <>
            {selectedResult && viewContent && (
                <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-700 dark:to-cyan-700 text-white">
                            <div>
                                <h3 className="text-lg font-bold">{selectedResult.evidenceName || 'Nội dung chi tiết'}</h3>
                                <p className="text-sm opacity-90">{selectedResult.originalName}</p>
                            </div>
                            <button
                                onClick={() => {
                                    setSelectedResult(null)
                                    setViewContent(null)
                                }}
                                className="p-2 rounded-lg hover:bg-white hover:bg-opacity-20 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-800/50">
                            <div className="prose prose-sm max-w-none">
                                <div
                                    className="text-gray-700 dark:text-slate-200 leading-relaxed text-sm whitespace-pre-wrap break-words bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-yellow-200 dark:border-slate-700"
                                    dangerouslySetInnerHTML={{
                                        __html: highlightRelevantText(viewContent, query)
                                    }}
                                />
                            </div>
                        </div>
                        
                        <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setSelectedResult(null)
                                    setViewContent(null)
                                }}
                                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-700"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={() => {
                                    handleInsert(selectedResult)
                                }}
                                className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Gán vào báo cáo
                            </button>
                        </div>
                    </div>
                </div>
            )}
        
            <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-700 dark:to-blue-700 text-white">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        <h3 className="text-lg font-bold">Tìm kiếm minh chứng thông minh</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-white hover:bg-opacity-20 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSearch} className="p-6 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 space-y-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                        Nhập câu hỏi hoặc mô tả nội dung cần tìm
                    </label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-slate-500" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Ví dụ: Kế hoạch năm học 2024-2025 về công tác chủ nhiệm lớp"
                                className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Đang tìm...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4 mr-2" />
                                    Tìm kiếm
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-800/50">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-spin" />
                        </div>
                    ) : results.length === 0 ? (
                        hasSearched ? (
                            <div className="rounded-xl border border-dashed border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-4 py-6 text-center text-sm text-gray-600 dark:text-slate-400">
                                Không tìm thấy minh chứng phù hợp với từ khóa vừa nhập.
                                <br />
                                Hãy thử mô tả chi tiết hơn nội dung bạn cần tìm.
                            </div>
                        ) : (
                            <div className="inline-flex items-start gap-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 px-4 py-3 text-sm text-blue-900 dark:text-blue-200">
                                <Sparkles className="w-4 h-4 mt-[2px]" />
                                <span>
                                    Nhập câu hỏi hoặc mô tả nội dung cần tìm rồi bấm
                                    <span className="font-semibold"> "Tìm kiếm" </span>
                                    để hệ thống gợi ý các minh chứng liên quan.
                                </span>
                            </div>
                        )
                    ) : (
                        <div className="space-y-3">
                            {results.map((item) => (
                                <div
                                    key={`${item.vectorId || ''}-${item.fileId}`}
                                    className="border border-gray-200 dark:border-slate-700 rounded-xl p-4 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50/40 dark:hover:bg-slate-800 transition-all"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                {item.evidenceCode && (
                                                    <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                                                        {item.evidenceCode}
                                                    </span>
                                                )}
                                                {item.evidenceName && (
                                                    <span className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">
                                                        {item.evidenceName}
                                                    </span>
                                                )}
                                            </div>
                                            {item.summary && (
                                                <p className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                                                    {item.summary}
                                                </p>
                                            )}
                                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
                                                {typeof item.score === 'number' && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 font-medium">
                                                        Độ phù hợp: {formatScore(item.score)}
                                                    </span>
                                                )}
                                                {item.originalName && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <FileText className="w-3 h-3" />
                                                        {item.originalName}
                                                    </span>
                                                )}
                                                {item.uploadedBy?.fullName && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <BookOpen className="w-3 h-3" />
                                                        {item.uploadedBy.fullName}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-2 flex-shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => handleViewContent(item)}
                                                className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-500 text-white text-xs font-medium hover:bg-blue-600 transition-colors"
                                                title="Xem nội dung chi tiết"
                                            >
                                                <Eye className="w-3 h-3 mr-1" />
                                                Xem
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleInsert(item)}
                                                className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
                                            >
                                                <Sparkles className="w-3 h-3 mr-1" />
                                                Gán vào báo cáo
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            </div>
        </>,
        document.body
    )
}
