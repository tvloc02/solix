import { useEffect, useState } from 'react'
import { X, Plus, Check, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function CriteriaReportPickerModal({
    isOpen,
    reportType,
    standardId,
    programId,
    initialReports,
    onClose,
    onSelectReports,
}) {
    const [reports, setReports] = useState([])
    const [loadingReports, setLoadingReports] = useState(false)
    const [selectedReports, setSelectedReports] = useState(Array.isArray(initialReports) ? initialReports : [])

    const isOverallTdg = reportType === 'overall_tdg'
    const isStandard = reportType === 'standard'

    useEffect(() => {
        if (!isOpen) return
        setSelectedReports(Array.isArray(initialReports) ? initialReports : [])
    }, [isOpen, initialReports])

    const getReportTypeLabel = (type) => {
        const typeMap = {
            criteria: 'Báo cáo tiêu chí',
            standard: 'Báo cáo tiêu chuẩn',
            overall_tdg: 'Báo cáo tổng hợp TĐG',
            survey: 'Báo cáo khảo sát',
        }
        return typeMap[type] || type
    }

    const getStatusText = (status) => {
        const map = {
            draft: 'Bản nháp',
            public: 'Công khai',
            approved: 'Đã duyệt',
            rejected: 'Bị từ chối',
            published: 'Đã phát hành',
            submitted: 'Chờ duyệt',
            in_evaluation: 'Đang đánh giá',
            evaluated: 'Đã đánh giá',
        }
        return map[status] || status
    }

    const getStatusColor = (status) => {
        const map = {
            draft: 'bg-gray-100 text-gray-700',
            public: 'bg-blue-100 text-blue-700',
            approved: 'bg-green-100 text-green-700',
            rejected: 'bg-red-100 text-red-700',
            published: 'bg-purple-100 text-purple-700',
            submitted: 'bg-cyan-100 text-cyan-700',
            in_evaluation: 'bg-sky-100 text-sky-700',
            evaluated: 'bg-indigo-100 text-indigo-700',
        }
        return map[status] || 'bg-gray-100 text-gray-700'
    }

    const fetchReports = async () => {
        try {
            setLoadingReports(true)

            const standardRef = standardId
            const normalizedStandardId = typeof standardRef === 'object' ? standardRef?._id : standardRef
            const programRef = programId
            const normalizedProgramId = typeof programRef === 'object' ? programRef?._id : programRef

            const params = {
                reportType,
                ...(normalizedStandardId ? { standardId: normalizedStandardId } : {}),
                ...(normalizedProgramId ? { programId: normalizedProgramId } : {}),
            }

            const response = await apiMethods.reports.getInsertable(params)
            const fetchedReports = response.data?.data?.reports || response.data?.reports || []

            const safeInitialReports = Array.isArray(initialReports) ? initialReports : []
            const availableReports = fetchedReports.filter(fr => !safeInitialReports.some(ir => ir._id === fr._id))
            setReports(availableReports)
        } catch (error) {
            toast.error('Lỗi khi tải danh sách báo cáo có thể chèn.')
            setReports([])
        } finally {
            setLoadingReports(false)
        }
    }

    useEffect(() => {
        if (!isOpen) return
        fetchReports()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, reportType, standardId, programId])

    const handleToggleSelect = (report) => {
        setSelectedReports(prev => {
            if (prev.some(r => r._id === report._id)) {
                return prev.filter(r => r._id !== report._id)
            }

            return [
                ...prev,
                {
                    ...report,
                    name: report.title || report.name,
                    code: report.code,
                    _id: report._id,
                },
            ]
        })
    }

    if (!isOpen) return null

    const contextReady = isOverallTdg ? !!programId : (isStandard && !!standardId)

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <BookOpen className="w-6 h-6 text-blue-600" />
                        Chọn Báo Cáo để Chèn (Cấp thấp hơn)
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto flex-1">
                    {!contextReady ? (
                        <div className="bg-red-50 text-red-800 p-3 rounded-lg">Vui lòng chọn đầy đủ Chuyên đề và Tiêu chuẩn (nếu cần) để tải danh sách báo cáo phù hợp.</div>
                    ) : loadingReports ? (
                        <div className="text-center py-8">Đang tải báo cáo...</div>
                    ) : reports.length === 0 ? (
                        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg">Không tìm thấy báo cáo phù hợp để chèn.</div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {reports.map(report => (
                                <div
                                    key={report._id}
                                    className={`p-4 border rounded-xl transition-all cursor-pointer flex justify-between items-center ${
                                        selectedReports.some(r => r._id === report._id)
                                            ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-200'
                                            : 'bg-white border-gray-200 hover:border-gray-400'
                                    }`}
                                    onClick={() => handleToggleSelect(report)}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-mono text-sm font-semibold text-gray-600">{report.code}</span>
                                            <span className={`text-xs px-2 py-0.5 rounded ${
                                                report.type === 'standard' ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'
                                            }`}>
                                                {getReportTypeLabel(report.type)}
                                            </span>
                                            {report.status ? (
                                                <span className={`text-xs px-2 py-0.5 rounded ${getStatusColor(report.status)}`}>
                                                    {getStatusText(report.status)}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="font-medium text-gray-900 truncate">{report.title}</p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {report.standard?.code && `Tiêu chuẩn ${report.standard.code}`}
                                            {report.criteria?.code && report.type === 'criteria' && ` | Tiêu chí ${report.criteria.code}`}
                                            {report.createdBy?.fullName && ` | Tác giả: ${report.createdBy.fullName}`}
                                        </p>
                                    </div>
                                    <div className="ml-4">
                                        {selectedReports.some(r => r._id === report._id) ? (
                                            <Check className="w-5 h-5 text-blue-600" />
                                        ) : (
                                            <Plus className="w-5 h-5 text-gray-400 hover:text-blue-600" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-6 border-t flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={() => onSelectReports(selectedReports)}
                        disabled={selectedReports.length === 0}
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-all font-medium"
                    >
                        Chèn {selectedReports.length} Báo Cáo
                    </button>
                </div>
            </div>
        </div>
    )
}
