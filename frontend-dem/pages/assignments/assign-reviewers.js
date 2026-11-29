import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import api, { apiMethods } from '../../services/api'
import { ActionButton } from '../../components/ActionButtons'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    Plus,
    Trash2,
    Save,
    Search,
    Users,
    Loader2,
    Calendar,
    User,
    X,
    Book,
    Eye,
    Edit,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ChevronDown,
    Download,
    CheckSquare,
    Filter
} from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_LABELS = {
    pending: { label: 'Chờ đánh giá', color: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-500/30' },
    in_progress: { label: 'Đang đánh giá', color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30' },
    completed: { label: 'Đã hoàn thành', color: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30' },
    rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30' }
}

const PRIORITY_LABELS = {
    low: { label: 'Thấp', color: 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800' },
    normal: { label: 'Bình thường', color: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/20' },
    high: { label: 'Cao', color: 'text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-900/20' },
    urgent: { label: 'Khẩn cấp', color: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20' }
}

const AddReviewerModal = ({ isOpen, onClose, onSave, evaluators, loadingEvaluators, onSearchEvaluator, editingAssignment }) => {
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedEvaluators, setSelectedEvaluators] = useState([])
    const [formData, setFormData] = useState({
        deadlineDate: '',
        deadlineTime: '',
        priority: 'normal',
        note: ''
    })

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('')

            if (editingAssignment) {
                const deadline = editingAssignment.deadline ? new Date(editingAssignment.deadline) : null
                setSelectedEvaluators(editingAssignment.evaluatorId ? [editingAssignment.evaluatorId] : [])
                setFormData({
                    deadlineDate: deadline ? deadline.toISOString().split('T')[0] : '',
                    deadlineTime: deadline ? deadline.toTimeString().split(' ')[0] : '',
                    priority: editingAssignment.priority || 'normal',
                    note: editingAssignment.note || editingAssignment.assignmentNote || ''
                })
            } else {
                setSelectedEvaluators([])
                setFormData({ deadlineDate: '', deadlineTime: '', priority: 'normal', note: '' })
            }

            if (onSearchEvaluator) onSearchEvaluator('')
        }

    }, [isOpen, editingAssignment])

    if (!isOpen) return null

    const handleSave = () => {
        if (!editingAssignment && selectedEvaluators.length === 0) {
            toast.error('Vui lòng chọn ít nhất một Kiểm định viên')
            return
        }

        if (!formData.deadlineDate) {
            toast.error('Vui lòng chọn hạn hoàn thành')
            return
        }

        const timePart = formData.deadlineTime || '23:59:59'
        const deadline = new Date(`${formData.deadlineDate}T${timePart}`)

        if (Number.isNaN(deadline.getTime())) {
            toast.error('Thời gian hạn hoàn thành không hợp lệ')
            return
        }

        if (deadline < new Date()) {
            toast.error('Hạn hoàn thành không được nhỏ hơn thởi điểm hiện tại')
            return
        }

        onSave({
            evaluators: editingAssignment ? selectedEvaluators : selectedEvaluators,
            deadline: deadline.toISOString(),
            priority: formData.priority,
            note: formData.note,
            isUpdate: !!editingAssignment,
            originalId: editingAssignment?._id || editingAssignment?.tempId
        })
        onClose()
    }

    const filteredEvaluators = evaluators
        .filter(e =>
            e.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            e.email?.toLowerCase().includes(searchTerm.toLowerCase())
        )

    const toggleSelectEvaluator = (evaluator) => {
        setSelectedEvaluators(prev => {
            const exists = prev.some(ev => ev._id === evaluator._id)
            if (exists) {
                return prev.filter(ev => ev._id !== evaluator._id)
            }
            return [...prev, evaluator]
        })
    }

    return (
        <div className="fixed inset-0 z-[60] overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-900 opacity-60 dark:bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
                </div>
                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                
                <div className="inline-block align-bottom bg-white dark:bg-slate-900 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-100 dark:border-white/40">
                    <div className="bg-gradient-to-r from-blue-600 to-blue-500 dark:from-slate-800 dark:to-slate-900 px-6 py-4 flex justify-between items-center border-b border-transparent dark:border-white/40">
                        <h3 className="text-lg leading-6 font-bold text-white flex items-center gap-2">
                            <User className="w-5 h-5"/>
                            {editingAssignment ? 'Cập nhật phân quyền' : 'Thêm người đánh giá'}
                        </h3>
                        <button onClick={onClose} className="text-white/80 hover:text-white transition-colors bg-white/10 p-1 rounded-full">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    
                    <div className="px-6 py-6 space-y-5">
                        {!editingAssignment && (
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">
                                    Chọn chuyên gia <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400 dark:text-slate-500" />
                                    <input
                                        type="text"
                                        className="block w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                                        placeholder="Tìm kiếm theo tên hoặc email..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                
                                <div className="mt-2 max-h-48 overflow-y-auto border border-gray-200 dark:border-white/40 rounded-xl bg-gray-50 dark:bg-slate-950/50 shadow-inner custom-scrollbar">
                                    {loadingEvaluators ? (
                                        <div className="p-4 text-center text-sm text-gray-500 dark:text-slate-400 flex items-center justify-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin"/> Đang tải...
                                        </div>
                                    ) : filteredEvaluators.length > 0 ? (
                                        <ul className="divide-y divide-gray-100 dark:divide-white/5">
                                            {filteredEvaluators.map(evaluator => {
                                                const isSelected = selectedEvaluators.some(ev => ev._id === evaluator._id)
                                                return (
                                                <li 
                                                    key={evaluator._id}
                                                    className={`p-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-white/5 transition-all border-l-4 ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 dark:border-blue-500' : 'border-transparent'}`}
                                                    onClick={() => toggleSelectEvaluator(evaluator)}
                                                >
                                                    <div className="flex justify-between items-center">
                                                        <div>
                                                            <p className="text-sm font-bold text-gray-900 dark:text-slate-100">{evaluator.fullName}</p>
                                                            <p className="text-xs text-gray-500 dark:text-slate-400">{evaluator.email}</p>
                                                            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5">{evaluator.department || 'Chưa cập nhật phòng ban'}</p>
                                                        </div>
                                                        {isSelected && (
                                                            <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                                        )}
                                                    </div>
                                                </li>
                                            )})}
                                        </ul>
                                    ) : (
                                        <div className="p-8 text-center text-sm text-gray-500 dark:text-slate-400">
                                            Không tìm thấy chuyên gia nào phù hợp
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {editingAssignment && (
                            <div className="p-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-500/20 flex items-start gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                                    <span className="text-blue-700 dark:text-blue-300 font-bold">{selectedEvaluators[0]?.fullName?.charAt(0)}</span>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900 dark:text-slate-100">{selectedEvaluators[0]?.fullName}</p>
                                    <p className="text-xs text-gray-500 dark:text-slate-400">{selectedEvaluators[0]?.email}</p>
                                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-medium">Đang chỉnh sửa</p>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">
                                    Hạn hoàn thành <span className="text-red-500">*</span>
                                </label>
                                <div className="space-y-2">
                                    <input
                                        type="date"
                                        className="block w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        value={formData.deadlineDate}
                                        onChange={(e) => setFormData({...formData, deadlineDate: e.target.value})}
                                    />
                                    <input
                                        type="time"
                                        step="1"
                                        className="block w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        value={formData.deadlineTime}
                                        onChange={(e) => setFormData({...formData, deadlineTime: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">
                                    Mức độ ưu tiên
                                </label>
                                <select
                                    className="block w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                    value={formData.priority}
                                    onChange={(e) => setFormData({...formData, priority: e.target.value})}
                                >
                                    {Object.entries(PRIORITY_LABELS).map(([key, value]) => (
                                        <option key={key} value={key}>{value.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">
                                Ghi chú nhiệm vụ
                            </label>
                            <textarea
                                rows={3}
                                className="block w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                                placeholder="Nhập nội dung mô tả nhiệm vụ, yêu cầu cụ thể..."
                                value={formData.note}
                                onChange={(e) => setFormData({...formData, note: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-900/50 px-6 py-4 flex flex-row-reverse gap-3 border-t border-gray-100 dark:border-white/40">
                        <button
                            type="button"
                            className="inline-flex justify-center items-center rounded-xl px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-bold text-white hover:shadow-lg hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                            onClick={handleSave}
                        >
                            <Save className="w-4 h-4 mr-2"/>
                            {editingAssignment ? 'Cập nhật' : 'Lưu lại'}
                        </button>
                        <button
                            type="button"
                            className="inline-flex justify-center items-center rounded-xl px-5 py-2.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-white/40 text-sm font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 dark:focus:ring-slate-700"
                            onClick={onClose}
                        >
                            Hủy
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function AssignReviewersPage() {
    const router = useRouter()
    const { user, isLoading } = useAuth()

    useEffect(() => {
        if (isLoading) return
        if (!user) return

        const roles = Array.isArray(user?.roles) && user.roles.length
            ? user.roles
            : (user?.role ? [user.role] : [])

        if (roles.includes('evaluator')) {
            router.replace('/reports/reports')
        }
    }, [isLoading, user, router])

    const { reportIds } = router.query
    
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [reports, setReports] = useState([])
    const [evaluators, setEvaluators] = useState([])
    
    const [assignments, setAssignments] = useState([])
    const [pendingAssignments, setPendingAssignments] = useState([])
    
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [loadingEvaluators, setLoadingEvaluators] = useState(false)
    const [editingAssignment, setEditingAssignment] = useState(null)

    // Filters & Pagination
    const [tableSearchTerm, setTableSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [pagination, setPagination] = useState({
        current: 1,
        limit: 10
    })

    // Selection
    const [selectedAssignmentIds, setSelectedAssignmentIds] = useState([])

    const breadcrumbItems = [
        { name: 'Báo cáo', path: '/reports/reports', icon: Book },
        { name: 'Phân quyền đánh giá', icon: Users }
    ]

    const normalizeReportIds = useCallback(() => {
        if (!reportIds) return []
        if (Array.isArray(reportIds)) {
            return reportIds.flatMap(id => id.split(',')).filter(Boolean)
        }
        return reportIds.split(',').filter(Boolean)
    }, [reportIds])

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
        if (!isLoading && user && !['admin', 'manager'].includes(user.role)) {
            toast.error('Bạn không có quyền truy cập trang này.')
            setTimeout(() => router.replace('/reports/reports'), 1500)
        }
    }, [user, isLoading, router])

    useEffect(() => {
        if (router.isReady && user && ['admin', 'manager'].includes(user.role)) {
            const ids = normalizeReportIds()
            if (ids.length === 0) {
                toast.error('Không có báo cáo nào được chọn.')
                setTimeout(() => router.replace('/reports/reports'), 1000)
                return
            }
            fetchInitialData(ids)
        }
    }, [router.isReady, user, normalizeReportIds])

    const fetchInitialData = async (ids) => {
        try {
            setLoading(true)
            const reportsData = await Promise.all(
                ids.map(id => apiMethods.reports.getById(id).catch(() => null))
            )
            const validReports = reportsData
                .map(res => res?.data?.data || res?.data)
                .filter(Boolean)
            
            setReports(validReports)

            if (validReports.length === 0) {
                toast.error('Không tìm thấy báo cáo hợp lệ.')
                setTimeout(() => router.push('/reports/reports'), 1000)
                return
            }
            
            await fetchExistingAssignments(validReports[0]._id)
            await fetchEvaluators()

        } catch (error) {
            console.error('Error init:', error)
            toast.error('Lỗi khi tải dữ liệu')
            setTimeout(() => router.push('/reports/reports'), 1000)
        } finally {
            setLoading(false)
        }
    }

    const fetchExistingAssignments = async (reportId) => {
        try {
            const res = await apiMethods.assignments.getAll({ reportId: reportId,  })
            if (res && res.data) {
                const fetchedAssignments = res.data.data.assignments || []
                setAssignments(fetchedAssignments.filter(a => ['accepted', 'in_progress', 'completed', 'pending'].includes(a.status)))
            }
        } catch (error) {
            console.error('Fetch assignments error:', error)
        }
    }

    const fetchEvaluators = async (search = '') => {
        try {
            setLoadingEvaluators(true)
            const params = {
                role: 'evaluator',
                status: 'active',
                limit: 50,
                search: search
            }
            const res = await api.get('/api/users', { params })
            if (res.data.success) {
                setEvaluators(res.data.data.users)
            }
        } catch (error) {
            console.error('Fetch evaluators error:', error)
        } finally {
            setLoadingEvaluators(false)
        }
    }

    // --- HANDLERS ---

    const handleOpenAddModal = () => {
        setEditingAssignment(null)
        setIsModalOpen(true)
        fetchEvaluators('')
    }

    const handleEditAssignment = (assignment) => {
        setEditingAssignment(assignment)
        setIsModalOpen(true)
    }

    const handleSaveAssignment = async (data) => {
        const { evaluators, deadline, priority, note, isUpdate, originalId } = data
        const reportId = reports[0]?._id

        if (isUpdate) {
            try {
                await apiMethods.assignments.update(originalId, {
                    deadline,
                    priority,
                    assignmentNote: note
                })
                toast.success('Đã cập nhật phân quyền thành công')
                await fetchExistingAssignments(reportId)
            } catch (error) {
                console.error('Update assignment error:', error)
                toast.error(error.response?.data?.message || 'Lỗi khi cập nhật phân quyền')
            }
        } else {
            if (!evaluators || evaluators.length === 0) {
                toast.error('Vui lòng chọn ít nhất một Kiểm định viên')
                return
            }

            const existingIds = new Set(assignments.map(a => String(a.evaluatorId._id || a.evaluatorId)))

            const newEvaluators = evaluators.filter(ev => !existingIds.has(String(ev._id)))

            if (newEvaluators.length === 0) {
                toast.error('Tất cả chuyên gia đã được phân công cho báo cáo này')
                return
            }

            const payload = newEvaluators.map(ev => ({
                reportId,
                evaluatorId: ev._id,
                deadline,
                priority,
                assignmentNote: note
            }))

            try {
                setSaving(true)
                const response = await apiMethods.assignments.bulkCreate({ assignments: payload })
                if (response.data?.success) {
                    const created = response.data.data?.created || payload.length
                    toast.success(`Đã lưu thành công ${created} phân quyền đánh giá`)
                    await fetchExistingAssignments(reportId)
                } else {
                    toast.error(response.data?.message || 'Lỗi khi lưu phân quyền')
                }
            } catch (error) {
                console.error('Create assignments error:', error)
                toast.error(error.response?.data?.message || 'Lỗi khi lưu phân quyền')
            } finally {
                setSaving(false)
            }
        }
    }

    const handleDeleteSingle = async (item) => {
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa phân quyền',
            message: 'Bạn có chắc chắn muốn xóa phân quyền này? Hành động này không thể hoàn tác.',
            confirmText: 'Xóa phân quyền',
            type: 'danger'
        })
        if (!confirmed) return

        if (item.isNew) {
            setPendingAssignments(prev => prev.filter(a => a.tempId !== item.tempId))
            toast.success('Đã xóa khỏi danh sách chờ')
        } else {
            try {
                await api.delete(`/api/assignments/${item._id}`)
                setAssignments(prev => prev.filter(a => a._id !== item._id))
                toast.success('Đã xóa phân quyền thành công')
            } catch (error) {
                console.error(error)
                toast.error('Lỗi khi xóa phân quyền')
            }
        }
        // Remove from selection if it was selected
        setSelectedAssignmentIds(prev => prev.filter(id => id !== (item._id || item.tempId)))
    }

    const handleBulkDelete = async () => {
        if (selectedAssignmentIds.length === 0) return
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa nhiều mục',
            message: `Bạn có chắc muốn xóa ${selectedAssignmentIds.length} mục đã chọn?`,
            confirmText: 'Xóa mục đã chọn',
            type: 'danger'
        })
        if (!confirmed) return

        setLoading(true)
        try {
            // Separate into new (pending) and existing assignments
            const idsToDelete = []
            const tempIdsToDelete = []

            selectedAssignmentIds.forEach(id => {
                if (typeof id === 'number') {
                    tempIdsToDelete.push(id)
                } else {
                    idsToDelete.push(id)
                }
            })

            // 1. Remove from pending local state
            if (tempIdsToDelete.length > 0) {
                setPendingAssignments(prev => prev.filter(a => !tempIdsToDelete.includes(a.tempId)))
            }

            // 2. Call API for existing assignments
            if (idsToDelete.length > 0) {
                 await Promise.all(idsToDelete.map(id => api.delete(`/api/assignments/${id}`)))
                 setAssignments(prev => prev.filter(a => !idsToDelete.includes(a._id)))
            }

            toast.success(`Đã xóa ${selectedAssignmentIds.length} mục thành công`)
            setSelectedAssignmentIds([])
        } catch (error) {
            console.error('Bulk delete error:', error)
            toast.error('Có lỗi xảy ra khi xóa nhiều mục')
        } finally {
            setLoading(false)
        }
    }

    const handleBulkSave = async () => {
        const allPending = pendingAssignments.map(item => ({
            reportId: reports[0]?._id,
            evaluatorId: item.evaluatorId._id,
            deadline: new Date(item.deadline).toISOString(),
            priority: item.priority,
            assignmentNote: item.assignmentNote
        }))

        // Also handle updates to existing assignments if needed (omitted for simplicity based on prompt focus)
        
        if (allPending.length === 0) {
            toast.info('Không có thay đổi nào để lưu')
            return
        }

        try {
            setSaving(true)
            const response = await apiMethods.assignments.bulkCreate({ assignments: allPending })
            
            if (response.data.success) {
                toast.success(`Đã lưu thành công ${response.data.data.created} phân quyền`)
                setPendingAssignments([])
                await fetchExistingAssignments(reports[0]?._id)
            }
        } catch (error) {
            console.error('Save error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi lưu phân quyền')
        } finally {
            setSaving(false)
        }
    }

    const handleExport = () => {
        toast.success('Đang xuất file danh sách...')
    }

    // --- DATA PROCESSING ---
    const currentReport = reports[0] || {}

    // ... (rest of the code remains the same)
    const combinedData = useMemo(() => {
        return [...pendingAssignments, ...assignments]
    }, [assignments, pendingAssignments])

    const filteredData = useMemo(() => {
        let result = combinedData

        if (tableSearchTerm) {
            result = result.filter(item => 
                item.evaluatorId?.fullName?.toLowerCase().includes(tableSearchTerm.toLowerCase()) ||
                item.evaluatorId?.email?.toLowerCase().includes(tableSearchTerm.toLowerCase())
            )
        }

        if (statusFilter !== 'all') {
            result = result.filter(item => item.status === statusFilter)
        }

        return result
    }, [combinedData, tableSearchTerm, statusFilter])

    const paginatedData = useMemo(() => {
        const startIndex = (pagination.current - 1) * pagination.limit
        return filteredData.slice(startIndex, startIndex + pagination.limit)
    }, [filteredData, pagination])

    const totalPages = Math.ceil(filteredData.length / pagination.limit)

    // --- SELECTION LOGIC ---
    const toggleSelectAssignment = (id) => {
        setSelectedAssignmentIds(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        )
    }

    const toggleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = paginatedData.map(item => item.isNew ? item.tempId : item._id)
            setSelectedAssignmentIds(prev => {
                const newIds = allIds.filter(id => !prev.includes(id))
                return [...prev, ...newIds]
            })
        } else {
            const currentPageIds = paginatedData.map(item => item.isNew ? item.tempId : item._id)
            setSelectedAssignmentIds(prev => prev.filter(id => !currentPageIds.includes(id)))
        }
    }

    const isAllSelected = useMemo(() => {
        if (paginatedData.length === 0) return false
        const currentPageIds = paginatedData.map(item => item.isNew ? item.tempId : item._id)
        return currentPageIds.every(id => selectedAssignmentIds.includes(id))
    }, [paginatedData, selectedAssignmentIds])

    // Component Pagination
    const Pagination = () => (
        <div className="bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between sm:px-6 border-t border-gray-200 dark:border-white/40">
            <div className="flex items-center gap-4">
                <div className="relative">
                    <select
                        value={pagination.limit}
                        onChange={(e) => {
                            setPagination(prev => ({ ...prev, limit: Number(e.target.value), current: 1 }))
                        }}
                        className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                    >
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="50">50</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>

                <div className="text-sm text-gray-700 dark:text-slate-300">
                    Tổng số: <span className="font-bold">{filteredData.length}</span>.
                    <span className="hidden sm:inline ml-1">
                        Hiển thị {filteredData.length > 0 ? ((pagination.current - 1) * pagination.limit) + 1 : 0} - {Math.min(pagination.current * pagination.limit, filteredData.length)}
                    </span>
                </div>
            </div>

            <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: 1 }))}
                    disabled={pagination.current === 1}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </button>
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: Math.max(1, prev.current - 1) }))}
                    disabled={pagination.current === 1}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>

                {/* Simplified page numbers */}
                <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 dark:text-slate-200 ring-1 ring-inset ring-gray-300 dark:ring-white/10 focus:outline-offset-0 bg-white dark:bg-slate-950">
                    {pagination.current} / {totalPages || 1}
                </span>

                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: Math.min(totalPages, prev.current + 1) }))}
                    disabled={pagination.current >= totalPages}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: totalPages }))}
                    disabled={pagination.current >= totalPages}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                >
                    <ChevronsRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    )

    if (isLoading || loading) {
        return (
            <Layout breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6 pb-20">
                
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Phân quyền báo cáo"
                    subtitle={currentReport?.code}
                    icon={Users}
                    actions={
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={ChevronLeft}
                                label="Quay lại"
                                onClick={() => router.back()}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Download}
                                label="Export"
                                onClick={handleExport}
                            />
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Thêm chuyên gia"
                                onClick={handleOpenAddModal}
                            />
                        </>
                    }
                />

                {/* --- TOOLBAR: SEARCH & FILTER --- */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-4">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex-1 w-full relative">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
                            <input
                                type="text"
                                value={tableSearchTerm}
                                onChange={(e) => {
                                    setTableSearchTerm(e.target.value)
                                    setPagination(prev => ({ ...prev, current: 1 }))
                                }}
                                placeholder="Tìm kiếm chuyên gia..."
                                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500/60 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                            />
                        </div>
                        <div className="w-full md:w-auto min-w-[200px] relative">
                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Filter className="h-4 w-4 text-gray-400 dark:text-slate-400" />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value)
                                    setPagination(prev => ({ ...prev, current: 1 }))
                                }}
                                className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500/60 appearance-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 cursor-pointer"
                            >
                                <option value="all">Tất cả trạng thái</option>
                                {Object.entries(STATUS_LABELS).map(([key, info]) => (
                                    <option key={key} value={key}>{info.label}</option>
                                ))}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                                <ChevronDown className="h-4 w-4" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- SELECTION BAR --- */}
                {selectedAssignmentIds.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-blue-100 dark:border-white/40 px-4 py-3 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                        <div className="text-sm text-gray-700 dark:text-slate-300">
                            Đã chọn <span className="font-semibold text-blue-600 dark:text-blue-400">{selectedAssignmentIds.length}</span> chuyên gia
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleBulkDelete}
                                className="px-4 py-2 text-xs font-bold rounded-lg bg-red-500 text-white hover:bg-red-600 shadow-sm flex items-center gap-2"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Xóa {selectedAssignmentIds.length} mục
                            </button>
                        </div>
                    </div>
                )}

                {/* --- TABLE --- */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-gray-200 dark:border-white/5">
                            <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900">
                                <tr>
                                    <th className="px-3 py-4 text-center border border-gray-200 dark:border-white/5 w-12 align-middle">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 dark:bg-slate-800 dark:border-white/40"
                                            checked={isAllSelected}
                                            onChange={toggleSelectAll}
                                        />
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 w-12 align-middle">
                                        STT
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                        Tên Kiểm định viên
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                        Ngày giao nhiệm vụ
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                        Nội dung đánh giá
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                        Trạng thái
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                {paginatedData.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-900">
                                            <div className="flex flex-col items-center justify-center">
                                                <Users className="w-10 h-10 text-gray-300 dark:text-slate-600 mb-2" />
                                                <p className="font-medium">Chưa có dữ liệu hiển thị</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedData.map((row, idx) => {
                                        const isNew = row.isNew
                                        const id = isNew ? row.tempId : row._id
                                        const name = row.evaluatorId?.fullName || 'N/A'
                                        const assignedAt = row.assignedAt || row.createdAt || row.deadline
                                        const dateObj = assignedAt ? new Date(assignedAt) : null
                                        const dateDisplayLine1 = dateObj ? dateObj.toLocaleTimeString('vi-VN') : '-'
                                        const dateDisplayLine2 = dateObj ? dateObj.toLocaleDateString('vi-VN') : ''

                                        const note = row.assignmentNote || row.note || 'Chưa có nội dung'
                                        const status = row.status || 'pending'
                                        const realIndex = (pagination.current - 1) * pagination.limit + idx + 1
                                        const isSelected = selectedAssignmentIds.includes(id)

                                        return (
                                            <tr 
                                                key={id} 
                                                className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50 dark:hover:from-white/5 dark:hover:to-white/5 transition-all ${isNew ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}
                                            >
                                                <td className="px-3 py-4 text-center border border-gray-200 dark:border-white/5 align-middle">
                                                    <input
                                                        type="checkbox"
                                                        className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 dark:bg-slate-800 dark:border-white/40"
                                                        checked={isSelected}
                                                        onChange={() => toggleSelectAssignment(id)}
                                                    />
                                                </td>
                                                <td className="px-3 py-4 text-center text-sm text-gray-600 dark:text-slate-400 border border-gray-200 dark:border-white/5 align-middle font-medium">
                                                    {realIndex}
                                                </td>
                                                <td className="px-4 py-4 border border-gray-200 dark:border-white/5 align-middle">
                                                    <div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-100">{name}</div>
                                                        <div className="text-xs text-gray-500 dark:text-slate-400">{row.evaluatorId?.email}</div>
                                                        {isNew && <span className="inline-block px-1.5 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 text-[10px] font-bold rounded mt-0.5">Mới</span>}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-center border border-gray-200 dark:border-white/5 align-middle">
                                                    <div className="text-sm text-gray-700 dark:text-slate-300 leading-tight">
                                                        <div>{dateDisplayLine1}</div>
                                                        {dateDisplayLine2 && <div className="text-xs text-gray-500 dark:text-slate-500">{dateDisplayLine2}</div>}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-4 border border-gray-200 dark:border-white/5 align-middle">
                                                    <div className="max-w-[200px] truncate text-sm text-gray-600 dark:text-slate-400" title={note}>
                                                        {note}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-center border border-gray-200 dark:border-white/5 align-middle">
                                                    {STATUS_LABELS[status] ? (
                                                        <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${STATUS_LABELS[status].color}`}>
                                                            {STATUS_LABELS[status].label}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-500 dark:text-slate-500 text-xs">Unknown</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-center border border-gray-200 dark:border-white/5 align-middle">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <ActionButton
                                                            icon={Eye}
                                                            variant="default"
                                                            size="sm"
                                                            title="Xem chi tiết"
                                                            onClick={() => {
                                                                toast.error('Tính năng đánh giá đã bị vô hiệu hóa')
                                                            }}
                                                        />
                                                        <ActionButton
                                                            icon={Edit}
                                                            variant="edit"
                                                            size="sm"
                                                            title="Chỉnh sửa"
                                                            onClick={() => handleEditAssignment(row)}
                                                        />
                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            title="Xóa"
                                                            onClick={() => handleDeleteSingle(row)}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination />
                </div>

                {/* --- FLOATING SAVE BAR --- */}
                {pendingAssignments.length > 0 && (
                    <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 p-4 shadow-[0_-4px_15px_-3px_rgba(0,0,0,0.1)] dark:shadow-black/50 flex justify-end items-center z-40 max-w-full">
                        <div className="max-w-7xl mx-auto w-full flex justify-end items-center gap-4">
                            <div className="text-gray-600 dark:text-slate-300 text-sm font-medium">
                                Bạn có <span className="text-blue-600 dark:text-blue-400 font-bold">{pendingAssignments.length}</span> thay đổi chưa lưu
                            </div>
                            <button
                                onClick={handleBulkSave}
                                disabled={saving}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-70"
                            >
                                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                Lưu thay đổi
                            </button>
                        </div>
                    </div>
                )}

                <AddReviewerModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveAssignment}
                    evaluators={evaluators}
                    loadingEvaluators={loadingEvaluators}
                    onSearchEvaluator={fetchEvaluators}
                    editingAssignment={editingAssignment}
                />
            </div>
        </Layout>
    )
}