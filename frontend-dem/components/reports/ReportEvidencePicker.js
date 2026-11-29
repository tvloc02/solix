import { useState, useEffect } from 'react'
import { Search, Plus, FileText, Filter, FilePlus } from 'lucide-react' // Thêm FilePlus
import evidenceService from '../../services/evidenceService'
import toast from 'react-hot-toast'
import { getLocalStorage } from '../../utils/helpers'
import SmartEvidenceSearchModal from './SmartEvidenceSearchModal'

export default function ReportEvidencePicker({
    standardId,
    criteriaId,
    onSelect,
    onViewEvidence,
    programId,
    academicYearId: propAcademicYearId,
    // Props mới để mở modal
    onOpenNewEvidenceModal,
    canCreateEvidence = false, // Dùng để enable/disable nút
    refreshKey = 0
}) {
    const [evidences, setEvidences] = useState([])
    const [loading, setLoading] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [filter, setFilter] = useState('all') // all, standard, criteria
    const [showSmartSearch, setShowSmartSearch] = useState(false)

    useEffect(() => {
        fetchEvidences()
    }, [standardId, criteriaId, filter, programId, propAcademicYearId, refreshKey])

    const fetchEvidences = async () => {
        if (!programId) {
            setEvidences([]);
            return;
        }

        try {
            setLoading(true)
            const selectedYear = getLocalStorage('selected_academic_year')
            const academicYearId = propAcademicYearId || selectedYear?._id || selectedYear?.id;
            const allowedStatuses = ['new', 'in_progress', 'completed', 'approved'];
            const params = {
                statuses: allowedStatuses.join(','),
                academicYearId: academicYearId,
                programId: programId,
                limit: 100
            }

            if (filter === 'criteria' && criteriaId) {
                params.criteriaId = criteriaId
            } else if (filter === 'standard' && standardId) {
                params.standardId = standardId
            } else if (standardId) {
                params.standardId = standardId
            } else if (criteriaId) {
                params.criteriaId = criteriaId;
            }

            const response = await evidenceService.getEvidences(params)
            setEvidences(response.data?.evidences || [])
        } catch (error) {
            console.error('Fetch evidences error:', error)
            toast.error('Lỗi khi tải danh sách minh chứng')
        } finally {
            setLoading(false)
        }
    }

    const filteredEvidences = evidences.filter(evidence => {
        if (!searchTerm) return true
        const search = searchTerm.toLowerCase()
        return (
            evidence.code.toLowerCase().includes(search) ||
            evidence.name.toLowerCase().includes(search) ||
            evidence.description?.toLowerCase().includes(search)
        )
    })

    if (!programId) {
        return (
            <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 rounded-lg p-4 text-sm text-yellow-800 dark:text-yellow-200">
                Vui lòng chọn **Chuyên đề** để xem danh sách minh chứng.
            </div>
        )
    }

    const isContextNarrowed = standardId || criteriaId;

    return (
        <>
            <div className="space-y-3">
                {/* === SỬA LOGIC NÚT BẤM (Goal 1) === */}
                <div className="flex flex-col sm:flex-row gap-2">
                    <button
                        onClick={onOpenNewEvidenceModal}
                        className="flex-1 inline-flex items-center justify-center px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-medium text-sm gap-2
                                   disabled:opacity-60 disabled:cursor-not-allowed"
                        disabled={!canCreateEvidence}
                        title={!canCreateEvidence ? "Vui lòng chọn Chuyên đề" : "Tạo minh chứng mới"}
                    >
                        <FilePlus className="h-5 w-5" />
                        Tạo Minh chứng Mới
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowSmartSearch(true)}
                        className="flex-1 inline-flex items-center justify-center px-4 py-3 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 rounded-xl transition-all font-medium text-sm gap-2"
                    >
                        <Search className="h-4 w-4" />
                        Tìm minh chứng khác
                    </button>
                </div>
                {/* ====================================================== */}

                {/* Header */}
                <div className="flex items-center justify-between pt-2">
                    <h4 className="font-medium text-gray-900 dark:text-slate-100 flex items-center">
                        <FileText className="h-4 w-4 mr-2" />
                        Minh chứng tham chiếu
                    </h4>
                    <span className="text-xs text-gray-500 dark:text-slate-400">
                        {filteredEvidences.length}
                    </span>
                </div>

                {/* Search & Filter */}
                <div className="space-y-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-slate-500" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm minh chứng..."
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 dark:text-white"
                        />
                    </div>

                    {standardId && criteriaId && (
                        <div className="flex gap-2">
                            <button
                                onClick={() => setFilter('all')}
                                className={`flex-1 px-3 py-1 text-xs rounded ${
                                    filter === 'all'
                                        ? 'bg-blue-100 text-blue-700 font-medium dark:bg-blue-500/10 dark:text-blue-300'
                                        : 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                            >
                                Tất cả tiêu chuẩn
                            </button>
                            <button
                                onClick={() => setFilter('criteria')}
                                className={`flex-1 px-3 py-1 text-xs rounded ${
                                    filter === 'criteria'
                                        ? 'bg-blue-100 text-blue-700 font-medium dark:bg-blue-500/10 dark:text-blue-300'
                                        : 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                            >
                                Chỉ tiêu chí này
                            </button>
                        </div>
                    )}

                    {!isContextNarrowed && (
                        <div className="text-xs text-gray-500 dark:text-slate-400 italic p-1">
                            Hiển thị tất cả minh chứng trong Chuyên đề đã chọn.
                        </div>
                    )}
                </div>

                {/* Evidence List */}
                {loading ? (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : filteredEvidences.length === 0 ? (
                    <div className="text-center py-8 px-4 text-gray-500 dark:text-slate-400 text-sm space-y-2.5">
                        <div className="w-10 h-10 mx-auto rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <FileText className="w-5 h-5" />
                        </div>
                        <p className="font-semibold text-gray-700 dark:text-slate-300">
                            Chưa có minh chứng nào
                        </p>
                        <p className="text-xs text-gray-400 dark:text-slate-500 leading-relaxed max-w-[280px] mx-auto">
                            Tiêu chuẩn này hiện chưa có văn bản/tài liệu minh chứng nào được tạo hoặc tải lên. Bạn hãy bấm nút <strong>"Tạo Minh chứng Mới"</strong> ở trên để thêm minh chứng cho tiêu chí tương ứng.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {filteredEvidences.map((evidence) => (
                            <div
                                key={evidence._id}
                                className="group border border-gray-200 dark:border-slate-700 rounded-lg p-3 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                onClick={() => onViewEvidence && onViewEvidence({ id: evidence._id, code: evidence.code })}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400">
                                                {evidence.code}
                                            </span>
                                            {evidence.criteriaId && evidence.criteriaId.code && (
                                                <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 rounded">
                                                    Tiêu chí {evidence.criteriaId.code}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-900 dark:text-slate-100 font-medium mb-1 line-clamp-2">
                                            {evidence.name}
                                        </p>
                                        {evidence.description && (
                                            <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-1">
                                                {evidence.description}
                                            </p>
                                        )}
                                        {evidence.files && evidence.files.length > 0 && (
                                            <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">
                                                📎 {evidence.files.length} file(s)
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onSelect && onSelect({ id: evidence._id, code: evidence.code })
                                        }}
                                        className="ml-2 px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
                                        title="Chèn vào báo cáo"
                                    >
                                        <Plus className="h-3 w-3" />
                                        Chèn
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Info */}
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3 text-xs text-blue-800 dark:text-blue-200">
                    <p className="font-medium mb-1">💡 Hướng dẫn:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-blue-700 dark:text-blue-300">
                        <li>Click vào minh chứng để xem chi tiết</li>
                        <li>Click nút "Chèn" để thêm mã minh chứng vào báo cáo</li>
                        <li>Mã minh chứng sẽ hiển thị màu xanh trong báo cáo</li>
                        <li>Dùng "Tìm minh chứng khác" để hệ thống gợi ý minh chứng phù hợp theo câu hỏi.</li>
                    </ul>
                </div>
            </div>

            {showSmartSearch && (
                <SmartEvidenceSearchModal
                    isOpen={showSmartSearch}
                    onClose={() => setShowSmartSearch(false)}
                    programId={programId}
                    standardId={standardId}
                    criteriaId={criteriaId}
                    onInsertEvidence={(ev) => {
                        if (onSelect) {
                            onSelect(ev)
                        }
                    }}
                />
            )}
        </>
    )
}