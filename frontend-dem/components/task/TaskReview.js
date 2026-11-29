import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, CheckCircle, XCircle, FileText, Eye, ChevronRight, Download, History } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, apiMethods } from '../../services/api'

import { formatDate } from '../../utils/helpers'
import { useRouter } from 'next/router'

export default function TaskReview({ task, onClose, onSuccess }) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [reports, setReports] = useState([])
    const [selectedReport, setSelectedReport] = useState(null)
    const [evidences, setEvidences] = useState([])
    const [currentPage, setCurrentPage] = useState(0)
    const [selectedFile, setSelectedFile] = useState(null)
    const [rejectMode, setRejectMode] = useState(false)
    const [rejectionReason, setRejectionReason] = useState(task.rejectionReason || '')
    const [reviewLoading, setReviewLoading] = useState(false)
    const [confirmState, setConfirmState] = useState({
        open: false,
        action: null, 
    })

    const itemsPerPage = 1

    useEffect(() => {
        loadTaskData()
    }, [task])

    const loadTaskData = async () => {
        try {
            setLoading(true)
            const response = await apiMethods.reports.getByTask({
                taskId: task._id,
                reportType: task.reportType,
                isTaskCreator: true,
            })

            const reportsData = response.data.data.reports || []
            setReports(reportsData)

            if (reportsData.length > 0) {
                const primaryReport = reportsData.find(r => String(r._id) === String(task.reportId));
                setSelectedReport(primaryReport || reportsData[0]);
                setRejectionReason(primaryReport?.rejectionFeedback || reportsData[0]?.rejectionFeedback || task.rejectionReason || '')
            } else {
                setSelectedReport(null);
            }
        } catch (error) {
            console.error('Load task data error:', error)
            toast.error('Lỗi khi tải dữ liệu nhiệm vụ')
            setReports([])
            setSelectedReport(null)
        } finally {
            setLoading(false)
        }
    }

    const loadReportEvidences = async (reportId) => {
        try {
            if (!reportId) {
                setEvidences([])
                return
            }
            const res = await api.get(`/api/reports/${reportId}/evidences`)

            const items = res.data?.data || []
            setEvidences(Array.isArray(items) ? items : [])
            setCurrentPage(0)
        } catch (error) {
            console.error('Load report evidences error:', error)
            setEvidences([])
        }
    }

    useEffect(() => {
        if (selectedReport?._id) {
            loadReportEvidences(selectedReport._id)
        } else {
            setEvidences([])
        }
    }, [selectedReport?._id])

    const handleApprove = () => {
        if (!selectedReport) return
        setConfirmState({ open: true, action: 'approve' })
    }

    const handleReject = () => {
        if (!selectedReport) return

        const reason = rejectionReason.trim()
        if (!reason) {
            toast.error('Vui lòng nhập lý do từ chối')
            return
        }

        setConfirmState({ open: true, action: 'reject' })
    }

    const handleConfirmReview = async () => {
        if (!confirmState.open || !confirmState.action || !selectedReport) return

        try {
            setReviewLoading(true)

            if (confirmState.action === 'approve') {
                const payload = {
                    status: 'completed',
                    reportId: selectedReport._id
                }
                const response = await apiMethods.tasks.reviewReport(task._id, payload)
                toast.success('Phê duyệt báo cáo và Task thành công')
                onSuccess(response.data.data)
            } else if (confirmState.action === 'reject') {
                const reason = rejectionReason.trim()
                if (!reason) {
                    toast.error('Vui lòng nhập lý do từ chối')
                    setReviewLoading(false)
                    return
                }
                const payload = {
                    status: 'rejected',
                    rejectionReason: reason,
                    reportId: selectedReport._id
                }
                const response = await apiMethods.tasks.reviewReport(task._id, payload)
                toast.success('Từ chối báo cáo và Task thành công')
                onSuccess(response.data.data)
                setRejectMode(false)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Thao tác thất bại')
        } finally {
            setReviewLoading(false)
            setConfirmState({ open: false, action: null })
        }
    }

    const closeConfirmReview = () => {
        if (reviewLoading) return
        setConfirmState({ open: false, action: null })
    }

    const handleDownloadReportFile = async (report) => {
        if (report.contentMethod === 'file_upload' && report.attachedFile) {
            try {
                const response = await apiMethods.reports.downloadFile(report._id)

                const url = window.URL.createObjectURL(new Blob([response.data]))
                const link = document.createElement('a')
                link.href = url
                link.setAttribute('download', report.attachedFile.originalName || 'report-file.pdf')
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                window.URL.revokeObjectURL(url)
                toast.success('Tải file thành công')

            } catch (error) {
                console.error('Download error:', error)
                toast.error(error.response?.data?.message || 'Lỗi khi tải file báo cáo')
            }
        } else {
            toast.error('Báo cáo không có file đính kèm hoặc được soạn trực tuyến')
        }
    }

    const handleAssignReviewers = () => {
        if (!selectedReport) return
        if (selectedReport.status !== 'approved') {
            toast.error('Chỉ phân quyền đánh giá khi báo cáo đã được chấp thuận.')
            return
        }
        router.push(`/assignments/assign-reviewers?reportIds=${selectedReport._id}`)
        onClose()
    }

    const paginatedEvidences = evidences.slice(
        currentPage * itemsPerPage,
        (currentPage + 1) * itemsPerPage
    )
    const totalPages = Math.ceil(evidences.length / itemsPerPage)

    const getStatusBadgeColor = (status) => {
        const colors = {
            draft: 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200',
            in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
            submitted: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
            approved: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
            rejected: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
            public: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
            in_evaluation: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
            published: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
        }
        return colors[status] || 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200'
    }

    const getStatusLabel = (status) => {
        const labels = {
            draft: 'Bản nháp',
            in_progress: 'Đang thực hiện',
            submitted: 'Đã gửi duyệt',
            approved: 'Chấp thuận',
            rejected: 'Bị từ chối',
            public: 'Công khai',
            in_evaluation: 'Đang đánh giá',
            published: 'Đã phát hành',
        }
        return labels[status] || status
    }

    const isReportReadyForReview = selectedReport && ['submitted', 'public'].includes(selectedReport.status)

    const canReview = isReportReadyForReview && ['submitted', 'in_progress', 'rejected'].includes(task.status)

    if (typeof window === 'undefined') return null

    const modalContent = (
        <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center z-[999] p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white shrink-0">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">{task.taskCode}</h2>
                            <p className="text-blue-100 text-sm">Duyệt báo cáo và minh chứng</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-10 h-10 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl hover:bg-opacity-30 transition-all flex items-center justify-center"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden flex">
                    <div className="w-64 border-r border-gray-200 dark:border-slate-700 overflow-y-auto bg-gray-50 dark:bg-slate-800 p-4 space-y-2">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 px-2 mb-3">Danh sách báo cáo ({reports.length})</h3>

                        {loading ? (
                            <div className="text-center py-8">
                                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-2">Đang tải...</p>
                            </div>
                        ) : reports.length === 0 ? (
                            <div className="text-center py-8">
                                <FileText className="w-8 h-8 text-gray-300 dark:text-slate-600 mx-auto mb-2" />
                                <p className="text-xs text-gray-500 dark:text-slate-400">Task chưa có báo cáo</p>
                            </div>
                        ) : (
                            reports.map((report) => (
                                <button
                                    key={report._id}
                                    onClick={() => setSelectedReport(report)}
                                    className={`w-full text-left px-3 py-3 rounded-lg transition-all ${
                                        selectedReport?._id === report._id
                                            ? 'bg-blue-100 dark:bg-blue-900/50 border-2 border-blue-500'
                                            : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate">
                                                {report.title}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                                                {report.code}
                                            </p>
                                            <div className="mt-1 flex items-center gap-1">
                                                <span className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${getStatusBadgeColor(report.status)}`}>
                                                    {getStatusLabel(report.status)}
                                                </span>
                                                {String(report._id) === String(task.reportId) && (
                                                    <span className="text-xs text-green-700 dark:text-green-300 font-bold bg-green-200 dark:bg-green-800/50 px-2 py-0.5 rounded-full">
                                                        CHÍNH
                                                    </span>
                                                )}
                                                {report.rejectionCount > 0 && (
                                                    <span className="text-xs text-red-700 dark:text-red-300 font-bold bg-red-200 dark:bg-red-800/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                        <History className='w-3 h-3'/> {report.rejectionCount}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {selectedReport?._id === report._id && (
                                            <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" />
                                        )}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    <div className="flex-1 border-r border-gray-200 dark:border-slate-700 overflow-y-auto p-6 bg-gray-100 dark:bg-slate-900">
                        {loading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                    <p className="text-gray-500 dark:text-slate-400">Đang tải dữ liệu...</p>
                                </div>
                            </div>
                        ) : selectedReport ? (
                            <div className="space-y-6">
                                <div className="bg-white dark:bg-slate-800 rounded-xl p-5 border border-gray-200 dark:border-slate-700">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">Thông tin báo cáo</h3>
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-400">Mã báo cáo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100 break-all">{selectedReport.code}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-400">Tiêu đề:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100 break-words">{selectedReport.title}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-400">Trạng thái:</span>
                                            <span className={`inline-flex items-center text-sm px-3 py-1 rounded-full font-medium ${getStatusBadgeColor(selectedReport.status)}`}>
                                                {getStatusLabel(selectedReport.status)}
                                            </span>
                                            {selectedReport.rejectionCount > 0 && (
                                                <span className="ml-1 text-xs text-red-700 dark:text-red-300 font-bold bg-red-200 dark:bg-red-800/50 px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                                                    <History className='w-3 h-3'/> Đã bị từ chối: {selectedReport.rejectionCount} lần
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-400">Người tạo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100">{selectedReport.createdBy?.fullName}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-400">Ngày tạo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100">{formatDate(selectedReport.createdAt)}</span>
                                        </div>

                                        {selectedReport.contentMethod === 'file_upload' && (
                                            <div>
                                                <label className="text-sm font-semibold text-gray-600 dark:text-slate-400">File đính kèm</label>
                                                <button
                                                    onClick={() => handleDownloadReportFile(selectedReport)}
                                                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors mt-1"
                                                    disabled={!selectedReport.attachedFile}
                                                >
                                                    <Download className="w-4 h-4" />
                                                    {selectedReport.attachedFile?.originalName || 'Tải xuống'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-white dark:bg-white text-gray-900 dark:text-gray-900 rounded-xl p-5 border border-gray-200 dark:border-slate-700">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">Nội dung báo cáo</h3>
                                    <div className="prose prose-sm max-w-none">
                                        {selectedReport.content ? (
                                            <div
                                                dangerouslySetInnerHTML={{ __html: selectedReport.content }}
                                            />
                                        ) : (
                                            <p className="text-gray-500 italic">Chưa có nội dung</p>
                                        )}
                                    </div>
                                </div>

                                {selectedReport.status === 'rejected' && selectedReport.rejectionFeedback && (
                                    <div className="bg-red-50 dark:bg-red-800/30 rounded-xl p-5 border border-red-200 dark:border-red-700/50">
                                        <h3 className="text-lg font-bold text-red-900 dark:text-red-200 mb-2 flex items-center gap-2">
                                            <XCircle size={20} />
                                            Lý do từ chối gần nhất
                                        </h3>
                                        <p className="text-red-800 dark:text-red-300">{selectedReport.rejectionFeedback}</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full text-center">
                                <div>
                                    <FileText className="w-16 h-16 text-gray-300 dark:text-slate-600 mx-auto mb-4" />
                                    <p className="text-gray-500 dark:text-slate-400">Chưa có báo cáo liên kết với Task này</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="w-80 border-l border-gray-200 dark:border-slate-700 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-800">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">Minh chứng</h3>

                        {evidences.length === 0 ? (
                            <div className="text-center py-8">
                                <Eye className="w-12 h-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                                <p className="text-gray-500 dark:text-slate-400 text-sm">Không có minh chứng nào</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {paginatedEvidences.map((item, idx) => {
                                    const ev = item.evidenceId || {}
                                    const files = ev.files || []
                                    return (
                                        <div key={item._id || idx} className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-gray-200 dark:border-slate-700 hover:shadow-md transition-shadow">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/50 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-800">
                                                    {ev.code || 'MC-?'}
                                                </span>
                                            </div>
                                            <h4 className="font-semibold text-gray-900 dark:text-slate-100 text-sm mb-2 line-clamp-2">
                                                {ev.name || 'Minh chứng'}
                                            </h4>
                                            {item.contextText && (
                                                <p className="text-[11px] text-gray-500 dark:text-slate-400 italic mb-2 break-words">Ngữ cảnh: {item.contextText}</p>
                                            )}
                                            <div className="space-y-2">
                                                {files.length > 0 ? (
                                                    files.map((file) => (
                                                        <button
                                                            key={file._id}
                                                            onClick={() => setSelectedFile(file)}
                                                            className="w-full text-left text-xs px-3 py-2 bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-slate-700 transition-colors truncate border border-blue-200 dark:border-slate-600"
                                                        >
                                                            📄 {file.originalName}
                                                        </button>
                                                    ))
                                                ) : (
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 italic">Không có file</p>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                                {totalPages > 1 && (
                                    <div className="flex gap-2 mt-4">
                                        <button
                                            onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                                            disabled={currentPage === 0}
                                            className="flex-1 px-2 py-2 text-xs border-2 border-blue-300 text-gray-700 bg-white hover:bg-gray-100 disabled:opacity-50 rounded-lg transition-all dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600 dark:hover:bg-slate-600"
                                        >
                                            ← Trước
                                        </button>
                                        <span className="flex items-center justify-center text-xs text-gray-600 dark:text-slate-400 px-3 py-2">
                                            {currentPage + 1}/{totalPages}
                                        </span>
                                        <button
                                            onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                                            disabled={currentPage >= totalPages - 1}
                                            className="flex-1 px-2 py-2 text-xs border-2 border-blue-300 text-gray-700 bg-white hover:bg-gray-100 disabled:opacity-50 rounded-lg transition-all dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600 dark:hover:bg-slate-600"
                                        >
                                            Sau →
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-gray-200 dark:border-slate-700 p-6 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-slate-800 dark:to-slate-900">
                    {canReview && rejectMode && (
                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Nhập lý do từ chối"
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all resize-none mb-4"
                        />
                    )}
                    <div className="flex gap-3 justify-end">
                        <button
                            onClick={onClose}
                            className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                        >
                            Đóng
                        </button>
                        {canReview && (
                            <>
                                {rejectMode ? (
                                    <>
                                        <button
                                            onClick={() => {
                                                setRejectMode(false)
                                                setRejectionReason(selectedReport?.rejectionFeedback || task.rejectionReason || '')
                                            }}
                                            className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                                            disabled={reviewLoading}
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={handleReject}
                                            disabled={reviewLoading || !rejectionReason.trim()}
                                            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 transition-all font-medium"
                                        >
                                            <XCircle size={18} />
                                            Xác nhận từ chối
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => setRejectMode(true)}
                                            disabled={reviewLoading}
                                            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 transition-all font-medium"
                                        >
                                            <XCircle size={18} />
                                            Từ chối
                                        </button>
                                        <button
                                            onClick={handleApprove}
                                            disabled={reviewLoading}
                                            className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 transition-all font-medium"
                                        >
                                            <CheckCircle size={18} />
                                            Phê duyệt
                                        </button>
                                    </>
                                )}
                            </>
                        )}
                        {String(task?.reportType || '').toLowerCase() === 'overall_tdg' && selectedReport?.status === 'approved' && (
                            <button
                                onClick={handleAssignReviewers}
                                className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all font-medium"
                            >
                                Phân quyền đánh giá
                            </button>
                        )}
                    </div>
                </div>

                {/* Popup xác nhận phê duyệt / từ chối */}
                {confirmState.open && (
                    <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-[1000] p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
                            <div className="flex items-start gap-3">
                                <div className="mt-1">
                                    <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-900/50 flex items-center justify-center">
                                        <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">
                                        {confirmState.action === 'approve' ? 'Phê duyệt báo cáo' : 'Từ chối báo cáo'}
                                    </h3>
                                    <p className="text-sm text-gray-600 dark:text-slate-300">
                                        {confirmState.action === 'approve'
                                            ? 'Bạn có chắc chắn muốn phê duyệt báo cáo này và hoàn thành nhiệm vụ tương ứng?'
                                            : 'Bạn có chắc chắn muốn từ chối báo cáo này?'}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeConfirmReview}
                                    disabled={reviewLoading}
                                    className="px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-600 text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 disabled:opacity-60"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmReview}
                                    disabled={reviewLoading}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                                >
                                    {reviewLoading && (
                                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    )}
                                    <span>Đồng ý</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {selectedFile && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[1000] p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">{selectedFile.originalName}</h3>
                                <button
                                    onClick={() => setSelectedFile(null)}
                                    className="w-10 h-10 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-gray-100 dark:bg-slate-800">
                                {selectedFile.fileType?.startsWith('image/') ? (
                                    <img
                                        src={selectedFile.path}
                                        alt={selectedFile.originalName}
                                        className="max-w-full max-h-full object-contain"
                                    />
                                ) : (
                                    <div className="text-center">
                                        <FileText className="w-16 h-16 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
                                        <p className="text-gray-600 dark:text-slate-300 mb-4">{selectedFile.originalName}</p>
                                        <a
                                            href={selectedFile.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-medium"
                                        >
                                            Tải xuống
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )

    return createPortal(modalContent, document.body)
}