import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import {
    Plus, Search, Trash2, Edit2, RefreshCw, Filter, CheckCircle, AlertCircle, Clock,
    FileText, Eye, LayoutGrid, List, Calendar, User, Download,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CheckSquare, ChevronDown, X
} from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { formatDate } from '../../utils/helpers'
import * as XLSX from 'xlsx'
import TaskModal from './TaskModal'
import TaskReview from './TaskReview'
import TaskDetail from './TaskDetail'

import { ActionButton } from '../ActionButtons'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import ReportSelectionModal from '../reports/ReportSelectionModal'
import ReportDetailPopup from '../reports/ReportDetailPopup'
import { useAuth } from '../../contexts/AuthContext'
import { setSelectedAcademicYear as setSelectedAcademicYearHeader, clearSelectedAcademicYear } from '../../utils/academicYear'
import { confirmModal } from '../common/ConfirmModal'

export default function TaskList({ mode, hideTabs = false }) {
    const router = useRouter()
    const { user } = useAuth()

    const [activeTab, setActiveTab] = useState(mode === 'assigned' ? 'assigned' : 'created')
    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(false)
    const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [reportType, setReportType] = useState('')
    const [programIdFilter, setProgramIdFilter] = useState('')
    const [standardIdFilter, setStandardIdFilter] = useState('')
    const [criteriaIdFilter, setCriteriaIdFilter] = useState('')
    const [createdFrom, setCreatedFrom] = useState('')
    const [createdTo, setCreatedTo] = useState('')
    const [dueFrom, setDueFrom] = useState('')
    const [dueTo, setDueTo] = useState('')
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

    const [showTaskModal, setShowTaskModal] = useState(false)
    const [showTaskReview, setShowTaskReview] = useState(false)
    const [showTaskDetail, setShowTaskDetail] = useState(false)
    const [selectedTask, setSelectedTask] = useState(null)
    const [showAssigneeModal, setShowAssigneeModal] = useState(false)
    const [assigneeTask, setAssigneeTask] = useState(null)
    const [standards, setStandards] = useState([])
    const [criterias, setCriterias] = useState([])
    const [programs, setPrograms] = useState([])

    const [selectedTaskIds, setSelectedTaskIds] = useState([])

    const [showReportSelection, setShowReportSelection] = useState(false)
    const [reportContext, setReportContext] = useState(null)
    const [selectedReportDetailId, setSelectedReportDetailId] = useState(null)
    const [viewMode, setViewMode] = useState('list')
    const [editingLoading, setEditingLoading] = useState(false)
    const [limit, setLimit] = useState(20)
    const [showExportMenu, setShowExportMenu] = useState(false)
    const [taskReportCounts, setTaskReportCounts] = useState({})

    const [academicYears, setAcademicYears] = useState([])
    const [academicYearFilter, setAcademicYearFilter] = useState('')
    const [currentAcademicYear, setCurrentAcademicYear] = useState(null)

    const [programSubCycles, setProgramSubCycles] = useState([])
    const [programSubCycleIdFilter, setProgramSubCycleIdFilter] = useState('')

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const userId = user?._id || ''

    useEffect(() => {
        if (!router.isReady) return

        const taskIdFromQuery = typeof router.query?.taskId === 'string' ? router.query.taskId : ''
        const actionFromQuery = typeof router.query?.action === 'string' ? router.query.action : ''
        if (!taskIdFromQuery) return

        if (actionFromQuery === 'writeReport') {
            if (showReportSelection) return
        } else {
            if (showTaskDetail) return
        }

        if (activeTab !== 'assigned') {
            setActiveTab('assigned')
        }

        const openTaskAction = async () => {
            try {
                const existing = Array.isArray(tasks)
                    ? tasks.find((t) => String(t?._id || t?.id) === String(taskIdFromQuery))
                    : null

                const openForTask = (task) => {
                    if (!task) return
                    if (actionFromQuery === 'writeReport') {
                        handleWriteReport(task)
                        return
                    }
                    setSelectedTask(task)
                    setShowTaskDetail(true)
                }

                if (existing) {
                    openForTask(existing)
                    return
                }

                const res = await apiMethods.tasks.getById(taskIdFromQuery)
                const fullTask = res?.data?.data || res?.data || null
                openForTask(fullTask)
            } catch (error) {
                console.error('Auto open task detail error:', error)
                toast.error('Không tải được chi tiết nhiệm vụ')
            } finally {
                const nextQuery = { ...(router.query || {}) }
                delete nextQuery.taskId
                delete nextQuery.action
                router.replace({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true })
            }
        }

        openTaskAction()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query?.taskId, router.query?.action])

    useEffect(() => {
        if (!router.isReady) return

        const fromQuery = typeof router.query?.programId === 'string' ? router.query.programId : ''
        let fromStorage = ''
        if (typeof window !== 'undefined') {
            try {
                fromStorage = window.localStorage.getItem('selectedProgramId') || ''
            } catch {
            }
        }

        if (fromQuery) {
            setProgramIdFilter((prev) => (prev === fromQuery ? prev : fromQuery))
            return
        }

        const preferred = fromStorage
        if (preferred && !programIdFilter) {
            setProgramIdFilter(preferred)
        }
    }, [router.isReady, router.query?.programId])

    useEffect(() => {
        if (!programIdFilter) return
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem('selectedProgramId', String(programIdFilter))
        } catch {
        }
    }, [programIdFilter])

    const FilterDropdown = ({ value, onChange, placeholder, options }) => {
        const [isOpen, setIsOpen] = useState(false)

        const selected = options.find(o => o.value === value)

        return (
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(prev => !prev)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900 text-sm flex items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                >
                    <span className={`truncate ${!selected ? 'text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-200'}`}>
                        {selected ? selected.label : placeholder}
                    </span>
                    <ChevronDown className="w-4 h-4 ml-2 text-gray-400 dark:text-slate-400" />
                </button>

                {isOpen && (
                    <div className="absolute left-0 right-0 mt-2 w-full bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-white/40 max-h-64 overflow-auto z-30">
                        <button
                            type="button"
                            onClick={() => {
                                onChange('')
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-slate-700 ${ !selected ? 'text-sky-600 dark:text-sky-400 font-medium bg-sky-50/60 dark:bg-sky-500/20' : 'text-gray-700 dark:text-slate-300'}`}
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
                                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-slate-700 ${ value === opt.value ? 'text-sky-600 dark:text-sky-400 font-medium bg-sky-50/60 dark:bg-sky-500/20' : 'text-gray-700 dark:text-slate-300'}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        )
    }

    useEffect(() => {
        const programIdFromQuery = typeof router.query?.programId === 'string' ? router.query.programId : ''
        if (programIdFromQuery) {
            if (!programIdFilter) return
            if (String(programIdFilter) !== String(programIdFromQuery)) return
        }

        if (pagination && pagination.current !== undefined) {
            loadTasks(pagination.current)
        }
    }, [
        activeTab,
        pagination.current,
        search,
        status,
        reportType,
        limit,
        academicYearFilter,
        programIdFilter,
        standardIdFilter,
        criteriaIdFilter,
        createdFrom,
        createdTo,
        dueFrom,
        dueTo
    ])

    useEffect(() => {
        fetchStandardsAndCriteria()
        fetchPrograms()
        fetchAcademicYears()
    }, [])

    useEffect(() => {
        fetchProgramSubCycles()
    }, [programIdFilter, academicYearFilter])

    useEffect(() => {
        if (!programSubCycleIdFilter) return
        const exists = Array.isArray(programSubCycles)
            && programSubCycles.some(sc => String(sc?._id || sc?.id) === String(programSubCycleIdFilter))
        if (!exists) {
            setProgramSubCycleIdFilter('')
        }
    }, [programSubCycles])

    const fetchAcademicYears = async () => {
        try {
            const [currentRes, listRes] = await Promise.all([
                apiMethods.academicYears.getCurrent().catch(() => null),
                apiMethods.academicYears.getAllList().catch(() => null)
            ])

            const currentYear = currentRes?.data?.data || currentRes?.data || null
            setCurrentAcademicYear(currentYear || null)

            const listPayload = listRes?.data?.data || listRes?.data || []
            const list = Array.isArray(listPayload) ? listPayload : (listPayload?.academicYears || listPayload?.items || [])
            setAcademicYears(Array.isArray(list) ? list : [])

            if (typeof window !== 'undefined') {
                try {
                    const stored = window.localStorage.getItem('selected_academic_year')
                    if (stored) {
                        const parsed = JSON.parse(stored)
                        const storedId = parsed?._id || parsed?.id
                        if (storedId) {
                            setAcademicYearFilter(String(storedId))
                        }
                    }
                } catch {
                }
            }
        } catch (error) {
            console.error('Fetch academic years error:', error)
            setAcademicYears([])
            setCurrentAcademicYear(null)
        }
    }

    useEffect(() => {
        if (!mode) return
        const nextTab = mode === 'assigned' ? 'assigned' : 'created'
        setActiveTab(nextTab)
        setPagination({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })

        if (nextTab === 'assigned') {
            setStandardIdFilter('')
            setCriteriaIdFilter('')
            setProgramSubCycleIdFilter('')
        }
    }, [mode])

    const getReportTypeLabel = (type) => {
        if (type === 'overall_tdg') return 'Tổng hợp TĐG'
        if (type === 'standard') return 'Tiêu chuẩn'
        if (type === 'criteria') return 'Tiêu chí'
        if (type === 'survey') return 'Khảo sát '
        return type || ''
    }

    const fetchStandardsAndCriteria = async () => {
        try {
            if (!academicYearFilter || !programSubCycleIdFilter) {
                setStandards([])
                setCriterias([])
                return
            }

            const standardsRes = await apiMethods.standards.getAll({
                programId: programIdFilter,
                programSubCycleId: programSubCycleIdFilter,
                status: 'active'
            })

            const standardsPayload = standardsRes?.data?.data
            const standardsList = standardsPayload?.standards || standardsPayload || []
            setStandards(Array.isArray(standardsList) ? standardsList : [])

            if (!standardIdFilter) {
                setCriterias([])
                return
            }

            const criteriasRes = await apiMethods.criteria.getAll({
                standardId: standardIdFilter,
                programSubCycleId: programSubCycleIdFilter,
                status: 'active'
            })

            const criteriasPayload = criteriasRes?.data?.data
            const criteriaData = criteriasPayload?.criterias || criteriasPayload?.criteria || criteriasPayload || []
            setCriterias(Array.isArray(criteriaData) ? criteriaData : [])
        } catch (error) {
            console.error('Fetch standards/criteria error:', error)
            setStandards([])
            setCriterias([])
        }
    }

    useEffect(() => {
        if (!programSubCycleIdFilter) {
            setStandards([])
            setCriterias([])
            setStandardIdFilter('')
            setCriteriaIdFilter('')
            return
        }
        fetchStandardsAndCriteria()
    }, [programSubCycleIdFilter, academicYearFilter])

    useEffect(() => {
        setCriteriaIdFilter('')
        fetchStandardsAndCriteria()
    }, [standardIdFilter])

    const fetchPrograms = async () => {
        try {
            const programsRes = await apiMethods.programs.getAll()
            setPrograms(programsRes.data?.data?.programs || programsRes.data?.data || [])
        } catch (error) {
            console.error('Fetch programs error:', error)
        }
    }

    const fetchProgramSubCycles = async () => {
        try {
            if (!programIdFilter) {
                setProgramSubCycles([])
                setProgramSubCycleIdFilter('')
                return
            }

            const params = {
                programId: programIdFilter,
                status: 'active'
            }

            if (academicYearFilter) {
                params.academicYearId = academicYearFilter
            }

            const res = await apiMethods.programSubCycles.getAll(params)
            const list = res?.data?.data || res?.data || []
            const pscItems = Array.isArray(list) ? list : []
            setProgramSubCycles(pscItems)

            // Tự động chọn Giai đoạn theo cấu hình chu kỳ (ưu tiên isCurrent = true, rồi đến item đầu tiên)
            if (!programSubCycleIdFilter && pscItems.length > 0) {
                const currentSubCycle = pscItems.find((sc) => sc?.isCurrent) || pscItems[0]
                const targetSubCycleId = currentSubCycle ? String(currentSubCycle._id || currentSubCycle.id || '') : ''
                if (targetSubCycleId) {
                    setProgramSubCycleIdFilter(targetSubCycleId)
                }
            }
        } catch (error) {
            console.error('Fetch program sub cycles error:', error)
            setProgramSubCycles([])
        }
    }

    const fetchReportCountsForTasks = async (taskList) => {
        if (!Array.isArray(taskList) || taskList.length === 0) {
            setTaskReportCounts({})
            return
        }

        try {
            const results = await Promise.all(
                taskList.map(async (task) => {
                    try {
                        const params = {
                            taskId: task._id,
                            reportType: task.reportType
                        }

                        if (activeTab === 'created') {
                            params.isTaskCreator = true
                        }

                        const res = await apiMethods.reports.getByTask(params)
                        const reportsData = res.data?.data?.reports || []
                        return { taskId: task._id, count: Array.isArray(reportsData) ? reportsData.length : 0 }
                    } catch (err) {
                        return { taskId: task._id, count: 0 }
                    }
                })
            )

            setTaskReportCounts((prev) => {
                const next = { ...prev }
                results.forEach(({ taskId, count }) => {
                    next[taskId] = count
                })
                return next
            })
        } catch (error) {
            console.error('Fetch report counts for tasks error:', error)
        }
    }

    const loadTasks = async (page = 1) => {
        try {
            setLoading(true)
            const params = {
                page: page,
                limit: limit,
                sortBy: 'createdAt',
                sortOrder: 'desc'
            }

            if (search) params.search = search
            if (status) params.status = status
            if (reportType) params.reportType = reportType
            if (academicYearFilter) params.academicYearId = academicYearFilter
            if (programIdFilter) params.programId = programIdFilter
            if (programSubCycleIdFilter) params.programSubCycleId = programSubCycleIdFilter
            if (standardIdFilter) params.standardId = standardIdFilter
            if (criteriaIdFilter) params.criteriaId = criteriaIdFilter
            if (createdFrom) params.createdFrom = createdFrom
            if (createdTo) params.createdTo = createdTo
            if (dueFrom) params.dueFrom = dueFrom
            if (dueTo) params.dueTo = dueTo

            let response
            if (activeTab === 'created') {
                response = await apiMethods.tasks.getCreatedTasks(params)
            } else {
                response = await apiMethods.tasks.getAssignedTasks(params)
            }

            if (response.data.success) {
                const loadedTasks = response.data.data || []

                const paginationPayload = response.data.pagination || {}

                const hasTotal = typeof paginationPayload.total === 'number' && paginationPayload.total >= 0
                const total = hasTotal ? paginationPayload.total : loadedTasks.length
                const limitValue = paginationPayload.limit || limit || total || 1
                const pageValue = paginationPayload.page || 1

                const newPagination = {
                    current: pageValue,
                    pages: Math.max(1, Math.ceil(total / limitValue)),
                    total,
                    hasPrev: pageValue > 1,
                    hasNext: pageValue < Math.ceil(total / limitValue)
                }

                setTasks(loadedTasks)
                setPagination(newPagination)

                fetchReportCountsForTasks(loadedTasks)
            } else {
                setTasks([])
            }
        } catch (error) {
            toast.error('Không thể tải danh sách nhiệm vụ')
            setTasks([])
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id) => {
        const item = tasks.find(t => (t._id || t.id) === id)
        const nameText = item?.title || item?.name ? ` "${item.title || item.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa nhiệm vụ',
            message: `Bạn có chắc muốn xóa nhiệm vụ${nameText}? Hành động này cũng sẽ xóa báo cáo liên quan.`,
            confirmText: 'Xóa nhiệm vụ',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await apiMethods.tasks.delete(id)
            toast.success('Xóa thành công')
            if (tasks.length === 1 && pagination.current > 1) {
                loadTasks(pagination.current - 1)
            } else {
                loadTasks(pagination.current)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xóa thất bại')
        }
    }

    const handleBulkDelete = async () => {
        if (!selectedTaskIds.length) return
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa nhiều nhiệm vụ',
            message: `Bạn có chắc muốn xóa ${selectedTaskIds.length} nhiệm vụ đã chọn? Hành động này cũng sẽ xóa các báo cáo liên quan.`,
            confirmText: 'Xóa nhiệm vụ',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await Promise.all(selectedTaskIds.map(id => apiMethods.tasks.delete(id)))
            toast.success('Đã xóa các nhiệm vụ đã chọn')
            setSelectedTaskIds([])
            if (tasks.length === selectedTaskIds.length && pagination.current > 1) {
                loadTasks(pagination.current - 1)
            } else {
                loadTasks(pagination.current)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xóa thất bại')
        }
    }

    const handleExport = (format = 'csv') => {
        if (!tasks || tasks.length === 0) {
            toast.error('Không có dữ liệu để xuất')
            return
        }

        try {
            const headers = [
                'STT',
                'Mã nhiệm vụ',
                'Loại báo cáo',
                'Người giao',
                'Ngày tạo',
                'Hạn',
                'Người được giao',
                'Trạng thái'
            ]

            const rows = tasks.map((task, index) => {
                const createdAtStr = task.createdAt ? formatDate(task.createdAt, 'DD/MM/YYYY HH:mm') : ''
                const dueDateStr = task.dueDate ? formatDate(task.dueDate, 'DD/MM/YYYY HH:mm') : ''
                const assignedNames = Array.isArray(task.assignedTo)
                    ? task.assignedTo.map(u => u.fullName || '').filter(Boolean).join('; ')
                    : ''

                const reportTypeLabel = getReportTypeLabel(task.reportType)

                const statusLabelMap = {
                    pending: 'Nhiệm vụ mới',
                    in_progress: 'Đang thực hiện',
                    submitted: 'Đã nộp',
                    approved: 'Được phê duyệt',
                    rejected: 'Bị từ chối',
                    completed: 'Hoàn thành'
                }

                const statusLabel = statusLabelMap[task.status] || task.status || ''

                return [
                    ((pagination.current - 1) * limit) + index + 1,
                    task.taskCode || '',
                    reportTypeLabel,
                    task.createdBy?.fullName || '',
                    createdAtStr,
                    dueDateStr,
                    assignedNames,
                    statusLabel
                ]
            })

            const worksheetData = [headers, ...rows]

            if (format === 'xlsx') {
                const workbook = XLSX.utils.book_new()
                const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
                XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachNhiemVu')

                const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
                const blob = new Blob(
                    [wbout],
                    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
                )

                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                const dateStr = new Date().toISOString().slice(0, 10)

                link.href = url
                link.setAttribute('download', `danh-sach-nhiem-vu-${dateStr}.xlsx`)

                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                URL.revokeObjectURL(url)

                toast.success('Đã xuất danh sách nhiệm vụ (Excel)')
                return
            }

            // Export CSV (Mặc định và khi chọn CSV)
            const csvContent = worksheetData
                .map(row => row
                    .map(cell => {
                        const value = String(cell ?? '')
                        // Xử lý dấu phẩy (,) và dấu nháy kép (")
                        if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes(';')) {
                            return '"' + value.replace(/"/g, '""') + '"'
                        }
                        return value
                    })
                    .join(',')
                )
                .join('\n')

            const csvWithBom = '\uFEFF' + csvContent // Thêm BOM UTF-8

            const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            const dateStr = new Date().toISOString().slice(0, 10)
            const ext = 'csv'
            link.href = url
            link.setAttribute('download', `danh-sach-nhiem-vu-${dateStr}.${ext}`)

            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)

            toast.success(`Đã xuất danh sách nhiệm vụ (${ext.toUpperCase()})`)
        } catch (error) {
            console.error('Export tasks error:', error)
            toast.error('Xuất danh sách nhiệm vụ thất bại')
        }
    }

    const handleWriteReport = (task) => {
        setReportContext({
            taskId: task._id,
            reportType: task.reportType,
            standardId: task.standardId?._id || task.standardId,
            criteriaId: task.criteriaId?._id || task.criteriaId,
            programId: task.programId?._id || task.programId
        })
        setShowReportSelection(true)
    }

    const handleCreateNewReport = () => {
        router.push({
            pathname: '/reports/create',
            query: {
                taskId: reportContext.taskId,
                reportType: reportContext.reportType,
                standardId: reportContext.standardId,
                criteriaId: reportContext.criteriaId,
                programId: reportContext.programId,
                forceModal: true,
                returnUrl: router.asPath,
            }
        })
        setShowReportSelection(false)
        setReportContext(null)
    }

    const handleSelectExistingReport = (reportId) => {
        setSelectedReportDetailId(reportId)
        setShowReportSelection(false)
        setReportContext(null)
    }

    const getReportStats = (task) => {
        const total = task.assignedTo?.length || 0

        const reportCount = taskReportCounts[task._id] || 0

        const statusSubmitted = ['submitted', 'completed', 'approved'].includes(task.status)

        const hasSubmittedReport = reportCount > 0 || statusSubmitted

        const submitted = hasSubmittedReport ? 1 : 0

        return { submitted, total }
    }

    const isReporter = userRoles.includes('reporter')
    const isManagerOrAdmin = userRoles.includes('manager') || userRoles.includes('admin')
    const isCreatedTab = activeTab === 'created'

    const isTaskOverdue = (task, hasSubmission = false) => {
        if (!task?.dueDate) return false
        const due = new Date(task.dueDate)
        if (Number.isNaN(due.getTime())) return false

        // Quá hạn được hiểu theo thời điểm nộp:
        // - Nếu đã nộp: submittedAt > dueDate
        // - Nếu chưa nộp: now > dueDate
        const submittedAtRaw = task?.submittedAt
        if (submittedAtRaw) {
            const submittedAt = new Date(submittedAtRaw)
            if (!Number.isNaN(submittedAt.getTime())) {
                return submittedAt.getTime() > due.getTime()
            }
        }

        // Nếu đã có submission nhưng thiếu submittedAt thì fallback theo updatedAt
        // để vẫn hiển thị "Quá hạn" khi nộp muộn.
        if (hasSubmission) {
            const fallbackTimeRaw = task?.updatedAt
            if (fallbackTimeRaw) {
                const fallbackTime = new Date(fallbackTimeRaw)
                if (!Number.isNaN(fallbackTime.getTime())) {
                    return fallbackTime.getTime() > due.getTime()
                }
            }
            return false
        }

        return Date.now() > due.getTime()
    }

    const getTaskStatusNode = (task) => {
        const icons = {
            pending: <Clock className="w-3 h-3 mr-1" />,
            in_progress: <Clock className="w-3 h-3 mr-1" />,
            submitted: <CheckCircle className="w-3 h-3 mr-1" />,
            approved: <CheckCircle className="w-3 h-3 mr-1" />,
            rejected: <AlertCircle className="w-3 h-3 mr-1" />,
            completed: <CheckCircle className="w-3 h-3 mr-1" />
        }
        const statuses = {
            pending: 'Chờ xử lý',
            in_progress: 'Đang thực hiện',
            submitted: 'Đã nộp',
            approved: 'Được phê duyệt',
            rejected: 'Bị từ chối',
            completed: 'Hoàn thành'
        }
        const colors = {
            pending: 'bg-yellow-100 text-yellow-700 border border-yellow-300 dark:bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-500/30',
            in_progress: 'bg-sky-100 text-sky-700 border border-sky-300 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/30',
            submitted: 'bg-cyan-100 text-cyan-700 border border-cyan-300 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/30',
            approved: 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30',
            rejected: 'bg-red-100 text-red-700 border border-red-300 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30',
            completed: 'bg-emerald-100 text-emerald-700 border border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
        }

        const reportCount = taskReportCounts?.[task?._id] || 0
        const hasSubmission = reportCount > 0 || ['submitted', 'approved', 'rejected', 'completed'].includes(task?.status)
        const overdue = isTaskOverdue(task, hasSubmission)
        const overdueNoSubmission = overdue && !hasSubmission

        const mainStatus = overdueNoSubmission ? 'overdue' : (task?.status || '')
        const mainLabel = overdueNoSubmission ? 'Quá hạn' : (statuses[task?.status] || task?.status)

        const mainColor = overdueNoSubmission
            ? 'bg-orange-100 text-orange-700 border border-orange-300 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30'
            : (colors[task?.status] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300')

        const mainIcon = overdueNoSubmission ? <AlertCircle className="w-3 h-3 mr-1" /> : (icons[task?.status] || null)

        return (
            <div className="flex flex-col items-center justify-center">
                <div className={`flex items-center justify-center px-2.5 py-1 text-xs font-bold rounded-lg border whitespace-nowrap ${mainColor}`}>
                    {mainIcon}
                    {mainLabel}
                </div>
                {overdue && hasSubmission && (
                    <div className="mt-1 text-[11px] font-semibold text-orange-700 dark:text-orange-400">Quá hạn</div>
                )}
            </div>
        )
    }

    const renderDateTime = (value) => {
        if (!value) return '-'

        const dateObj = new Date(value)
        if (Number.isNaN(dateObj.getTime())) return '-'

        const timeString = dateObj.toLocaleTimeString('vi-VN', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        })

        return (
            <div className="flex flex-col leading-tight text-center">
                <span>{timeString}</span>
                <span className="text-xs text-gray-500 dark:text-slate-400">{formatDate(value)}</span>
            </div>
        )
    }

    const renderCreatedAt = (createdAt) => {
        return renderDateTime(createdAt)
    }

    const renderDeadline = (dueDate) => {
        return renderDateTime(dueDate)
    }

    const handleEditTask = async (task) => {
        try {
            setEditingLoading(true)
            const response = await apiMethods.tasks.getById(task._id)
            const fullTask = response.data.data || task
            setSelectedTask(fullTask)
            setShowTaskModal(true)
        } catch (error) {
            console.error('Load task detail error:', error)
            toast.error('Không tải được chi tiết nhiệm vụ')
            setSelectedTask(task)
            setShowTaskModal(true)
        } finally {
            setEditingLoading(false)
        }
    }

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
                                setPagination(prev => ({ ...prev, current: 1 }))
                            }}
                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-sky-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                        >
                            <option value="5">5</option>
                            <option value="20">20</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                            <option value="200">200</option>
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
                        onClick={() => setPagination({ ...pagination, current: 1 })}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang đầu"
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => setPagination({ ...pagination, current: currentPage - 1 })}
                        disabled={!pagination.hasPrev}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang trước"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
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
                                onClick={() => typeof page === 'number' && setPagination({ ...pagination, current: page })}
                                disabled={page === '...'}
                                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${ page === currentPage
                                        ? 'z-10 bg-gradient-to-r from-sky-400 to-sky-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ring-sky-500'
                                        : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'}`}
                            >
                                {page}
                            </button>
                        ))
                    })()}
                    <button
                        onClick={() => setPagination({ ...pagination, current: currentPage + 1 })}
                        disabled={!pagination.hasNext}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang sau"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => setPagination({ ...pagination, current: totalPages })}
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

    return (
        <div className="space-y-6">
            {showAssigneeModal && assigneeTask && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-gradient-to-r from-sky-500 to-sky-600 dark:from-slate-800 dark:to-slate-900">
                            <div>
                                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                    <User className="w-5 h-5" />
                                    Người được giao
                                </h2>
                                <p className="text-xs text-sky-100 dark:text-slate-300 mt-0.5">
                                    Nhiệm vụ: <span className="font-semibold">[{assigneeTask.taskCode}]</span>
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setShowAssigneeModal(false)
                                    setAssigneeTask(null)
                                }}
                                className="w-10 h-10 bg-white/20 dark:bg-white/10 rounded-xl flex items-center justify-center text-white hover:bg-white/30 dark:hover:bg-white/20 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
                            <div className="text-sm text-gray-600 dark:text-slate-300">
                                <span className="font-medium">Danh sách người được giao:</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {assigneeTask.assignedTo?.length ? (
                                    assigneeTask.assignedTo.map(user => (
                                        <span
                                            key={user._id}
                                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/20 text-xs font-medium shadow-sm"
                                        >
                                            <User className="w-3.5 h-3.5" />
                                            <span className="max-w-[200px] truncate" title={user.fullName || ''}>
                                                {user.fullName || '-'}
                                            </span>
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-sm text-gray-500 dark:text-slate-400">Chưa có người được giao.</span>
                                )}
                            </div>

                            <div className="mt-2 rounded-xl bg-sky-50 dark:bg-sky-900/40 border border-sky-200 dark:border-sky-500/30 px-4 py-3 text-xs text-sky-800 dark:text-sky-200 flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                <p>
                                    Để thay đổi danh sách người được giao (thêm / bớt người), hãy sử dụng chức năng
                                    <span className="font-semibold"> Chỉnh sửa nhiệm vụ</span> trong bảng nhiệm vụ.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showReportSelection && reportContext && (
                <ReportSelectionModal
                    isOpen={showReportSelection}
                    taskId={reportContext.taskId}
                    reportType={reportContext.reportType}
                    standardId={reportContext.standardId}
                    criteriaId={reportContext.criteriaId}
                    programId={reportContext.programId}
                    onCreateNew={handleCreateNewReport}
                    onSelectExisting={handleSelectExistingReport}
                    onClose={() => {
                        setShowReportSelection(false)
                        setReportContext(null)
                    }}
                />
            )}

            {selectedReportDetailId && (
                <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <ReportDetailPopup
                        reportId={String(selectedReportDetailId)}
                        onClose={() => setSelectedReportDetailId(null)}
                        show
                    />
                </div>
            )}

            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Quản lý Nhiệm vụ"
                icon={CheckCircle}
                actions={
                    <>
                        <div className="relative">
                            <PageHeaderButton
                                variant="secondary"
                                icon={Download}
                                label="Export"
                                onClick={() => setShowExportMenu(prev => !prev)}
                            />
                            {showExportMenu && (
                                <div className="absolute right-0 mt-2 w-32 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 py-1 z-20">
                                    <button
                                        className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-slate-700 rounded-t-xl"
                                        onClick={() => {
                                            handleExport('csv')
                                            setShowExportMenu(false)
                                        }}
                                    >
                                        CSV
                                    </button>
                                    <button
                                        className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-slate-700 rounded-b-xl"
                                        onClick={() => {
                                            handleExport('xlsx')
                                            setShowExportMenu(false)
                                        }}
                                    >
                                        Excel
                                    </button>
                                </div>
                            )}
                        </div>

                        {isCreatedTab && isManagerOrAdmin && (
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Thêm Nhiệm vụ"
                                onClick={() => {
                                    setSelectedTask(null)
                                    setShowTaskModal(true)
                                }}
                            />
                        )}
                    </>
                }
            />

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40">
                {!hideTabs && (
                    <div className="p-2 border-b border-gray-100 dark:border-white/40 flex gap-1 bg-gray-50 dark:bg-slate-800/50 rounded-t-xl">
                        <button
                            onClick={() => {
                                setActiveTab('created')
                                setPagination({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })
                            }}
                            className={`flex-1 px-6 py-3 font-semibold text-sm rounded-xl transition-all ${ isCreatedTab
                                    ? 'bg-gradient-to-r from-sky-400 to-sky-600 text-white shadow-md'
                                    : 'text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400'}`}
                        >
                            Nhiệm vụ đã giao
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('assigned')
                                setPagination({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })
                            }}
                            className={`flex-1 px-6 py-3 font-semibold text-sm rounded-xl transition-all ${ !isCreatedTab
                                    ? 'bg-gradient-to-r from-sky-400 to-sky-600 text-white shadow-md'
                                    : 'text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400'}`}
                        >
                            Nhiệm vụ được giao
                        </button>
                    </div>
                )}

                <div className="p-6 space-y-4">
                    <div className="flex flex-col lg:flex-row gap-4 justify-between">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
                                />
                            </div>

                            <FilterDropdown
                                value={status}
                                onChange={setStatus}
                                placeholder="Tất cả trạng thái"
                                options={[
                                    { value: 'pending', label: 'Chờ xử lý' },
                                    { value: 'in_progress', label: 'Đang thực hiện' },
                                    { value: 'submitted', label: 'Đã nộp' },
                                    { value: 'approved', label: 'Được phê duyệt' },
                                    { value: 'rejected', label: 'Bị từ chối' },
                                    { value: 'completed', label: 'Hoàn thành' },
                                ]}
                            />

                            <FilterDropdown
                                value={reportType}
                                onChange={setReportType}
                                placeholder="Tất cả loại báo cáo"
                                options={[
                                    { value: 'overall_tdg', label: 'Tổng hợp TĐG' },
                                    { value: 'standard', label: 'Tiêu chuẩn' },
                                    { value: 'criteria', label: 'Tiêu chí' },
                                    { value: 'survey', label: 'Khảo sát ' },
                                ]}
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setShowAdvancedFilters(prev => !prev)}
                                className="px-4 py-2.5 border-2 border-sky-200 dark:border-sky-500/50 text-sky-600 dark:text-sky-400 bg-white dark:bg-slate-800 rounded-xl hover:bg-sky-50 dark:hover:bg-sky-500/10 hover:shadow-md transition-all flex items-center justify-center gap-2 font-medium h-[46px]"
                            >
                                <Filter className="w-4 h-4" />
                                <span>Tìm kiếm nâng cao</span>
                            </button>

                            {selectedTaskIds.length > 0 && (
                                <button
                                    onClick={handleBulkDelete}
                                    className="px-4 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-medium h-[46px]"
                                >
                                    <Trash2 size={18} />
                                    Xóa đã chọn ({selectedTaskIds.length})
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    setSearch('')
                                    setStatus('')
                                    setReportType('')
                                    setAcademicYearFilter('')
                                    try {
                                        clearSelectedAcademicYear()
                                    } catch {
                                    }
                                    setProgramIdFilter('')
                                    setProgramSubCycleIdFilter('')
                                    setStandardIdFilter('')
                                    setCriteriaIdFilter('')
                                    setCreatedFrom('')
                                    setCreatedTo('')
                                    setDueFrom('')
                                    setDueTo('')
                                }}
                                className="px-4 py-2.5 bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-xl hover:shadow-lg hover:shadow-sky-500/25 hover:scale-105 transition-all flex items-center justify-center gap-2 font-medium h-[46px]"
                            >
                                <RefreshCw size={18} />
                                Xóa bộ lọc
                            </button>

                            <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[46px] shrink-0">
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-sky-400 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                    title="Dạng danh sách"
                                >
                                    <List className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-sky-400 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                    title="Dạng lưới"
                                >
                                    <LayoutGrid className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {showAdvancedFilters && (
                        <div className="mt-2 bg-gray-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-4 animate-in fade-in duration-300">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <FilterDropdown
                                    value={academicYearFilter}
                                    onChange={(val) => {
                                        setAcademicYearFilter(val)
                                        if (!val) {
                                            try {
                                                clearSelectedAcademicYear()
                                            } catch {
                                            }
                                            return
                                        }
                                        try {
                                            setSelectedAcademicYearHeader({ _id: val })
                                        } catch {
                                        }
                                    }}
                                    placeholder="Chọn Chu kỳ"
                                    options={(academicYears || []).map((y) => ({
                                        value: String(y?._id || y?.id),
                                        label: y?.code ? `${y.name} (${y.code})` : (y?.name || 'Chu kỳ')
                                    }))}
                                />

                                <FilterDropdown
                                    value={programSubCycleIdFilter}
                                    onChange={setProgramSubCycleIdFilter}
                                    placeholder="Tất cả Giai đoạn"
                                    options={(programSubCycles || []).map(sc => ({ value: sc._id, label: sc.name }))}
                                />

                                <FilterDropdown
                                    value={standardIdFilter}
                                    onChange={setStandardIdFilter}
                                    placeholder="Tất cả tiêu chuẩn"
                                    options={standards.map(s => ({ value: s._id, label: `${s.code || ''} - ${s.name}`.trim() }))}
                                />
                                <FilterDropdown
                                    value={criteriaIdFilter}
                                    onChange={setCriteriaIdFilter}
                                    placeholder="Tất cả tiêu chí"
                                    options={criterias.map(c => ({ value: c._id, label: `${c.code || ''} - ${c.name}`.trim() }))}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-2">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-300">
                                        <Calendar className="w-4 h-4 text-sky-500" />
                                        <span>Khoảng thời gian tạo nhiệm vụ</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <input
                                            type="date"
                                            value={createdFrom}
                                            onChange={(e) => setCreatedFrom(e.target.value)}
                                            className="w-full px-3 py-2 border-2 border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white dark:bg-slate-950 dark:text-slate-100"
                                        />
                                        <input
                                            type="date"
                                            value={createdTo}
                                            onChange={(e) => setCreatedTo(e.target.value)}
                                            className="w-full px-3 py-2 border-2 border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white dark:bg-slate-950 dark:text-slate-100"
                                        />
                                    </div>
                                </div>

                                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-2">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-300">
                                        <Calendar className="w-4 h-4 text-rose-500" />
                                        <span>Khoảng thời gian hạn nhiệm vụ</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <input
                                            type="date"
                                            value={dueFrom}
                                            onChange={(e) => setDueFrom(e.target.value)}
                                            className="w-full px-3 py-2 border-2 border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 bg-white dark:bg-slate-950 dark:text-slate-100"
                                        />
                                        <input
                                            type="date"
                                            value={dueTo}
                                            onChange={(e) => setDueTo(e.target.value)}
                                            className="w-full px-3 py-2 border-2 border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 bg-white dark:bg-slate-950 dark:text-slate-100"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-gray-500 dark:text-slate-400 font-medium">Đang tải dữ liệu...</p>
                </div>
            ) : tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <CheckCircle className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
                    <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Không có dữ liệu</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Thử thay đổi bộ lọc hoặc thêm nhiệm vụ mới</p>
                </div>
            ) : (
                <>
                    {viewMode === 'list' ? (
                        // LIST VIEW
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead className="bg-gradient-to-r from-sky-50 to-sky-100/50 dark:from-slate-800 dark:to-slate-900">
                                    <tr>
                                        <th className="px-3 py-4 text-center border-r border-b-2 border-sky-200 dark:border-slate-700 w-[40px]">
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 rounded border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sky-600 focus:ring-sky-500"
                                                checked={tasks.length > 0 && tasks.every(t => selectedTaskIds.includes(t._id))}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedTaskIds(tasks.map(t => t._id))
                                                    } else {
                                                        setSelectedTaskIds([])
                                                    }
                                                }}
                                            />
                                        </th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[50px]">STT</th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[80px]">Mã</th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[110px]">Loại báo cáo</th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[120px]">Người giao</th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[110px]">Ngày tạo</th>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-slate-700 w-[110px]">Hạn</th>
                                        <th className="px-3 py-4 whitespace-nowrap border-r border-b-2 border-sky-200 dark:border-slate-700 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider w-[160px]">Người được giao</th>
                                        <th className="px-3 py-4 whitespace-nowrap border-r border-b-2 border-sky-200 dark:border-slate-700 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider w-[90px]">Chỉ số</th>
                                        <th className="px-3 py-4 whitespace-nowrap border-r border-b-2 border-sky-200 dark:border-slate-700 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider w-[130px]">Trạng thái</th>
                                        <th className="px-6 py-4 whitespace-nowrap border-b-2 border-sky-200 dark:border-slate-700 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider w-[180px]">Thao tác</th>
                                    </tr>
                                    </thead>

                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-slate-800">
                                    {tasks.map((item, index) => {
                                        const { submitted, total } = getReportStats(item)
                                        const isSelected = selectedTaskIds.includes(item._id)
                                        return (
                                            <tr key={item._id} className={`hover:bg-sky-50/60 dark:hover:bg-slate-800/50 transition-colors ${isSelected ? 'bg-sky-50 dark:bg-sky-900/20' : ''}`}>
                                                <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 text-center border-r border-gray-200 dark:border-slate-800">
                                                    <input
                                                        type="checkbox"
                                                        className="h-4 w-4 rounded border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sky-600 focus:ring-sky-500"
                                                        checked={isSelected}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setSelectedTaskIds(prev => prev.includes(item._id) ? prev : [...prev, item._id])
                                                            } else {
                                                                setSelectedTaskIds(prev => prev.filter(id => id !== item._id))
                                                            }
                                                        }}
                                                    />
                                                </td>
                                                <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 text-center border-r border-gray-200 dark:border-slate-800">
                                                    {((pagination.current - 1) * limit) + index + 1}
                                                </td>

                                                <td className="px-3 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-slate-800">
                                                    <span className="px-2 py-1 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 rounded-lg border border-sky-200 dark:border-sky-500/20">
                                                        {item.taskCode}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-slate-800">
                                                    {getReportTypeLabel(item.reportType)}
                                                </td>
                                                <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-slate-800">
                                                    {item.createdBy?.fullName || '-'}
                                                </td>
                                                <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-slate-800">
                                                    {renderCreatedAt(item.createdAt)}
                                                </td>

                                                <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-slate-800">
                                                    {renderDeadline(item.dueDate)}
                                                </td>
                                                <td className="px-3 py-4 text-center text-sm border-r border-gray-200 dark:border-slate-800">
                                                    <div className="flex flex-wrap gap-1 justify-center max-w-[180px] mx-auto">

                                                        {item.assignedTo?.length > 0 && (
                                                            <span
                                                                title={item.assignedTo[0].fullName || ''}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 rounded-full border border-sky-200 dark:border-sky-500/20 max-w-full truncate"
                                                            >
                                                                <User className="w-3.5 h-3.5" />
                                                                <span className="truncate max-w-[120px]">{item.assignedTo[0].fullName || '-'}</span>
                                                            </span>
                                                        )}

                                                        {item.assignedTo?.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setAssigneeTask(item)
                                                                    setShowAssigneeModal(true)
                                                                }}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border border-sky-300 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors"
                                                            >
                                                                +{item.assignedTo.length - 1} Xem thêm
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-700 dark:text-slate-300 border-r border-gray-200 dark:border-slate-800">
                                                    {total > 0 ? (
                                                        <span className={`px-3 py-2 text-xs font-semibold rounded-xl border-2 ${ submitted === total
                                                                ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20'
                                                                : 'bg-white text-gray-600 border-gray-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600'}`}
                                                        >
                                                            {submitted}/{total}
                                                        </span>
                                                    ) : '-'}
                                                </td>

                                                <td className="px-3 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-slate-800">
                                                    {getTaskStatusNode(item)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">

                                                    <div className="flex items-center justify-center gap-2">
                                                        {isCreatedTab && (
                                                            <>
                                                                <ActionButton
                                                                    icon={CheckCircle}
                                                                    variant="warning"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setSelectedTask(item)
                                                                        setShowTaskReview(true)
                                                                    }}
                                                                    title="Duyệt báo cáo"
                                                                />
                                                                <ActionButton
                                                                    icon={Edit2}
                                                                    variant="edit"
                                                                    size="sm"
                                                                    onClick={() => handleEditTask(item)}
                                                                    title="Chỉnh sửa"
                                                                    disabled={editingLoading}
                                                                />
                                                                <ActionButton
                                                                    icon={CheckSquare}
                                                                    variant="primary"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        router.push({
                                                                            pathname: '/task/Progress',
                                                                            query: { taskId: item._id }
                                                                        })
                                                                    }}
                                                                    title="Kiểm tra tiến độ"
                                                                />
                                                                <ActionButton
                                                                    icon={Trash2}
                                                                    variant="delete"
                                                                    size="sm"
                                                                    onClick={() => handleDelete(item._id)}
                                                                    title="Xóa"
                                                                />
                                                            </>
                                                        )}

                                                        {!isCreatedTab && (
                                                            <ActionButton
                                                                icon={Eye}
                                                                variant="view"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setSelectedTask(item)
                                                                    setShowTaskDetail(true)
                                                                }}
                                                                title="Xem chi tiết"
                                                            />
                                                        )}

                                                        {!isCreatedTab && isReporter && (
                                                            <>
                                                                <ActionButton
                                                                    icon={FileText}
                                                                    variant="primary"
                                                                    size="sm"
                                                                    onClick={() => handleWriteReport(item)}
                                                                    title="Viết báo cáo"
                                                                />
                                                                <ActionButton
                                                                    icon={CheckSquare}
                                                                    variant="primary"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        router.push({
                                                                            pathname: '/task/Progress',
                                                                            query: { taskId: item._id }
                                                                        })
                                                                    }}
                                                                    title="Kiểm tra tiến độ"
                                                                />
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                    </tbody>

                                </table>
                            </div>
                            <PaginationContent />
                        </div>
                    ) : (
                        // GRID VIEW
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                                {tasks.map((item) => (
                                    <div key={item._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group">
                                        <div className="p-5 flex-1">
                                            <div className="flex items-start justify-between mb-4">
                                                <div className="p-3 bg-sky-50 dark:bg-sky-500/10 rounded-xl">
                                                    <CheckCircle className="w-6 h-6 text-sky-500 dark:text-sky-400" />
                                                </div>
                                                {getTaskStatusNode(item)}
                                            </div>
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 line-clamp-2" title={item.description}>
                                                <span className="text-sky-600 dark:text-sky-400 mr-2">[{item.taskCode}]</span>
                                                {item.description || 'Không có mô tả'}
                                            </h3>

                                            <div className="space-y-3 text-sm text-gray-600 dark:text-slate-300 mt-4 pt-4 border-t border-gray-100 dark:border-white/40">
                                                <div className="flex justify-between">
                                                    <span className="text-gray-500 dark:text-slate-400">Loại báo cáo:</span>
                                                    <span className="font-medium dark:text-slate-100">{getReportTypeLabel(item.reportType)}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-500 dark:text-slate-400">Người giao:</span>
                                                    <span className="font-medium dark:text-slate-100">{item.createdBy?.fullName || '-'}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-500 dark:text-slate-400">Hạn nộp:</span>
                                                    <span className={`font-medium flex items-center ${new Date(item.dueDate) < new Date() ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-slate-100'}`}>
                                                        <Calendar className="w-3 h-3 mr-1" />
                                                        {item.dueDate ? formatDate(item.dueDate) : '-'}
                                                    </span>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-gray-500 dark:text-slate-400 text-xs">Người được giao:</span>
                                                    <div className="flex flex-wrap items-center gap-1">
                                                        {item.assignedTo?.length > 0 && (
                                                            <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-50 dark:bg-sky-500/10 rounded-full text-xs text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/20">
                                                                <User className="w-3.5 h-3.5" />
                                                                <span className="truncate max-w-[140px]" title={item.assignedTo[0].fullName || ''}>
                                                                    {item.assignedTo[0].fullName || '-'}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {item.assignedTo?.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setAssigneeTask(item)
                                                                    setShowAssigneeModal(true)
                                                                }}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border border-sky-300 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors"
                                                            >
                                                                +{item.assignedTo.length - 1} Xem thêm
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl flex items-center justify-end gap-2">
                                            {isCreatedTab && (
                                                <>
                                                    <ActionButton
                                                        icon={CheckCircle}
                                                        variant="warning"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedTask(item)
                                                            setShowTaskReview(true)
                                                        }}
                                                        title="Duyệt báo cáo"
                                                    />
                                                    <ActionButton
                                                        icon={Edit2}
                                                        variant="edit"
                                                        size="sm"
                                                        onClick={() => handleEditTask(item)}
                                                        title="Chỉnh sửa"
                                                        disabled={editingLoading}
                                                    />
                                                    <ActionButton
                                                        icon={CheckSquare}
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            router.push({
                                                                pathname: '/task/Progress',
                                                                query: { taskId: item._id }
                                                            })
                                                        }}
                                                        title="Kiểm tra tiến độ"
                                                    />
                                                    <ActionButton
                                                        icon={Trash2}
                                                        variant="delete"
                                                        size="sm"
                                                        onClick={() => handleDelete(item._id)}
                                                        title="Xóa"
                                                    />
                                                </>
                                            )}

                                            {!isCreatedTab && (
                                                <ActionButton
                                                    icon={Eye}
                                                    variant="view"
                                                    size="sm"
                                                    onClick={() => {
                                                        setSelectedTask(item)
                                                        setShowTaskDetail(true)
                                                    }}
                                                    title="Xem chi tiết"
                                                />
                                            )}

                                            {!isCreatedTab && isReporter && (
                                                <>
                                                <ActionButton
                                                    icon={FileText}
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => handleWriteReport(item)}
                                                    title="Viết báo cáo"
                                                />
                                                <ActionButton
                                                        icon={CheckSquare}
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            router.push({
                                                                pathname: '/task/Progress',
                                                                query: { taskId: item._id }
                                                            })
                                                        }}
                                                        title="Kiểm tra tiến độ"
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))} 
                            </div>
                            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40 overflow-hidden mt-6">
                                <PaginationContent />
                            </div>
                        </>
                    )}
                </>
            )}

            {showTaskModal && (
                <TaskModal
                    task={selectedTask}
                    programId={programIdFilter || (typeof router.query?.programId === 'string' ? router.query.programId : null)}
                    onClose={() => {
                        setShowTaskModal(false)
                        setSelectedTask(null)
                    }}
                    onSuccess={() => {
                        loadTasks(pagination.current)
                        setShowTaskModal(false)
                        setSelectedTask(null)
                    }}
                />
            )}

            {showTaskDetail && selectedTask && (
                <TaskDetail
                    task={selectedTask}
                    onClose={() => {
                        setShowTaskDetail(false)
                        setSelectedTask(null)
                    }}
                    onSuccess={() => {
                        loadTasks(pagination.current)
                        setShowTaskDetail(false)
                        setSelectedTask(null)
                    }}
                />
            )}

            {showTaskReview && selectedTask && (
                <TaskReview
                    task={selectedTask}
                    onClose={() => {
                        setShowTaskReview(false)
                        setSelectedTask(null)
                    }}
                    onSuccess={() => {
                        loadTasks(pagination.current)
                        setShowTaskReview(false)
                        setSelectedTask(null)
                    }}
                />
            )}
        </div>
    )
}
