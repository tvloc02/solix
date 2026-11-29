import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

import { X, CheckCircle, XCircle, Send, FileText, Eye, ChevronRight, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, apiMethods } from '../../services/api'
import { confirmModal } from '../common/ConfirmModal'

import { formatDate } from '../../utils/helpers'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'

export default function TaskDetail({ task, onClose, onSuccess }) {
    const router = useRouter()
    const { user } = useAuth()
    const [loading, setLoading] = useState(false)
    const [reports, setReports] = useState([])

    const [selectedReport, setSelectedReport] = useState(null)
    const [evidences, setEvidences] = useState([])
    const [currentPage, setCurrentPage] = useState(0)
    const [selectedFile, setSelectedFile] = useState(null)
    const [reviewMode, setReviewMode] = useState(false)
    const [rejectionReason, setRejectionReason] = useState('')
    const [reviewLoading, setReviewLoading] = useState(false)
    const [mounted, setMounted] = useState(false)

    const itemsPerPage = 1

    useEffect(() => {
        loadTaskData()
    }, [task])

    useEffect(() => {
        setMounted(true)
    }, [])

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const userId = user?._id || ''

    const loadTaskData = async () => {

        try {
            setLoading(true)

            const isTaskCreator = String(task.createdBy?._id || task.createdBy) === String(userId)

            const response = await apiMethods.reports.getByTask({
                taskId: task._id,
                reportType: task.reportType,
                isTaskCreator: isTaskCreator,
            })

            const reportsData = response.data.data.reports || []
            setReports(reportsData)

            if (reportsData.length > 0) {
                const primaryReport = reportsData.find(r => String(r._id) === String(task.reportId));
                setSelectedReport(primaryReport || reportsData[0]);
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

    const handleApprove = async () => {
        if (!selectedReport) return

        const confirmed = await confirmModal({
            title: 'Phê duyệt báo cáo',
            message: 'Bạn có chắc chắn muốn phê duyệt báo cáo này và hoàn thành nhiệm vụ?',
            confirmText: 'Phê duyệt',
            type: 'info'
        })
        if (!confirmed) return

        try {
            setReviewLoading(true)

            await apiMethods.reports.approve(selectedReport._id)
            await apiMethods.tasks.reviewReport(task._id, { status: 'completed' })

            toast.success('Phê duyệt báo cáo và Task thành công')
            onSuccess()
            loadTaskData()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Phê duyệt thất bại')
        } finally {
            setReviewLoading(false)
        }
    }

    const handleReject = async () => {
        if (!selectedReport) return

        if (!rejectionReason.trim()) {
            toast.error('Vui lòng nhập lý do từ chối')
            return
        }

        const confirmed = await confirmModal({
            title: 'Từ chối báo cáo',
            message: 'Bạn có chắc chắn muốn từ chối báo cáo này? Thao tác này sẽ đặt lại nhiệm vụ về trạng thái bị từ chối.',
            confirmText: 'Từ chối',
            type: 'warning'
        })
        if (!confirmed) return


        try {
            setReviewLoading(true)

            await apiMethods.reports.reject(selectedReport._id, {
                feedback: rejectionReason
            })

            await apiMethods.tasks.reviewReport(task._id, { status: 'rejected', rejectionReason })

            toast.success('Từ chối báo cáo và Task thành công')
            onSuccess()
            loadTaskData()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Từ chối thất bại')
        } finally {
            setReviewLoading(false)
            setRejectionReason('')
            setReviewMode(false)
        }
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

    const handleNavigateToReviewAssignment = () => {
        if (!selectedReport) return
        router.push(`/assignments/assign-reviewers?reportId=${selectedReport._id}`)
        onClose()
    }

    const isTaskCreator = String(task.createdBy?._id || task.createdBy) === String(userId)
    const isAdmin = userRoles.includes('admin')
    const isManager = userRoles.includes('manager')

    const isReportPublicOrSubmitted = ['submitted', 'public'].includes(selectedReport?.status)

    const canReview = (isAdmin || isManager || isTaskCreator)

    const isPrimaryReport = String(selectedReport?._id) === String(task.reportId)
    const canShowReviewActions = canReview && isPrimaryReport && isReportPublicOrSubmitted

    const canAssignEvaluation = String(task?.reportType || '').toLowerCase() === 'overall_tdg'
    const canShowAssignmentButton = canAssignEvaluation && (isAdmin || isManager) && isPrimaryReport && selectedReport?.status === 'approved'

    const paginatedEvidences = evidences.slice(
        currentPage * itemsPerPage,
        (currentPage + 1) * itemsPerPage
    )
    const totalPages = Math.ceil(evidences.length / itemsPerPage)

    const getStatusBadgeColor = (status) => {
        const colors = {
            draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
            public: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
            published: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
            approved: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
            rejected: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
            submitted: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
            in_progress: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
        }
        return colors[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }

    const getStatusLabel = (status) => {
        const labels = {
            draft: 'Bản nháp',
            public: 'Công khai',
            published: 'Phát hành',
            approved: 'Chấp thuận',
            rejected: 'Từ chối',
            submitted: 'Đã nộp chờ duyệt',
            in_progress: 'Đang thực hiện',
        }
        return labels[status] || status
    }

    if (!mounted || typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div className="fixed inset-0 bg-black bg-opacity-10 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 overflow-x-hidden">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-sky-500 to-sky-600 dark:from-slate-800 dark:to-slate-900 p-6 text-white shrink-0">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">{task.taskCode}</h2>
                            <p className="text-sky-100 dark:text-slate-300 text-sm">Xem báo cáo và minh chứng</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-10 h-10 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl hover:bg-opacity-30 transition-all flex items-center justify-center"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                    {/* Danh sách Báo cáo (Cột trái) */}
                    <div className="w-full lg:w-64 lg:border-r border-gray-200 dark:border-white/40 overflow-y-auto bg-gray-50 dark:bg-slate-800/50 p-4 space-y-2">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-slate-200 px-2 mb-3">Danh sách báo cáo ({reports.length})</h3>

                        {loading ? (
                            <div className="text-center py-8">
                                <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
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
                                            ? 'bg-sky-100 dark:bg-sky-500/20 border-2 border-sky-500 dark:border-sky-400'
                                            : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 hover:border-sky-300 dark:hover:border-sky-500'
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
                                                    <span className="text-xs text-green-700 dark:text-green-300 font-bold bg-green-200 dark:bg-green-500/20 px-2 py-0.5 rounded-full">
                                                        CHÍNH
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {selectedReport?._id === report._id && (
                                            <ChevronRight className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-1" />
                                        )}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    {/* Nội dung Báo cáo (Cột giữa) */}
                    <div className="flex-1 min-w-0 lg:border-r border-gray-200 dark:border-white/40 overflow-y-auto overflow-x-hidden p-6">
                        {loading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                    <p className="text-gray-500 dark:text-slate-400">Đang tải dữ liệu...</p>
                                </div>
                            </div>
                        ) : selectedReport ? (
                            <div className="space-y-6">
                                <div className="bg-sky-50 dark:bg-slate-800 rounded-xl p-5 border border-sky-200 dark:border-white/40">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">Thông tin báo cáo</h3>
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-300">Mã báo cáo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100 break-all">{selectedReport.code}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-300">Tiêu đề:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100 break-words">{selectedReport.title}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-300">Trạng thái:</span>
                                            <span className={`inline-flex items-center text-sm px-3 py-1 rounded-full font-medium ${getStatusBadgeColor(selectedReport.status)}`}>
                                                {getStatusLabel(selectedReport.status)}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-300">Người tạo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100">{selectedReport.createdBy?.fullName}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-600 dark:text-slate-300">Ngày tạo:</span>
                                            <span className="font-medium text-gray-900 dark:text-slate-100">{formatDate(selectedReport.createdAt)}</span>
                                        </div>

                                        {selectedReport.contentMethod === 'file_upload' && (
                                            <div>
                                                <label className="text-sm font-semibold text-gray-600 dark:text-slate-300">File đính kèm</label>
                                                <button
                                                    onClick={() => handleDownloadReportFile(selectedReport)}
                                                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-lg hover:shadow-md transition-colors mt-1"
                                                    disabled={!selectedReport.attachedFile}
                                                >
                                                    <Download className="w-4 h-4" />
                                                    {selectedReport.attachedFile?.originalName || 'Tải xuống'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="!bg-white !text-black rounded-xl p-6 border border-gray-200 shadow-xs overflow-x-hidden" style={{ backgroundColor: '#ffffff', color: '#000000' }}>
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">Nội dung báo cáo</h3>
                                    <div className="report-typography-content max-w-none break-words" style={{ backgroundColor: '#ffffff', color: '#000000' }}>
                                        {selectedReport.content ? (
                                            <div
                                                dangerouslySetInnerHTML={{ __html: selectedReport.content }}
                                                className="w-full !bg-white !text-black"
                                                style={{ backgroundColor: '#ffffff', color: '#000000' }}
                                            />
                                        ) : (
                                            <p className="text-gray-500 italic">Chưa có nội dung</p>
                                        )}
                                    </div>
                                </div>

                                {selectedReport.status === 'rejected' && selectedReport.rejectionFeedback && (
                                    <div className="bg-red-50 dark:bg-red-500/10 rounded-xl p-5 border border-red-200 dark:border-red-500/20">
                                        <h3 className="text-lg font-bold text-red-900 dark:text-red-200 mb-2 flex items-center gap-2">
                                            <XCircle size={20} />
                                            Lý do từ chối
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

                    {/* Minh chứng (Cột phải) */}
                    <div className="w-full lg:w-80 lg:border-l border-gray-200 dark:border-white/40 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-800/50">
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
                                        <div key={item._id || idx} className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-white/40 hover:shadow-md transition-shadow">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-500/20">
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
                                                            className="w-full text-left text-xs px-3 py-2 bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-500/20 transition-colors truncate border border-sky-200 dark:border-sky-500/20"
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
                                            className="flex-1 px-2 py-2 text-xs border-2 border-sky-300 dark:border-sky-500/50 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 disabled:opacity-50 rounded-lg transition-all"
                                        >
                                            ← Trước
                                        </button>
                                        <span className="flex items-center justify-center text-xs text-gray-600 dark:text-slate-300 px-3 py-2">
                                            {currentPage + 1}/{totalPages}
                                        </span>
                                        <button
                                            onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                                            disabled={currentPage >= totalPages - 1}
                                            className="flex-1 px-2 py-2 text-xs border-2 border-sky-300 dark:border-sky-500/50 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 disabled:opacity-50 rounded-lg transition-all"
                                        >
                                            Sau →
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer với Thao tác */}
                <div className="border-t border-gray-200 dark:border-white/40 p-6 bg-gradient-to-r from-sky-50 to-sky-100/50 dark:from-slate-800 dark:to-slate-800/50">
                    {canShowReviewActions ? (
                        <div className="space-y-4">
                            {reviewMode && (
                                <textarea
                                    value={rejectionReason}
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    placeholder="Nhập lý do từ chối (bắt buộc nếu từ chối)"
                                    rows={3}
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all resize-none dark:bg-slate-900 dark:text-slate-100"
                                />
                            )}
                            <div className="flex gap-3 justify-end">
                                {!reviewMode ? (
                                    <>
                                        <button
                                            onClick={onClose}
                                            className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                                        >
                                            Đóng
                                        </button>
                                        <button
                                            onClick={() => setReviewMode(true)}
                                            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"
                                        >
                                            <Send size={18} />
                                            Duyệt báo cáo
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => {
                                                setReviewMode(false)
                                                setRejectionReason('')
                                            }}
                                            className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={handleReject}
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
                            </div>
                        </div>
                    ) : canShowAssignmentButton ? (
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={onClose}
                                className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={handleNavigateToReviewAssignment}
                                className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all font-medium"
                            >
                                Phân quyền đánh giá
                            </button>
                        </div>
                    ) : (
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={onClose}
                                className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                            >
                                Đóng
                            </button>
                        </div>
                    )}
                </div>

                {selectedFile && (
                    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[60] p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-white/40 bg-gray-50 dark:bg-slate-800">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">{selectedFile.originalName}</h3>
                                <button
                                    onClick={() => setSelectedFile(null)}
                                    className="w-10 h-10 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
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
                                            className="inline-block px-6 py-3 bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"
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
        </div>,
        document.body
    )
}