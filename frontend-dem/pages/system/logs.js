import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    Activity, Search, Download, Calendar, User, AlertCircle, Clock,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CheckCircle, XCircle, AlertTriangle,
    Info, RefreshCw, X, Shield, Eye, List, LayoutGrid, Trash2
} from 'lucide-react'

// Modal xem chi tiết log
const LogDetailModal = ({ log, onClose }) => {
    if (!log) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-transparent dark:border-white/40">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-gray-50 dark:bg-slate-800">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        Chi tiết hoạt động
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-200 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 dark:text-slate-400"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto space-y-4 bg-white dark:bg-slate-900">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Người dùng</span>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="w-7 h-7 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center shadow-sm"
                                     style={{ background: log.userId ? 'linear-gradient(135deg, #2563EB 0%, #3B82F6 100%)' : '#64748b' }}>
                                    {log.userId?.avatar ? (
                                        <img src={log.userId.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-xs font-bold text-white">
                                            {log.userId?.fullName ? log.userId.fullName.charAt(0).toUpperCase() : 'S'}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm font-medium text-gray-900 dark:text-slate-200">{log.userId?.fullName || 'System'}</p>
                            </div>
                        </div>
                        <div>
                            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Thời gian</span>
                            <p className="text-sm font-medium text-gray-900 dark:text-slate-200 mt-1">{new Date(log.createdAt).toLocaleString('vi-VN')}</p>
                        </div>
                        <div>
                            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Hành động</span>
                            <p className="text-sm font-medium text-gray-900 dark:text-slate-200 mt-1">{log.actionText}</p>
                        </div>
                        <div>
                            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">IP</span>
                            <p className="text-sm font-medium text-gray-900 dark:text-slate-200 mt-1 font-mono">{log.requestInfo?.ipAddress || 'N/A'}</p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-white/40">
                        <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase block mb-2">Mô tả chi tiết</span>
                        <div className="bg-gray-50 dark:bg-slate-950 p-4 rounded-xl border border-gray-200 dark:border-white/40 text-sm text-gray-700 dark:text-slate-300 leading-relaxed break-words whitespace-pre-wrap">
                            {log.description}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-white/40">
                        <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase block mb-2">Metadata (Dữ liệu kỹ thuật)</span>
                        <pre className="bg-slate-900 dark:bg-black text-slate-50 p-4 rounded-xl text-xs overflow-x-auto font-mono border border-transparent dark:border-white/40">
                            {JSON.stringify(log.metadata || {}, null, 2)}
                        </pre>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-white/40 bg-gray-50 dark:bg-slate-800 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

const LogSelect = ({ value, onChange, placeholder, options = [], disabled = false, className = '' }) => {
    const [isOpen, setIsOpen] = useState(false)
    const selected = options.find(o => o.value === value)
    const ref = useRef(null)

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setIsOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <div className={`relative ${className}`} ref={ref}>
            <button
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setIsOpen(prev => !prev)}
                className={`w-full px-4 py-2.5 border rounded-xl text-sm flex items-center justify-between transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed' : 'hover:bg-gray-50 dark:hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'} border-gray-200 dark:border-white/40`}
            >
                <span className={`truncate ${!selected ? 'text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-100'}`}>
                    {selected ? selected.label : placeholder}
                </span>
            </button>

            {isOpen && !disabled && (
                <div className="absolute left-0 right-0 mt-2 w-full bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-white/40 max-h-64 overflow-auto z-30">
                    <button
                        type="button"
                        onClick={() => {
                            onChange('')
                            setIsOpen(false)
                        }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg ${
                            !value ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/60 dark:bg-blue-500/10' : 'text-gray-700 dark:text-slate-300'
                        }`}
                    >
                        {placeholder}
                    </button>
                    {options.map(opt => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                                onChange(opt.value)
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg ${
                                value === opt.value ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/60 dark:bg-blue-500/10' : 'text-gray-700 dark:text-slate-300'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

const LogsPage = () => {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const normalizedRoles = (Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : []))
        .filter(Boolean)
        .map((r) => String(r).toLowerCase())
    const isAdmin = normalizedRoles.includes('admin')

    const [logs, setLogs] = useState([])
    const [stats, setStats] = useState(null)
    const [loading, setLoading] = useState(true)
    
    // Filter States
    const [actionFilter, setActionFilter] = useState('')
    const [severityFilter, setSeverityFilter] = useState('')
    const [resultFilter, setResultFilter] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    
    // Pagination States
    const [limit, setLimit] = useState(20)
    const [pagination, setPagination] = useState({
        current: 1,
        pages: 1,
        total: 0,
        hasNext: false,
        hasPrev: false
    })

    const [viewMode, setViewMode] = useState('list') // Thêm viewMode state để toggle List/Grid
    const [selectedLogs, setSelectedLogs] = useState([]) // State cho việc chọn nhiều logs

    // Modal State
    const [selectedLog, setSelectedLog] = useState(null)

    const breadcrumbItems = [
        { name: 'Hệ thống', icon: Shield },
        { name: 'Lịch sử hoạt động', icon: Activity }
    ]

    const severityConfig = {
        low: { label: 'Thấp', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30', icon: Info },
        medium: { label: 'Trung bình', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30', icon: AlertTriangle },
        high: { label: 'Cao', color: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30', icon: AlertCircle },
        critical: { label: 'Nghiêm trọng', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30', icon: XCircle }
    }

    const resultConfig = {
        success: { label: 'Thành công', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30', icon: CheckCircle },
        failure: { label: 'Thất bại', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30', icon: XCircle },
        warning: { label: 'Cảnh báo', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30', icon: AlertTriangle },
        info: { label: 'Thông tin', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30', icon: Info }
    }

    const actionOptions = [
        { value: 'user_login', label: 'Đăng nhập' },
        { value: 'user_logout', label: 'Đăng xuất' },
        { value: 'user_login_failed', label: 'Đăng nhập thất bại' },
        { value: 'user_create', label: 'Tạo người dùng' },
        { value: 'user_update', label: 'Cập nhật người dùng' },
        { value: 'user_delete', label: 'Xóa người dùng' },
        { value: 'evidence_create', label: 'Tạo minh chứng' },
        { value: 'evidence_update', label: 'Cập nhật minh chứng' },
        { value: 'evidence_delete', label: 'Xóa minh chứng' },
        { value: 'evidence_move', label: 'Di chuyển minh chứng' },
        { value: 'evidence_copy', label: 'Sao chép minh chứng' },
        { value: 'file_upload', label: 'Tải file' },
        { value: 'file_download', label: 'Tải xuống file' },
        { value: 'file_delete', label: 'Xóa file' },
        { value: 'report_create', label: 'Tạo báo cáo' },
        { value: 'report_update', label: 'Cập nhật báo cáo' },
        { value: 'report_delete', label: 'Xóa báo cáo' },
        { value: 'standard_create', label: 'Tạo tiêu chuẩn' },
        { value: 'standard_update', label: 'Cập nhật tiêu chuẩn' },
        { value: 'standard_delete', label: 'Xóa tiêu chuẩn' },
        { value: 'criteria_create', label: 'Tạo tiêu chí' },
        { value: 'criteria_update', label: 'Cập nhật tiêu chí' },
        { value: 'criteria_delete', label: 'Xóa tiêu chí' },
        { value: 'program_create', label: 'Tạo chuyên đề' },
        { value: 'program_update', label: 'Cập nhật chuyên đề' },
        { value: 'program_delete', label: 'Xóa chuyên đề' },
        { value: 'academic_year_create', label: 'Tạo chu kỳ đánh giá' },
        { value: 'academic_year_update', label: 'Cập nhật chu kỳ đánh giá' },
        { value: 'academic_year_delete', label: 'Xóa chu kỳ đánh giá' },
        { value: 'subcycle_create', label: 'Tạo giai đoạn chu kỳ' },
        { value: 'task_create', label: 'Tạo công việc' },
        { value: 'task_update', label: 'Cập nhật công việc' },
        { value: 'task_delete', label: 'Xóa công việc' },
        { value: 'document_create', label: 'Tạo tài liệu' },
        { value: 'document_update', label: 'Cập nhật tài liệu' },
        { value: 'document_delete', label: 'Xóa tài liệu' },
        { value: 'ai_chat', label: 'Hỏi đáp AI' },
        { value: 'ai_provider_update', label: 'Cấu hình AI' },
        { value: 'system_maintenance', label: 'Cấu hình hệ thống' },
        { value: 'bulk_import', label: 'Nhập dữ liệu (bulk)' },
        { value: 'bulk_export', label: 'Xuất dữ liệu (bulk)' },
        { value: 'system_error', label: 'Lỗi hệ thống' }
    ]

    const severityOptions = [
        { value: 'low', label: 'Thấp' },
        { value: 'medium', label: 'Trung bình' },
        { value: 'high', label: 'Cao' },
        { value: 'critical', label: 'Nghiêm trọng' }
    ]

    const resultOptions = [
        { value: 'success', label: 'Thành công' },
        { value: 'failure', label: 'Thất bại' },
        { value: 'warning', label: 'Cảnh báo' },
        { value: 'info', label: 'Thông tin' }
    ]

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        } else if (user && !isAdmin) {
            router.replace('/dashboard')
        }
    }, [user, isAdmin, isLoading, router])

    useEffect(() => {
        if (user && isAdmin) {
            fetchLogs(1) // Load page 1 when filters change
            fetchStats()
            setSelectedLogs([]) // Clear selection when filters change
        }
    }, [user, isAdmin, limit, actionFilter, severityFilter, resultFilter, startDate, endDate])

    // Fetch Logs function that takes page number
    const fetchLogs = async (page = 1) => {
        try {
            setLoading(true)
            const params = {
                page: page,
                limit: limit,
                ...(actionFilter && { action: actionFilter }),
                ...(severityFilter && { severity: severityFilter }),
                ...(resultFilter && { result: resultFilter }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate })
            }

            const response = await apiMethods.activityLogs.getAll(params)
            const result = response.data
            if (result.success) {
                setLogs(result.data.logs || [])
                setPagination(result.data.pagination || { current: 1, pages: 1, total: 0, hasNext: false, hasPrev: false })
            }
        } catch (err) {
            console.error('Error fetching activity logs:', err)
            toast.error(err?.response?.data?.message || 'Không thể tải lịch sử hoạt động')
        } finally {
            setLoading(false)
        }
    }

    const fetchStats = async () => {
        try {
            const params = {
                ...(startDate && { startDate }),
                ...(endDate && { endDate })
            }

            const response = await apiMethods.activityLogs.getStats(params)
            const result = response.data
            if (result.success) {
                setStats(result.data)
            }
        } catch (err) {
            console.error('Error fetching stats:', err)
        }
    }

    const handleExport = async () => {
        try {
            const params = {
                format: 'csv',
                ...(actionFilter && { action: actionFilter }),
                ...(severityFilter && { severity: severityFilter }),
                ...(resultFilter && { result: resultFilter }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate })
            }

            const response = await apiMethods.activityLogs.export(params)
            const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `activity-logs-${new Date().toISOString()}.csv`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)

            toast.success('Xuất dữ liệu thành công')
        } catch (err) {
            console.error('Error exporting activity logs:', err)
            toast.error(err?.response?.data?.message || 'Không thể xuất dữ liệu')
        }
    }

    const handleBulkDelete = async () => {
        if (!selectedLogs.length) return
        const confirmed = await confirmModal({
            title: 'Xóa lịch sử hoạt động',
            message: `Bạn có chắc muốn xóa ${selectedLogs.length} hoạt động đã chọn? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa hoạt động',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            setLoading(true)
            const response = await apiMethods.activityLogs.bulkDelete(selectedLogs)
            const result = response.data
            if (result.success) {
                toast.success(`Đã xóa thành công ${selectedLogs.length} hoạt động`)
                setSelectedLogs([])
                fetchLogs(pagination.current)
                fetchStats()
            } else {
                throw new Error(result.message || 'Xóa thất bại')
            }
        } catch (err) {
            console.error('Error bulk deleting logs:', err)
            toast.error(err?.response?.data?.message || err.message || 'Xóa thất bại')
        } finally {
            setLoading(false)
        }
    }

    const toggleSelectAll = () => {
        if (selectedLogs.length === logs.length) {
            setSelectedLogs([])
        } else {
            setSelectedLogs(logs.map(l => l._id))
        }
    }

    const toggleSelectLog = (id) => {
        setSelectedLogs(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        )
    }

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('vi-VN')
    }

    const SeverityBadge = ({ severity }) => {
        const config = severityConfig[severity] || severityConfig.medium
        const Icon = config.icon
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.color}`}>
                <Icon className="w-3 h-3 mr-1" />
                {config.label}
            </span>
        )
    }

    const ResultBadge = ({ result }) => {
        const config = resultConfig[result] || resultConfig.info
        const Icon = config.icon
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.color}`}>
                <Icon className="w-3 h-3 mr-1" />
                {config.label}
            </span>
        )
    }

    // New Pagination Component Logic
    const PaginationContent = () => {
        const totalPages = pagination.pages || 1
        const currentPage = pagination.current

        return (
            <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <select
                            value={limit}
                            onChange={(e) => {
                                setLimit(Number(e.target.value))
                                // Reset to page 1 when limit changes handled by useEffect dependency
                            }}
                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                        >
                            <option value="10">10</option>
                            <option value="20">20</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                            <option value="200">200</option>
                            <option value="500">500</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                        </div>
                    </div>

                    <div className="text-sm text-gray-700 dark:text-slate-300">
                        Tổng số: <span className="font-bold">{pagination.total || 0}</span>.
                        <span className="hidden sm:inline ml-1">
                            Hiển thị {pagination.total > 0 ? ((currentPage - 1) * limit) + 1 : 0} - {Math.min(currentPage * limit, pagination.total || 0)}
                        </span>
                    </div>
                </div>

                <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                    <button
                        onClick={() => fetchLogs(1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang đầu"
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => fetchLogs(currentPage - 1)}
                        disabled={!pagination.hasPrev}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang trước"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    
                    {/* Simplified Page Numbers Logic */}
                    {(() => {
                        let pages = [];
                        const total = totalPages;
                        const current = currentPage;

                        if (total <= 7) {
                            pages = Array.from({ length: total }, (_, i) => i + 1);
                        } else {
                            if (current <= 4) {
                                pages = [1, 2, 3, 4, 5, '...', total];
                            } else if (current >= total - 3) {
                                pages = [1, '...', total - 4, total - 3, total - 2, total - 1, total];
                            } else {
                                pages = [1, '...', current - 1, current, current + 1, '...', total];
                            }
                        }

                        return pages.map((page, index) => (
                            <button
                                key={index}
                                onClick={() => typeof page === 'number' && fetchLogs(page)}
                                disabled={page === '...'}
                                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${
                                    page === currentPage
                                        ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ring-blue-600'
                                        : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                                }`}
                            >
                                {page}
                            </button>
                        ))
                    })()}

                    <button
                        onClick={() => fetchLogs(currentPage + 1)}
                        disabled={!pagination.hasNext}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang sau"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => fetchLogs(totalPages)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang cuối"
                    >
                        <ChevronsRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        )
    }

    if (isLoading || !user || !isAdmin) {
        return (
            <Layout title="Đang tải..." breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-slate-400">Đang tải dữ liệu...</p>
                    </div>
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Lịch sử hoạt động"
                    icon={Activity}
                    actions={
                        <>
                            {selectedLogs.length > 0 && (
                                <PageHeaderButton
                                    variant="danger"
                                    icon={Trash2}
                                    label={`Xóa ${selectedLogs.length} mục`}
                                    onClick={handleBulkDelete}
                                />
                            )}
                            <PageHeaderButton
                                variant="secondary"
                                icon={Download}
                                label="Xuất dữ liệu"
                                onClick={handleExport}
                            />
                        </>
                    }
                />

                {/* Filters */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                    <div className="flex flex-col lg:flex-row gap-4 justify-between">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            <div>
                                <LogSelect
                                    value={actionFilter}
                                    onChange={setActionFilter}
                                    placeholder="Tất cả hành động"
                                    options={actionOptions}
                                />
                            </div>

                            <div>
                                <LogSelect
                                    value={severityFilter}
                                    onChange={setSeverityFilter}
                                    placeholder="Tất cả mức độ"
                                    options={severityOptions}
                                />
                            </div>

                            <div>
                                <LogSelect
                                    value={resultFilter}
                                    onChange={setResultFilter}
                                    placeholder="Tất cả kết quả"
                                    options={resultOptions}
                                />
                            </div>

                            <div>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                                />
                            </div>

                            <div>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                                />
                            </div>
                        </div>

                        {/* View Toggle */}
                        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[42px] shrink-0 self-start lg:self-auto">
                            <button
                                onClick={() => setViewMode('list')}
                                className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow text-blue-600 dark:text-slate-100 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                title="Dạng danh sách"
                            >
                                <List className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow text-blue-600 dark:text-slate-100 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                title="Dạng lưới"
                            >
                                <LayoutGrid className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Logs Table */}
                {loading ? (
                    <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-white/40 shadow-lg">
                        <div className="text-center">
                            <RefreshCw className="w-10 h-10 text-blue-600 animate-spin mx-auto mb-4" />
                            <p className="text-gray-600 dark:text-slate-400 font-medium">Đang tải dữ liệu...</p>
                        </div>
                    </div>
                ) : logs.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                        <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Activity className="w-10 h-10 text-gray-400 dark:text-slate-500" />
                        </div>
                        <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Không có dữ liệu hoạt động</p>
                    </div>
                ) : (
                    <>
                        {viewMode === 'list' ? (
                            // LIST VIEW
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse">
                                        <thead className="bg-blue-50 dark:bg-slate-950 border-b border-blue-100 dark:border-white/40">
                                            <tr>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-12 border-r border-gray-200 dark:border-white/5">
                                                    <div className="flex justify-center">
                                                        <input 
                                                            type="checkbox" 
                                                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                            checked={logs.length > 0 && selectedLogs.length === logs.length}
                                                            onChange={toggleSelectAll}
                                                        />
                                                    </div>
                                                </th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-16 border-r border-gray-200 dark:border-white/5">STT</th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-40 border-r border-gray-200 dark:border-white/5">Thời gian</th>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-56 border-r border-gray-200 dark:border-white/5">Người dùng</th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-40 border-r border-gray-200 dark:border-white/5">Hoạt động</th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border-r border-gray-200 dark:border-white/5">Mô tả</th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-28 border-r border-gray-200 dark:border-white/5">Mức độ</th>
                                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-32">Kết quả</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                            {logs.map((log, index) => (
                                                <tr 
                                                    key={log._id} 
                                                    className={`hover:bg-blue-50 dark:hover:bg-white/5 transition-all cursor-pointer border-b border-gray-100 dark:border-white/5 ${selectedLogs.includes(log._id) ? 'bg-blue-50/50 dark:bg-blue-500/5' : ''}`}
                                                    onClick={() => setSelectedLog(log)}
                                                >
                                                    <td className="px-4 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/5" onClick={(e) => e.stopPropagation()}>
                                                        <input 
                                                            type="checkbox" 
                                                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                            checked={selectedLogs.includes(log._id)}
                                                            onChange={() => toggleSelectLog(log._id)}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-500 dark:text-slate-400 font-medium border-r border-gray-200 dark:border-white/5">
                                                        {((pagination.current - 1) * limit) + index + 1}
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap border-r border-gray-200 dark:border-white/5">
                                                        <div className="flex items-center justify-center space-x-2">
                                                            <Clock className="w-4 h-4 text-gray-400 dark:text-slate-500" />
                                                            <span className="text-sm text-gray-900 dark:text-slate-200 font-medium">{formatDate(log.createdAt)}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap border-r border-gray-200 dark:border-white/5 text-left">
                                                        <div className="flex items-center justify-start space-x-3">
                                                            <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center shadow-sm border border-gray-200/60 dark:border-white/10"
                                                                 style={{ background: log.userId ? 'linear-gradient(135deg, #2563EB 0%, #3B82F6 100%)' : '#64748b' }}>
                                                                {log.userId?.avatar ? (
                                                                    <img
                                                                        src={log.userId.avatar}
                                                                        alt={log.userId.fullName || 'Avatar'}
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <span className="text-xs font-bold text-white">
                                                                        {log.userId?.fullName ? log.userId.fullName.charAt(0).toUpperCase() : 'S'}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate max-w-[180px]" title={log.userId?.fullName || 'System'}>
                                                                {log.userId?.fullName || 'System'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap border-r border-gray-200 dark:border-white/5 text-center">
                                                        <span className="text-sm font-semibold text-gray-900 dark:text-slate-100">{log.actionText}</span>
                                                    </td>
                                                    <td className="px-4 py-4 border-r border-gray-200 dark:border-white/5">
                                                        <p className="text-sm text-gray-600 dark:text-slate-400 font-medium leading-relaxed break-words" title={log.description}>
                                                            {log.description}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/5">
                                                        <SeverityBadge severity={log.severity} />
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap text-center">
                                                        <ResultBadge result={log.result} />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="border-t border-gray-200 dark:border-white/40">
                                    <PaginationContent />
                                </div>
                            </div>
                        ) : (
                            // GRID VIEW
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                                    {logs.map((log) => (
                                        <div 
                                            key={log._id} 
                                            className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col p-5 cursor-pointer group"
                                            onClick={() => setSelectedLog(log)}
                                        >
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center space-x-3">
                                                    <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center shadow-sm border border-gray-200/60 dark:border-white/10"
                                                         style={{ background: log.userId ? 'linear-gradient(135deg, #2563EB 0%, #3B82F6 100%)' : '#64748b' }}>
                                                        {log.userId?.avatar ? (
                                                            <img
                                                                src={log.userId.avatar}
                                                                alt={log.userId.fullName || 'Avatar'}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="text-sm font-bold text-white">
                                                                {log.userId?.fullName ? log.userId.fullName.charAt(0).toUpperCase() : 'S'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">{log.userId?.fullName || 'System'}</p>
                                                        <p className="text-xs text-gray-500 dark:text-slate-400 flex items-center mt-0.5">
                                                            <Clock className="w-3 h-3 mr-1" />
                                                            {formatDate(log.createdAt)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <ResultBadge result={log.result} />
                                            </div>

                                            <div className="mb-4 flex-1">
                                                <h4 className="text-base font-bold text-gray-900 dark:text-slate-100 mb-1">{log.actionText}</h4>
                                                <p className="text-sm text-gray-600 dark:text-slate-400 line-clamp-2" title={log.description}>{log.description}</p>
                                            </div>

                                            <div className="pt-4 border-t border-gray-100 dark:border-white/40 flex items-center justify-between">
                                                <SeverityBadge severity={log.severity} />
                                                <span className="text-xs font-mono text-gray-400 dark:text-slate-500 bg-gray-50 dark:bg-white/5 px-2 py-1 rounded">
                                                    {log.requestInfo?.ipAddress || 'N/A'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white/40 overflow-hidden">
                                    <PaginationContent />
                                </div>
                            </div>
                        )}
                    </>
                )
            }
        </div>

            {/* Modal Detail */}
            {selectedLog && (
                <LogDetailModal 
                    log={selectedLog} 
                    onClose={() => setSelectedLog(null)} 
                />
            )}
        </Layout>
    )
}

export default LogsPage