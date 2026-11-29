import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'
import { apiMethods } from '../../services/api'
import { ActionButton } from '../ActionButtons'
import toast from 'react-hot-toast'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import { confirmModal } from '../common/ConfirmModal'

import {
    Plus,
    Search,
    Filter,
    Eye,
    Edit,
    Trash2,
    Upload,
    RefreshCw,
    FileText,
    ArrowRightLeft,
    Trash,
    X,
    Loader2,
    ChevronDown,
    CheckCircle,
    XCircle,
    Clock,
    AlertCircle,
    Square,
    CheckSquare,
    Download,
    FileUp,
    ArrowUpDown,
    Check,
    LayoutGrid,
    List,
    ChevronLeft,
    ChevronRight, // Giữ lại dòng này
    ChevronsLeft,
    ChevronsRight,
    Lock
} from 'lucide-react'
import { formatDate, formatFileSize, getLocalStorage } from '../../utils/helpers'
import MoveEvidenceModal from './MoveEvidenceModal.js'
import ApproveFilesModal from './ApproveFilesModal.js'
import AddEvidenceModal from './AddEvidenceModal'
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'

const ITEMS_PER_PAGE = 20

const SortDropdown = ({ currentSort, onSort, options, label }) => {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <div className="relative inline-flex items-center ml-2" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 transition-colors ${isOpen ? 'bg-gray-100 dark:bg-white/10 text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-400'}`}
                title={`Sắp xếp ${label}`}
            >
                <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {isOpen && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 z-50 overflow-hidden py-1 animate-in fade-in zoom-in duration-200">
                    <div className="px-3 py-2 bg-gray-50 dark:bg-slate-900 border-b border-gray-100 dark:border-white/40 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                        Sắp xếp theo
                    </div>
                    {options.map((option, idx) => {
                        const isActive = currentSort.sortBy === option.sortBy && currentSort.sortOrder === option.sortOrder
                        return (
                            <button
                                key={idx}
                                onClick={() => {
                                    onSort(option.sortBy, option.sortOrder)
                                    setIsOpen(false)
                                }}
                                className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/50 dark:bg-blue-500/5' : 'text-gray-700 dark:text-slate-200'}`}
                            >
                                <span>{option.label}</span>
                                {isActive && <Check className="w-4 h-4" />}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

const FilterDropdown = ({
    label,
    value,
    options,
    onChange,
    placeholder,
    disabled = false,
    isLocked = false
}) => {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const selectedOption = options.find(opt => String(opt.value) === String(value))

    return (
        <div className="relative" ref={dropdownRef}>
            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2 flex items-center justify-between">
                <span>{label}</span>
                {isLocked && (
                    <span className="text-xs font-medium text-sky-600 dark:text-sky-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Cố định
                    </span>
                )}
            </label>
            <button
                type="button"
                disabled={disabled}
                onClick={() => {
                    if (!disabled) setIsOpen(prev => !prev)
                }}
                className={`w-full px-4 py-2.5 border-2 rounded-xl flex items-center justify-between text-sm transition-all ${
                    disabled
                        ? isLocked
                            ? 'border-sky-200 dark:border-sky-500/30 bg-sky-50/60 dark:bg-sky-950/20 text-sky-900 dark:text-sky-200 cursor-default shadow-none font-medium'
                            : 'border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 cursor-not-allowed'
                        : 'border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
                }`}
                title={isLocked ? 'Chuyên đề được đồng bộ theo thanh Header phía trên' : undefined}
            >
                <span className={`truncate ${!selectedOption ? 'text-gray-400 dark:text-slate-500' : isLocked ? 'font-medium text-sky-800 dark:text-sky-200' : ''}`}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                {isLocked ? (
                    <Lock className="w-4 h-4 ml-2 text-sky-500 flex-shrink-0" />
                ) : (
                    <ChevronDown className="w-4 h-4 ml-2 text-gray-400 dark:text-slate-400 flex-shrink-0" />
                )}
            </button>

            {isOpen && !disabled && (
                <div className="absolute z-50 mt-2 w-full bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-white/40 max-h-64 overflow-auto">
                    <button
                        type="button"
                        onClick={() => {
                            onChange('')
                            setIsOpen(false)
                        }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-blue-500/10 ${
                            !selectedOption ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/60 dark:bg-blue-500/10' : 'text-gray-700 dark:text-slate-200'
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
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-blue-500/10 ${
                                value === opt.value ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/60 dark:bg-blue-500/10' : 'text-gray-700 dark:text-slate-200'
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

export default function EvidenceManagement() {
    const router = useRouter()
    const { user, isLoading: isAuthLoading } = useAuth()
    const { state: appState } = useApp()

    const queryProgramId = typeof router.query?.programId === 'string' ? router.query.programId : ''
    const effectiveProgramId = queryProgramId || appState?.selectedProgramId || (typeof window !== 'undefined' ? window.localStorage.getItem('selectedProgramId') : '') || ''

    const getStoredSelectedAcademicYearId = (progId) => {
        if (typeof window === 'undefined') return ''
        try {
            if (router.query?.academicYearId) return String(router.query.academicYearId)
            if (progId) {
                const byProg = window.localStorage.getItem(`selectedAcademicYearId_${progId}`)
                if (byProg) return byProg
            }
            const storedYear = getLocalStorage('selected_academic_year')
            if (storedYear?._id || storedYear?.id) return String(storedYear._id || storedYear.id)
            if (window.__demCurrentAcademicYearId) return window.__demCurrentAcademicYearId
            return ''
        } catch {
            return ''
        }
    }

    const getStoredSelectedProgramSubCycleId = (progId, yearId) => {
        if (typeof window === 'undefined') return ''
        try {
            if (router.query?.programSubCycleId) return String(router.query.programSubCycleId)
            if (progId && yearId) {
                const byProgAndYear = window.localStorage.getItem(`selectedProgramSubCycleId_${progId}_${yearId}`)
                if (byProgAndYear) return byProgAndYear
            }
            const storedSubCycle = getLocalStorage('selected_program_sub_cycle')
            if (storedSubCycle?._id || storedSubCycle?.id) return String(storedSubCycle._id || storedSubCycle.id)
            if (window.__demCurrentProgramSubCycleId) return window.__demCurrentProgramSubCycleId
            return ''
        } catch {
            return ''
        }
    }

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdminOnly = userRoles.includes('admin')
        && !userRoles.some(r => ['manager', 'reporter', 'evaluator'].includes(r))
    const isEvaluatorOnly = userRoles.includes('evaluator')
        && !userRoles.some(r => ['manager', 'reporter', 'admin'].includes(r))
    const isManager = userRoles.includes('manager')
    const isReporter = userRoles.includes('reporter')

    const showOnlyExport = isAdminOnly || isEvaluatorOnly

    const canManageAll = isManager

    const [evidences, setEvidences] = useState([])
    const [loading, setLoading] = useState(true)
    const [viewMode, setViewMode] = useState('list')
    const [pagination, setPagination] = useState({
        current: 1,
        pages: 1,
        total: 0,
        hasNext: false,
        hasPrev: false
    })

    const [filters, setFilters] = useState({
        search: '',
        status: '',
        programId: effectiveProgramId || '',
        academicYearId: '',
        programSubCycleId: '',
        standardId: '',
        criteriaId: '',
        page: 1,
        limit: ITEMS_PER_PAGE,
        sortBy: 'createdAt',
        sortOrder: 'desc'
    })

    const [programs, setPrograms] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])

    const [selectedEvidence, setSelectedEvidence] = useState(null)
    const [showMoveModal, setShowMoveModal] = useState(false)
    const [showApproveModal, setShowApproveModal] = useState(false)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [selectedItems, setSelectedItems] = useState([])
    const [showFilters, setShowFilters] = useState(false)
    const [expandedRows, setExpandedRows] = useState({})

    const [showImportModal, setShowImportModal] = useState(false)
    const [importFile, setImportFile] = useState(null)
    const [importMode, setImportMode] = useState('create')
    const [isImporting, setIsImporting] = useState(false)
    const [importProgress, setImportProgress] = useState(0)
    const [importResult, setImportResult] = useState(null)
    const [showImportResultModal, setShowImportResultModal] = useState(false)

    // Popup chỉnh sửa minh chứng
    const [editingEvidence, setEditingEvidence] = useState(null)
    const [showEditModal, setShowEditModal] = useState(false)
    const [editForm, setEditForm] = useState({
        name: '',
        documentNumber: '',
        description: '',
        status: ''
    })

    const [hasWritePermission, setHasWritePermission] = useState(false)

    const canManageEvidence = !showOnlyExport && (canManageAll || (isReporter && hasWritePermission))

    useEffect(() => {
        const fetchPermissions = async () => {
            if (!user) {
                setHasWritePermission(false)
                return
            }

            if (canManageAll) {
                setHasWritePermission(true)
                return
            }

            if (!isReporter) {
                setHasWritePermission(false)
                return
            }

            try {
                const permResponse = await apiMethods.permissions.hasWritePermission()
                const hasWrite = permResponse.data?.data?.hasWritePermission || false
                setHasWritePermission(hasWrite)
            } catch (error) {
                console.error('Check hasWritePermission error:', error)
                setHasWritePermission(false)
            }
        }

        if (!isAuthLoading) {
            fetchPermissions()
        }
    }, [user, isAuthLoading, canManageAll, isReporter])

    useEffect(() => {
        fetchPrograms()
    }, [])

    useEffect(() => {
        if (!router.isReady) return
        if (effectiveProgramId && filters.programId !== effectiveProgramId) {
            setFilters(prev => ({
                ...prev,
                programId: effectiveProgramId,
                page: 1
            }))
        }
    }, [router.isReady, effectiveProgramId])

    useEffect(() => {
        if (!isAuthLoading) {
            fetchEvidences()
        }
    }, [isAuthLoading, filters.page, filters.limit, filters.status, filters.programId, filters.academicYearId, filters.programSubCycleId, filters.standardId, filters.criteriaId, filters.sortBy, filters.sortOrder])

    useEffect(() => {
        if (filters.programId) {
            fetchAcademicYears(filters.programId)
            fetchStandards()
        } else {
            setAcademicYears([])
            setProgramSubCycles([])
            setStandards([])
            setCriteria([])
            setFilters(prev => ({
                ...prev,
                academicYearId: '',
                programSubCycleId: '',
                standardId: '',
                criteriaId: ''
            }))
        }
    }, [filters.programId])

    useEffect(() => {
        if (!filters.programId) return
        fetchStandards()
    }, [filters.programId, filters.academicYearId, filters.programSubCycleId])

    useEffect(() => {
        if (filters.programId && filters.academicYearId) {
            fetchProgramSubCycles(filters.programId, filters.academicYearId)
        } else {
            setProgramSubCycles([])
            setFilters(prev => ({ ...prev, programSubCycleId: '' }))
        }
    }, [filters.programId, filters.academicYearId])

    useEffect(() => {
        if (filters.standardId) {
            fetchCriteria()
        } else {
            setCriteria([])
            setFilters(prev => ({ ...prev, criteriaId: '' }))
        }
    }, [filters.standardId])

    const fetchEvidences = async () => {
        try {
            setLoading(true)

            const serverSortableFields = ['createdAt', 'updatedAt', 'name', 'code']
            const isServerSortable = serverSortableFields.includes(filters.sortBy)

            const params = {
                page: filters.page,
                limit: filters.limit,
                ...(isServerSortable
                    ? { sortBy: filters.sortBy, sortOrder: filters.sortOrder }
                    : { sortBy: 'createdAt', sortOrder: 'desc' })
            }

            if (filters.search) params.search = filters.search
            if (filters.status) params.status = filters.status
            if (filters.programId) params.programId = filters.programId
            if (filters.academicYearId) params.academicYearId = filters.academicYearId
            if (filters.programSubCycleId) params.programSubCycleId = filters.programSubCycleId
            if (filters.standardId) params.standardId = filters.standardId
            // Chỉ thêm criteriaId nếu nó có giá trị thực sự (không phải chuỗi rỗng)
            if (filters.criteriaId && filters.criteriaId !== '') params.criteriaId = filters.criteriaId

            const response = await apiMethods.evidences.getAll(params)
            const data = response.data?.data || response.data

            let list = data?.evidences || []

            if (filters.sortBy === 'standardCode' || filters.sortBy === 'standardName' || filters.sortBy === 'criteriaCode' || filters.sortBy === 'criteriaName') {
                const factor = filters.sortOrder === 'asc' ? 1 : -1
                const getSortVal = (item) => {
                    if (filters.sortBy === 'standardCode') return String(item?.standardId?.code || '')
                    if (filters.sortBy === 'standardName') return String(item?.standardId?.name || '')
                    if (filters.sortBy === 'criteriaCode') return String(item?.criteriaId?.code || '')
                    if (filters.sortBy === 'criteriaName') return String(item?.criteriaId?.name || '')
                    return ''
                }
                list = [...list].sort((a, b) => {
                    return getSortVal(a).localeCompare(getSortVal(b), 'en', { numeric: true, sensitivity: 'base' }) * factor
                })
            }

            setEvidences(list)
            setPagination(data?.pagination || { current: 1, pages: 1, total: 0, hasNext: false, hasPrev: false })
        } catch (error) {
            console.error('Fetch evidences error:', error)
            // Không set evidences về mảng rỗng ngay để tránh nháy giao diện nếu lỗi nhẹ
            // setEvidences([]) 
            
            // Kiểm tra lỗi 400 cụ thể để thông báo rõ hơn
            if (error.response && error.response.status === 400) {
                 toast.error('Yêu cầu không hợp lệ. Vui lòng kiểm tra lại bộ lọc.')
            } else {
                 toast.error('Lỗi khi tải danh sách minh chứng')
            }
        } finally {
            setLoading(false)
        }
    }

    const fetchPrograms = async () => {
        try {
            const response = await apiMethods.programs.getAll()
            setPrograms(response.data?.data?.programs || [])
        } catch (error) {
            console.error('Fetch programs error:', error)
        }
    }

    const fetchAcademicYears = async (targetProgramId) => {
        try {
            const progId = targetProgramId || filters.programId
            if (!progId) {
                setAcademicYears([])
                return []
            }

            const res = await apiMethods.academicYears.getByProgram(progId)
            const payload = res?.data
            const list = payload?.success
                ? (Array.isArray(payload?.data) ? payload.data : [])
                : (payload?.data?.academicYears || payload?.data || [])

            const safeList = Array.isArray(list) ? list : []
            setAcademicYears(safeList)

            // Auto select Chu kỳ: ưu tiên Chu kỳ đã chọn từ Cây minh chứng / localStorage
            const storedYearId = getStoredSelectedAcademicYearId(progId)
            let matched = safeList.find(y => String(y?._id || y?.id) === String(storedYearId))
            if (!matched && safeList.length > 0) {
                const active = safeList.find(y => y?.isActive)
                matched = active || safeList[0]
            }

            if (matched) {
                const matchedYearId = String(matched?._id || matched?.id)
                setFilters(prev => {
                    if (prev.academicYearId === matchedYearId) return prev
                    return { ...prev, academicYearId: matchedYearId }
                })
            }

            return safeList
        } catch (error) {
            console.error('Fetch academicYears error:', error)
            setAcademicYears([])
            return []
        }
    }

    const fetchProgramSubCycles = async (targetProgramId, targetAcademicYearId) => {
        try {
            const progId = targetProgramId || filters.programId
            const yearId = targetAcademicYearId || filters.academicYearId
            if (!progId || !yearId) {
                setProgramSubCycles([])
                return []
            }

            const res = await apiMethods.programSubCycles.getAll({
                programId: progId,
                academicYearId: yearId,
            })

            const list = res?.data?.data?.subCycles || res?.data?.data || []
            const items = Array.isArray(list) ? list : []
            setProgramSubCycles(items)

            // Auto select Giai đoạn: ưu tiên Giai đoạn đã chọn từ Cây minh chứng / localStorage
            const storedSubCycleId = getStoredSelectedProgramSubCycleId(progId, yearId)
            let matched = items.find(s => String(s?._id || s?.id) === String(storedSubCycleId))
            if (!matched && items.length > 0) {
                matched = items[0]
            }

            if (matched) {
                const matchedSubCycleId = String(matched?._id || matched?.id)
                setFilters(prev => {
                    if (prev.programSubCycleId === matchedSubCycleId) return prev
                    return { ...prev, programSubCycleId: matchedSubCycleId }
                })
            }

            return items
        } catch (error) {
            console.error('Fetch programSubCycles error:', error)
            setProgramSubCycles([])
            return []
        }
    }

    const fetchStandards = async () => {
        try {
            if (!filters.programId) {
                setStandards([])
                return
            }

            const shouldFilterByCycle = Boolean(filters.academicYearId || filters.programSubCycleId)

            const res = shouldFilterByCycle
                ? await apiMethods.standards.getAll({
                    programId: filters.programId,
                    ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
                    ...(filters.programSubCycleId ? { programSubCycleId: filters.programSubCycleId } : {}),
                })
                : await apiMethods.standards.getAll({ programId: filters.programId })

            const payload = res?.data
            let raw = payload?.success
                ? (payload?.data?.standards ?? payload?.data)
                : (payload?.data?.standards ?? payload?.data)

            let rawList = Array.isArray(raw) ? raw : []
            if (rawList.length === 0 && filters.programSubCycleId) {
                const fallbackRes = await apiMethods.standards.getAll({
                    programId: filters.programId,
                    ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
                }).catch(() => null)
                const fallbackPayload = fallbackRes?.data
                const fallbackRaw = fallbackPayload?.success
                    ? (fallbackPayload?.data?.standards ?? fallbackPayload?.data)
                    : []
                if (Array.isArray(fallbackRaw) && fallbackRaw.length > 0) {
                    rawList = fallbackRaw
                }
            }

            setStandards(rawList)
        } catch (error) {
            console.error('Fetch standards error:', error)
            setStandards([])
        }
    }

    const fetchCriteria = async () => {
        try {
            const response = await apiMethods.criteria.getAll({
                standardId: filters.standardId,
                academicYearId: filters.academicYearId || undefined,
                programSubCycleId: filters.programSubCycleId || undefined,
            })
            let criteriaData = response.data?.data?.criterias ||
                response.data?.data?.criteria ||
                response.data?.data || []

            if ((!Array.isArray(criteriaData) || criteriaData.length === 0) && filters.programSubCycleId) {
                const fallbackRes = await apiMethods.criteria.getAll({
                    standardId: filters.standardId,
                    academicYearId: filters.academicYearId || undefined,
                }).catch(() => null)
                const fallbackData = fallbackRes?.data?.data?.criterias ||
                    fallbackRes?.data?.data?.criteria ||
                    fallbackRes?.data?.data || []
                if (Array.isArray(fallbackData) && fallbackData.length > 0) {
                    criteriaData = fallbackData
                }
            }

            setCriteria(Array.isArray(criteriaData) ? criteriaData : [])
        } catch (error) {
            console.error('Fetch criteria error:', error)
            setCriteria([])
        }
    }

    const handleFilterChange = (name, value) => {
        if (name === 'programId') {
            setFilters(prev => ({
                ...prev,
                programId: value,
                academicYearId: '',
                programSubCycleId: '',
                standardId: '',
                criteriaId: '',
                page: 1
            }))
            if (value && typeof window !== 'undefined') {
                window.localStorage.setItem('selectedProgramId', String(value))
            }
            return
        }

        if (name === 'academicYearId') {
            setFilters(prev => ({
                ...prev,
                academicYearId: value,
                programSubCycleId: '',
                standardId: '',
                criteriaId: '',
                page: 1
            }))
            if (typeof window !== 'undefined') {
                if (filters.programId && value) {
                    window.localStorage.setItem(`selectedAcademicYearId_${filters.programId}`, String(value))
                }
                const yearObj = academicYears.find(y => String(y?._id || y?.id) === String(value))
                if (yearObj) {
                    window.localStorage.setItem('selected_academic_year', JSON.stringify(yearObj))
                }
            }
            return
        }

        if (name === 'programSubCycleId') {
            setFilters(prev => ({
                ...prev,
                programSubCycleId: value,
                page: 1
            }))
            if (typeof window !== 'undefined' && filters.programId && filters.academicYearId && value) {
                window.localStorage.setItem(`selectedProgramSubCycleId_${filters.programId}_${filters.academicYearId}`, String(value))
                const subObj = programSubCycles.find(s => String(s?._id || s?.id) === String(value))
                if (subObj) {
                    window.localStorage.setItem('selected_program_sub_cycle', JSON.stringify(subObj))
                }
            }
            return
        }

        if (name === 'standardId') {
            setFilters(prev => ({
                ...prev,
                standardId: value,
                criteriaId: '',
                page: 1
            }))
            return
        }

        setFilters(prev => ({
            ...prev,
            [name]: value,
            page: 1
        }))
    }

    const handleSort = (sortBy, sortOrder) => {
        setFilters(prev => ({
            ...prev,
            sortBy,
            sortOrder,
            page: 1
        }))
    }

    const handleSearch = (e) => {
        e.preventDefault()
        setFilters(prev => ({ ...prev, page: 1 }))
    }

    const handlePageChange = (page) => {
        setFilters(prev => ({ ...prev, page }))
    }

    const handleViewDetail = (id) => {
        router.push(`/evidence/files?evidenceId=${id}`)
    }

    const openEditModal = (evidence) => {
        setEditingEvidence(evidence)
        setEditForm({
            name: evidence.name || '',
            documentNumber: evidence.documentNumber || '',
            description: evidence.description || '',
            status: evidence.status || 'new'
        })
        setShowEditModal(true)
    }

    const handleEditInputChange = (e) => {
        const { name, value } = e.target
        setEditForm(prev => ({ ...prev, [name]: value }))
    }

    const handleEditSubmit = async (e) => {
        e.preventDefault()
        if (!editingEvidence) return

        try {
            const payload = {
                name: editForm.name?.trim(),
                documentNumber: editForm.documentNumber?.trim() || undefined,
                description: editForm.description?.trim() || undefined,
                status: editForm.status
            }

            await apiMethods.evidences.update(editingEvidence._id, payload)
            toast.success('Cập nhật minh chứng thành công')
            setShowEditModal(false)
            setEditingEvidence(null)
            await fetchEvidences()
        } catch (error) {
            console.error('Update evidence error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi cập nhật minh chứng')
        }
    }

    const handleEdit = (evidence) => {
        openEditModal(evidence)
    }

    const handleDelete = async (id) => {
        const item = evidences.find(e => (e._id || e.id) === id)
        const nameText = item?.name ? ` "${item.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa minh chứng',
            message: `Bạn có chắc chắn muốn xóa minh chứng${nameText}? Hành động này sẽ xóa vĩnh viễn tất cả file đính kèm.`,
            confirmText: 'Xóa minh chứng',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await apiMethods.evidences.delete(id)
            toast.success('Xóa minh chứng thành công')
            fetchEvidences()
        } catch (error) {
            console.error('Delete error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi xóa minh chứng')
        }
    }

    const handleBulkDelete = async () => {
        if (selectedItems.length === 0) {
            toast.error('Vui lòng chọn minh chứng để xóa')
            return
        }

        const confirmed = await confirmModal({
            title: 'Xác nhận xóa nhiều minh chứng',
            message: `Bạn có chắc chắn muốn xóa ${selectedItems.length} minh chứng đã chọn? Hành động này sẽ xóa vĩnh viễn tất cả file đính kèm.`,
            confirmText: 'Xóa minh chứng',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            for (const id of selectedItems) {
                await apiMethods.evidences.delete(id)
            }
            toast.success(`Đã xóa ${selectedItems.length} minh chứng`)
            setSelectedItems([])
            fetchEvidences()
        } catch (error) {
            console.error('Bulk delete error:', error)
            toast.error('Lỗi khi xóa minh chứng')
        }
    }

    const handleMove = (evidence) => {
        setSelectedEvidence(evidence)
        setShowMoveModal(true)
    }

    const handleMoveSuccess = () => {
        setShowMoveModal(false)
        setSelectedEvidence(null)
        fetchEvidences()
    }

    const handleBulkApprove = () => {
        if (selectedItems.length === 0) {
            toast.error('Vui lòng chọn minh chứng để duyệt file')
            return
        }
        setShowApproveModal(true)
    }

    const handleApproveSuccess = () => {
        setShowApproveModal(false)
        setSelectedItems([])
        fetchEvidences()
    }

    const handleImportClick = () => {
        setShowImportModal(true)
        setImportResult(null)
        setShowImportResultModal(false)
    }

    const handleImportFileSelect = (e) => {
        const file = e.target.files?.[0]
        if (file) {
            // Chỉ cho phép file Excel giống cách xử lý ở ImportEvidence
            if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
                toast.error('Vui lòng chọn file Excel (.xlsx hoặc .xls)')
                return
            }
            setImportFile(file)
            setImportProgress(0)
            setImportResult(null)
        }
    }

    const handleImportSubmit = async () => {
        if (!importFile) {
            toast.error('Vui lòng chọn file Excel')
            return
        }

        if (!filters.programId) {
            toast.error('Vui lòng chọn Chuyên đề trước khi import')
            return
        }

        try {
            setIsImporting(true)
            setImportProgress(0)
            const formData = new FormData()
            formData.append('file', importFile)
            formData.append('programId', filters.programId)
            if (importMode) {
                formData.append('mode', importMode)
            }

            const response = await apiMethods.evidences.import(formData)

            const success = response.data?.success
            const data = response.data?.data || {}
            const apiMessage = response.data?.message

            // Giống logic ở EvidenceTree: lấy errors từ data.details.errors
            const errors = data?.details?.errors || []
            const summaryFromApi = data?.summary

            // Tạo message popup giống bên cây minh chứng
            let message = apiMessage || 'Import hoàn tất!'
            if (errors.length > 0) {
                message += ` (${errors.length} lỗi)`
            }

            if (success) {
                // Map summary + errors vào importResult để hiển thị trong modal
                const fallbackSummary = {
                    standardsSuccess: 0,
                    standardsFailed: 0,
                    criteriaSuccess: 0,
                    criteriaFailed: 0,
                    evidencesSuccess: 0,
                    evidencesFailed: errors.length || 0,
                }

                const summaryToShow = summaryFromApi || fallbackSummary
                setImportResult({
                    ...summaryToShow,
                    errors,
                    errorFileUrl: data?.details?.errorFileUrl || data?.details?.errorFile || null,
                })

                if (errors.length > 0) {
                    toast.error(message, { duration: 8000 })
                } else {
                    toast.success(message, { duration: 6000 })
                }

                setImportFile(null)
                setImportProgress(0)
                fetchEvidences()
                setShowImportModal(false)
                setShowImportResultModal(true)
            } else {
                toast.error(message || 'Import thất bại')
            }
        } catch (error) {
            console.error('Import error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi import file')
        } finally {
            setIsImporting(false)
        }
    }

    const handleExport = async () => {
        try {
            if (!filters.programId) {
                toast.error('Vui lòng chọn Chuyên đề trước khi export')
                return
            }

            const response = await apiMethods.evidences.export({
                programId: filters.programId,
                academicYearId: filters.academicYearId || undefined,
                programSubCycleId: filters.programSubCycleId || undefined,
                standardId: filters.standardId || undefined,
                criteriaId: filters.criteriaId || undefined,
                status: filters.status || undefined
            })

            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `minh-chung-${Date.now()}.xlsx`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)

            toast.success('Export thành công')
        } catch (error) {
            console.error('Export error:', error)
            toast.error('Lỗi khi export file')
        }
    }

    const toggleSelectItem = (id) => {
        setSelectedItems(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        )
    }

    const toggleSelectAll = () => {
        if (selectedItems.length === evidences.length) {
            setSelectedItems([])
        } else {
            setSelectedItems(evidences.map(e => e._id))
        }
    }

    const toggleExpandRow = (id) => {
        setExpandedRows(prev => ({
            ...prev,
            [id]: !prev[id]
        }))
    }

    const clearFilters = () => {
        const progId = effectiveProgramId || ''
        const storedYearId = progId ? getStoredSelectedAcademicYearId(progId) : ''
        const storedSubCycleId = (progId && storedYearId) ? getStoredSelectedProgramSubCycleId(progId, storedYearId) : ''

        setFilters({
            search: '',
            status: '',
            programId: progId,
            academicYearId: storedYearId || '',
            programSubCycleId: storedSubCycleId || '',
            standardId: '',
            criteriaId: '',
            page: 1,
            limit: ITEMS_PER_PAGE,
            sortBy: 'createdAt',
            sortOrder: 'desc'
        })
    }

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.status ||
        filters.standardId ||
        filters.criteriaId
    )

    const navigateToCreateEvidence = () => {
        setShowCreateModal(true)
    }

    useEffect(() => {
        if (router.query?.openCreate === 'true' || router.query?.openCreate === true) {
            setShowCreateModal(true)
        }
    }, [router.query?.openCreate])

    const getEvidenceStatusDisplay = (status, files) => {
        const fileCount = files?.length || 0
        const approvedCount = files?.filter(f => f.approvalStatus === 'approved').length || 0
        const pendingCount = files?.filter(f => f.approvalStatus === 'pending').length || 0
        const rejectedCount = files?.filter(f => f.approvalStatus === 'rejected').length || 0

        if (status === 'in_progress' || fileCount > 0) {
            return { status: 'in_progress', text: 'Đang thực hiện', color: 'blue', icon: Clock }
        }
        return { status: 'new', text: 'Tạo mới', color: 'gray', icon: FileText }
    }

    const ApprovalStatusBadge = ({ evidence }) => {
        const statusDisplay = getEvidenceStatusDisplay(evidence.status, evidence.files)
        const Icon = statusDisplay.icon

        const colorClasses = {
            gray: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-500/10 dark:text-gray-300 dark:border-gray-500/20',
            yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-300 dark:border-yellow-500/20',
            green: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/20',
            red: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20',
            blue: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20',
            teal: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/20',
            new: 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/20',
            pending: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-300 dark:border-yellow-500/20',
            partial: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/20',
            unknown: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20'
        }

        return (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${colorClasses[statusDisplay.color]}`}>
                {Icon && <Icon className="h-3.5 w-3.5 mr-1" />}
                {statusDisplay.text}
            </span>
        )
    }

    // Pagination Component
    const PaginationContent = () => {
        const totalPages = pagination.pages || 1
        const currentPage = pagination.current
        const limit = filters.limit

        return (
            <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <select
                            value={limit}
                            onChange={(e) => {
                                setFilters(prev => ({
                                    ...prev,
                                    limit: Number(e.target.value),
                                    page: 1
                                }))
                            }}
                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                        >
                            <option value="5">5</option>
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
                        onClick={() => handlePageChange(1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang đầu"
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => handlePageChange(currentPage - 1)}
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
                                onClick={() => typeof page === 'number' && handlePageChange(page)}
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
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={!pagination.hasNext}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang sau"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => handlePageChange(totalPages)}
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

    if (isAuthLoading) {
        return (
            <div className="flex flex-col justify-center items-center py-16 min-h-[500px]">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                <p className="text-gray-600 dark:text-slate-400 font-medium">Đang tải dữ liệu người dùng...</p>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Quản lý minh chứng"
                icon={FileText}
                actions={
                    <>
                        {canManageEvidence && !showOnlyExport && (
                            <PageHeaderButton
                                variant="secondary"
                                icon={FileUp}
                                label="Import"
                                onClick={handleImportClick}
                            />
                        )}
                        <PageHeaderButton
                            variant="secondary"
                            icon={Download}
                            label="Export"
                            onClick={handleExport}
                        />
                        {canManageAll && !showOnlyExport && (
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Tạo mới"
                                onClick={navigateToCreateEvidence}
                            />
                        )}
                    </>
                }
            />

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40 p-6">
                <div className="flex flex-col lg:flex-row gap-4">
                    <div className="flex-1">
                        <form onSubmit={handleSearch} className="relative">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-slate-400" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm theo tên, mã, số hiệu văn bản..."
                                value={filters.search}
                                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                            />
                        </form>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`inline-flex items-center px-4 py-3 rounded-xl transition-all font-semibold ${
                                showFilters || hasActiveFilters
                                    ? 'bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-2 border-blue-300 dark:border-blue-500/30'
                                    : 'bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700'
                            }`}
                        >
                            <Filter className="h-5 w-5 mr-2" />
                            Bộ lọc
                            {hasActiveFilters && (
                                <span className="ml-2 px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full font-bold">
                                    {[filters.status, filters.programId,
                                        filters.academicYearId, filters.programSubCycleId,
                                        filters.standardId, filters.criteriaId].filter(Boolean).length}
                                </span>
                            )}
                        </button>

                        <button
                            onClick={fetchEvidences}
                            disabled={loading}
                            className="inline-flex items-center px-4 py-3 border-2 border-gray-200 dark:border-white/40 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all font-semibold text-gray-700 dark:text-slate-200"
                        >
                            <RefreshCw className={`h-5 w-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
                            Làm mới
                        </button>

                        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[52px] shrink-0">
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

                {showFilters && (
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-white/40">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100">Lọc nâng cao</h3>
                            {hasActiveFilters && (
                                <button
                                    onClick={clearFilters}
                                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold"
                                >
                                    Xóa tất cả bộ lọc
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FilterDropdown
                                label="Chu kỳ đánh giá"
                                value={filters.academicYearId}
                                onChange={(val) => handleFilterChange('academicYearId', val)}
                                placeholder="Tất cả Chu kỳ"
                                options={academicYears.map(y => ({ value: y._id, label: y.name || y.code }))}
                                disabled={!filters.programId}
                            />

                            <FilterDropdown
                                label="Giai đoạn"
                                value={filters.programSubCycleId}
                                onChange={(val) => handleFilterChange('programSubCycleId', val)}
                                placeholder="Tất cả Giai đoạn"
                                options={programSubCycles.map(s => ({ value: s._id, label: s.name || s.code }))}
                                disabled={!filters.programId || !filters.academicYearId}
                            />

                            <FilterDropdown
                                label="Tiêu chuẩn"
                                value={filters.standardId}
                                onChange={(val) => handleFilterChange('standardId', val)}
                                placeholder="Tất cả tiêu chuẩn"
                                options={standards.map(s => ({ value: s._id, label: `${s.code} - ${s.name}` }))}
                                disabled={!filters.programId}
                            />

                            <FilterDropdown
                                label="Tiêu chí"
                                value={filters.criteriaId}
                                onChange={(val) => handleFilterChange('criteriaId', val)}
                                placeholder="Tất cả tiêu chí"
                                options={criteria.map(c => ({ value: c._id, label: `${c.code} - ${c.name}` }))}
                                disabled={!filters.standardId}
                            />
                        </div>
                    </div>
                )}
            </div>

            {selectedItems.length > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-900 border-2 border-blue-200 dark:border-blue-500/30 rounded-xl p-4 shadow-md">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-blue-900 dark:text-slate-100 font-semibold">
                            Đã chọn <strong className="text-lg text-blue-600 dark:text-blue-400">{selectedItems.length}</strong> minh chứng
                        </span>
                        <div className="flex space-x-3 flex-wrap">
                            <button
                                onClick={() => setSelectedItems([])}
                                className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-700 text-gray-700 dark:text-slate-100 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-slate-600 border-2 border-gray-300 dark:border-slate-600 font-semibold transition-all shadow-md"
                            >
                                <X className="h-4 w-4 mr-2" />
                                Hủy chọn
                            </button>
                            {canManageAll && !showOnlyExport && (
                                <button
                                    onClick={handleBulkApprove}
                                    className="inline-flex items-center px-5 py-2.5 bg-green-600 text-white text-sm rounded-xl hover:bg-green-700 font-semibold transition-all shadow-md"
                                >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Duyệt File
                                </button>
                            )}
                            {canManageEvidence && (
                                <button
                                    onClick={handleBulkDelete}
                                    className="inline-flex items-center px-5 py-2.5 bg-red-600 text-white text-sm rounded-xl hover:bg-red-700 font-semibold transition-all shadow-md"
                                >
                                    <Trash className="h-4 w-4 mr-2" />
                                    Xóa
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Chỉ hiển thị tiêu đề danh sách khi ở dạng list */}
            {viewMode === 'list' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                    <div className="px-6 py-4 border-b-2 border-blue-200 dark:border-white/40 bg-gradient-to-r from-blue-50 to-sky-50 dark:bg-none dark:bg-slate-800/50">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100">
                                Danh sách minh chứng
                                <span className="ml-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
                                    ({pagination.total} kết quả)
                                </span>
                            </h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col justify-center items-center py-16">
                            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                            <p className="text-gray-600 dark:text-slate-400 font-medium">Đang tải dữ liệu...</p>
                        </div>
                    ) : evidences.length === 0 ? (
                        <div className="p-16 text-center">
                            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <FileText className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">
                                {hasActiveFilters ? 'Không tìm thấy kết quả' : 'Chưa có minh chứng nào'}
                            </h3>
                            <p className="text-gray-500 dark:text-slate-400 mb-6">
                                {hasActiveFilters
                                    ? 'Thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác'
                                    : canManageAll ? 'Bắt đầu bằng cách tạo minh chứng đầu tiên' : 'Hiện tại bạn không có minh chứng nào được phân quyền'}
                            </p>
                            {hasActiveFilters ? (
                                <button
                                    onClick={clearFilters}
                                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg font-semibold transition-all"
                                >
                                    Xóa bộ lọc
                                </button>
                            ) : canManageAll ? (
                                <button
                                    onClick={navigateToCreateEvidence}
                                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg font-semibold transition-all"
                                >
                                    <Plus className="h-5 w-5 mr-2" />
                                    Tạo minh chứng mới
                                </button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900">
                                <tr>

                                    {canManageEvidence && (
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-12 align-middle">
                                            <input
                                                type="checkbox"
                                                checked={selectedItems.length === evidences.length && evidences.length > 0}
                                                onChange={toggleSelectAll}
                                                className="rounded border-gray-300 dark:border-slate-600 text-blue-600 dark:bg-slate-700 focus:ring-blue-500 w-4 h-4"
                                            />
                                        </th>
                                    )}
                                    <th className="px-2 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-12 align-middle">
                                        STT
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-28 align-middle">
                                        <div className="flex items-center justify-center gap-1">
                                            <span>Mã MC</span>
                                            <SortDropdown
                                                label="Mã minh chứng"
                                                currentSort={filters}
                                                onSort={handleSort}
                                                options={[
                                                    { label: 'Mã (A-Z)', sortBy: 'code', sortOrder: 'asc' },
                                                    { label: 'Mã (Z-A)', sortBy: 'code', sortOrder: 'desc' },
                                                    { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                    { label: 'Cũ nhất', sortBy: 'createdAt', sortOrder: 'asc' }
                                                ]}
                                            />
                                        </div>
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 align-middle min-w-[260px]">
                                        <div className="flex items-center justify-center gap-1">
                                            <span>Tên minh chứng</span>
                                            <SortDropdown
                                                label="Tên minh chứng"
                                                currentSort={filters}
                                                onSort={handleSort}
                                                options={[
                                                    { label: 'Tên (A-Z)', sortBy: 'name', sortOrder: 'asc' },
                                                    { label: 'Tên (Z-A)', sortBy: 'name', sortOrder: 'desc' },
                                                    { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                    { label: 'Cũ nhất', sortBy: 'createdAt', sortOrder: 'asc' }
                                                ]}
                                            />
                                        </div>
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-32 align-middle">
                                        <div className="flex items-center justify-center gap-1">
                                            <span>Tiêu chuẩn</span>
                                            <SortDropdown
                                                label="Tiêu chuẩn"
                                                currentSort={filters}
                                                onSort={handleSort}
                                                options={[
                                                    { label: 'Mã tiêu chuẩn (A-Z)', sortBy: 'standardCode', sortOrder: 'asc' },
                                                    { label: 'Mã tiêu chuẩn (Z-A)', sortBy: 'standardCode', sortOrder: 'desc' },
                                                    { label: 'Tên tiêu chuẩn (A-Z)', sortBy: 'standardName', sortOrder: 'asc' },
                                                    { label: 'Tên tiêu chuẩn (Z-A)', sortBy: 'standardName', sortOrder: 'desc' },
                                                    { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                    { label: 'Cũ nhất', sortBy: 'createdAt', sortOrder: 'asc' }
                                                ]}
                                            />
                                        </div>
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-32 align-middle">
                                        <div className="flex items-center justify-center gap-1">
                                            <span>Tiêu chí</span>
                                            <SortDropdown
                                                label="Tiêu chí"
                                                currentSort={filters}
                                                onSort={handleSort}
                                                options={[
                                                    { label: 'Mã tiêu chí (A-Z)', sortBy: 'criteriaCode', sortOrder: 'asc' },
                                                    { label: 'Mã tiêu chí (Z-A)', sortBy: 'criteriaCode', sortOrder: 'desc' },
                                                    { label: 'Tên tiêu chí (A-Z)', sortBy: 'criteriaName', sortOrder: 'asc' },
                                                    { label: 'Tên tiêu chí (Z-A)', sortBy: 'criteriaName', sortOrder: 'desc' },
                                                    { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                    { label: 'Cũ nhất', sortBy: 'createdAt', sortOrder: 'asc' }
                                                ]}
                                            />
                                        </div>
                                    </th>
                                    <th className="px-2 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-16 align-middle">
                                        Files
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-40 align-middle">
                                        Trạng thái
                                    </th>
                                    <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-24 align-middle">
                                        Ngày tạo
                                    </th>
                                    <th className={`px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-b-2 border-blue-200 dark:border-white/40 align-middle whitespace-nowrap ${canManageEvidence ? 'w-48 min-w-[170px]' : 'w-24 min-w-[80px] max-w-[100px]'}`}>
                                        Thao tác
                                    </th>
                                </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                {evidences.map((evidence, index) => (
                                    <tr key={evidence._id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors border-b border-gray-200 dark:border-white/5">
                                        {canManageEvidence && (
                                            <td className="px-3 py-3 text-center border-r border-gray-200 dark:border-white/5">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedItems.includes(evidence._id)}
                                                    onChange={() => toggleSelectItem(evidence._id)}
                                                    className="rounded border-gray-300 dark:border-slate-600 text-blue-600 dark:bg-slate-700 focus:ring-blue-500 w-4 h-4"
                                                />
                                            </td>
                                        )}
                                        <td className="px-2 py-3 text-center border-r border-gray-200 dark:border-white/5">
                                            <span className="text-sm font-semibold text-gray-700 dark:text-slate-300">
                                                {((pagination.current - 1) * filters.limit) + index + 1}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 text-center border-r border-gray-200 dark:border-white/5">
                                            <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-500/20">
                                                {evidence.code}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 border-r border-gray-200 dark:border-white/5">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 line-clamp-2" title={evidence.name}>
                                                    {evidence.name}
                                                </p>
                                                {evidence.documentNumber && (
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 truncate" title={`Số: ${evidence.documentNumber}`}>
                                                        Số: {evidence.documentNumber}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 border-r border-gray-200 dark:border-white/5">
                                            {evidence.standardId && (
                                                <div>
                                                    <button
                                                        onClick={() => toggleExpandRow(evidence._id)}
                                                        className="flex items-start space-x-1 text-xs hover:text-blue-600 dark:hover:text-blue-400 transition-colors w-full text-left"
                                                    >
                                                        {expandedRows[evidence._id] ? (
                                                            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                                                        ) : (
                                                            <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-gray-500 dark:text-slate-500" />
                                                        )}
                                                        <div className="flex-1">
                                                            <span className="font-bold text-blue-700 dark:text-blue-400">{evidence.standardId?.code}</span>
                                                            {expandedRows[evidence._id] && evidence.standardId?.name && (
                                                                <p className="mt-1 text-gray-600 dark:text-slate-400 leading-relaxed text-xs">
                                                                    {evidence.standardId?.name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-3 py-3 border-r border-gray-200 dark:border-white/5">
                                            {evidence.criteriaId && (
                                                <div>
                                                    <button
                                                        onClick={() => toggleExpandRow(evidence._id)}
                                                        className="flex items-start space-x-1 text-xs hover:text-blue-600 dark:hover:text-blue-400 transition-colors w-full text-left"
                                                    >
                                                        {expandedRows[evidence._id] ? (
                                                            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                                                        ) : (
                                                            <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-gray-500 dark:text-slate-500" />
                                                        )}
                                                        <div className="flex-1">
                                                            <span className="font-bold text-blue-700 dark:text-blue-400">{evidence.criteriaId?.code}</span>
                                                            {expandedRows[evidence._id] && evidence.criteriaId?.name && (
                                                                <p className="mt-1 text-gray-600 dark:text-slate-400 leading-relaxed text-xs">
                                                                    {evidence.criteriaId?.name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-2 py-3 text-center border-r border-gray-200 dark:border-white/5">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300">
                                                {evidence.files?.length || 0}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 text-center border-r border-gray-200 dark:border-white/5 min-w-[10rem]">
                                            <ApprovalStatusBadge evidence={evidence} />
                                        </td>
                                        <td className="px-3 py-3 text-center border-r border-gray-200 dark:border-white/5 text-xs font-medium text-gray-600 dark:text-slate-400">
                                            {formatDate(evidence.createdAt)}
                                        </td>
                                        <td className={`px-3 py-3 align-middle text-center whitespace-nowrap ${canManageEvidence ? 'w-48 min-w-[170px]' : 'w-24 min-w-[80px] max-w-[100px]'}`}>
                                            <div className="flex items-center justify-center gap-2">
                                                <ActionButton
                                                    icon={Eye}
                                                    variant="view"
                                                    size="sm"
                                                    onClick={() => handleViewDetail(evidence._id)}
                                                    title="Xem chi tiết"
                                                />

                                                {canManageEvidence && (
                                                    <>
                                                        <ActionButton
                                                            icon={Edit}
                                                            variant="edit"
                                                            size="sm"
                                                            onClick={() => handleEdit(evidence)}
                                                            title="Chỉnh sửa"
                                                        />

                                                        <ActionButton
                                                            icon={ArrowRightLeft}
                                                            variant="primary"
                                                            size="sm"
                                                            onClick={() => handleMove(evidence)}
                                                            title="Di chuyển"
                                                        />

                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            onClick={() => handleDelete(evidence._id)}
                                                            title="Xóa"
                                                        />
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <PaginationContent />
                </div>
            )}

            {/* Hiển thị dạng lưới */}
            {viewMode === 'grid' && (
                <>
                    {loading ? (
                        <div className="flex flex-col justify-center items-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-white/40 shadow-lg">
                            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                            <p className="text-gray-600 dark:text-slate-400 font-medium">Đang tải dữ liệu...</p>
                        </div>
                    ) : evidences.length === 0 ? (
                        <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-white/40 shadow-lg">
                            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <FileText className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">
                                {hasActiveFilters ? 'Không tìm thấy kết quả' : 'Chưa có minh chứng nào'}
                            </h3>
                            <p className="text-gray-500 dark:text-slate-400 mb-6">
                                {hasActiveFilters
                                    ? 'Thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác'
                                    : canManageAll ? 'Bắt đầu bằng cách tạo minh chứng đầu tiên' : 'Hiện tại bạn không có minh chứng nào được phân quyền'}
                            </p>
                            {hasActiveFilters ? (
                                <button
                                    onClick={clearFilters}
                                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg font-semibold transition-all"
                                >
                                    Xóa bộ lọc
                                </button>
                            ) : canManageAll ? (
                                <button
                                    onClick={navigateToCreateEvidence}
                                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg font-semibold transition-all"
                                >
                                    <Plus className="h-5 w-5 mr-2" />
                                    Tạo minh chứng mới
                                </button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                            {evidences.map((evidence) => (
                                <div key={evidence._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
                                    <div className="p-6 flex-1">
                                        {/* Header */}
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="p-3 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                                                    <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                                </div>
                                                <div>
                                                    <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-500/20 block w-fit mb-1">
                                                        {evidence.code}
                                                    </span>
                                                    <span className="text-xs text-gray-500 dark:text-slate-400">{formatDate(evidence.createdAt)}</span>
                                                </div>
                                            </div>
                                            <ApprovalStatusBadge evidence={evidence} />
                                        </div>

                                        {/* Content */}
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 line-clamp-2 mb-2" title={evidence.name}>
                                            {evidence.name}
                                        </h3>
                                        {evidence.documentNumber && (
                                            <p className="text-sm text-gray-600 dark:text-slate-300 mb-4 flex items-center gap-2">
                                                <span className="font-semibold">Số:</span> {evidence.documentNumber}
                                            </p>
                                        )}

                                        {/* Meta info */}
                                        <div className="space-y-2 mt-4 pt-4 border-t border-gray-100 dark:border-white/40">
                                            {evidence.standardId && (
                                                <div className="flex items-center text-sm text-gray-600 dark:text-slate-300">
                                                    <span className="w-20 font-semibold text-gray-500 dark:text-slate-500 text-xs uppercase">Tiêu chuẩn:</span>
                                                    <span className="font-medium text-blue-700 dark:text-blue-400 truncate flex-1" title={evidence.standardId?.name}>
                                                        {evidence.standardId?.code}
                                                    </span>
                                                </div>
                                            )}
                                            {evidence.criteriaId && (
                                                <div className="flex items-center text-sm text-gray-600 dark:text-slate-300">
                                                    <span className="w-20 font-semibold text-gray-500 dark:text-slate-500 text-xs uppercase">Tiêu chí:</span>
                                                    <span className="font-medium text-blue-700 dark:text-blue-400 truncate flex-1" title={evidence.criteriaId?.name}>
                                                        {evidence.criteriaId?.code}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="flex items-center text-sm text-gray-600 dark:text-slate-300">
                                                <span className="w-20 font-semibold text-gray-500 dark:text-slate-500 text-xs uppercase">Files:</span>
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300">
                                                    {evidence.files?.length || 0}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="px-6 py-4 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl">
                                        <div className="flex items-center justify-end gap-2">
                                            <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(evidence._id)} title="Xem chi tiết" />
                                            {canManageEvidence && (
                                                <>
                                                    <ActionButton icon={Edit} variant="edit" size="sm" onClick={() => handleEdit(evidence)} title="Chỉnh sửa" />
                                                    <ActionButton icon={ArrowRightLeft} variant="primary" size="sm" onClick={() => handleMove(evidence)} title="Di chuyển" />
                                                    <ActionButton icon={Trash2} variant="delete" size="sm" onClick={() => handleDelete(evidence._id)} title="Xóa" />
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40 overflow-hidden mt-6">
                        <PaginationContent />
                    </div>
                </>
            )}

            {showMoveModal && selectedEvidence && (
                <MoveEvidenceModal
                    evidence={selectedEvidence}
                    onClose={() => {
                        setShowMoveModal(false)
                        setSelectedEvidence(null)
                    }}
                    onSuccess={handleMoveSuccess}
                />
            )}

            {showApproveModal && (
                <ApproveFilesModal
                    evidenceIds={selectedItems}
                    onClose={() => setShowApproveModal(false)}
                    onSuccess={handleApproveSuccess}
                />
            )}

            {showImportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-bold text-gray-900">
                                Import minh chứng
                            </h3>
                            <button
                                onClick={() => {
                                    setShowImportModal(false)
                                    setImportFile(null)
                                    setImportResult(null)
                                    setImportProgress(0)
                                    setShowImportResultModal(false)
                                }}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-all"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {!filters.programId ? (
                                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                                    <p className="text-sm text-yellow-800">
                                        <strong>Lưu ý:</strong> Vui lòng chọn Chuyên đề trước khi import
                                    </p>
                                </div>
                            ) : null}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Chọn file Excel <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={handleImportFileSelect}
                                    className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                {importFile && (
                                    <p className="text-sm text-green-600 mt-2">
                                        ✓ File: {importFile.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Chế độ import
                                </label>
                                <select
                                    value={importMode}
                                    onChange={(e) => setImportMode(e.target.value)}
                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="create">Tạo mới</option>
                                    <option value="update">Cập nhật</option>
                                </select>
                            </div>

                            <div className="flex space-x-3 pt-4 border-t border-gray-200">
                                <button
                                    onClick={() => {
                                        setShowImportModal(false)
                                        setImportFile(null)
                                        setImportResult(null)
                                        setImportProgress(0)
                                        setShowImportResultModal(false)
                                    }}
                                    disabled={isImporting}
                                    className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 disabled:opacity-50 transition-all font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleImportSubmit}
                                    disabled={isImporting || !importFile || !filters.programId}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium inline-flex items-center justify-center"
                                >
                                    {isImporting ? (
                                        <>
                                            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                            Đang import...
                                        </>
                                    ) : (
                                        <>
                                            <FileUp className="h-5 w-5 mr-2" />
                                            Import
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showEditModal && editingEvidence && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col border border-gray-200 dark:border-white/30 animate-in zoom-in-95 duration-200 my-8">
                        {/* Header với gradient màu xanh da trời */}
                        <div className="bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 p-6 shrink-0 border-b border-transparent dark:border-white/20">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 min-w-0">
                                    <div className="w-12 h-12 shrink-0 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-inner">
                                        <Edit className="w-6 h-6 text-white" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-xl font-bold text-white truncate" title={`Chỉnh sửa minh chứng: ${editingEvidence.code}`}>
                                            Chỉnh sửa minh chứng
                                        </h2>
                                        <p className="text-sky-100 text-sm mt-0.5 truncate">
                                            Mã: <span className="font-semibold text-white">{editingEvidence.code}</span>
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditModal(false)
                                        setEditingEvidence(null)
                                    }}
                                    className="w-10 h-10 shrink-0 bg-white/20 text-white backdrop-blur-sm rounded-xl hover:bg-white/30 transition-all flex items-center justify-center cursor-pointer ml-3"
                                    title="Đóng"
                                >
                                    <X size={22} />
                                </button>
                            </div>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleEditSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                    Tên minh chứng <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={editForm.name}
                                    onChange={handleEditInputChange}
                                    required
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                        Số hiệu văn bản
                                    </label>
                                    <input
                                        type="text"
                                        name="documentNumber"
                                        value={editForm.documentNumber}
                                        onChange={handleEditInputChange}
                                        placeholder="Nhập số hiệu..."
                                        className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                        Trạng thái <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        name="status"
                                        value={editForm.status}
                                        onChange={handleEditInputChange}
                                        className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm transition-all cursor-pointer"
                                    >
                                        <option value="new">Tạo mới</option>
                                        <option value="in_progress">Đang thực hiện</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                    Mô tả
                                </label>
                                <textarea
                                    name="description"
                                    value={editForm.description}
                                    onChange={handleEditInputChange}
                                    placeholder="Nhập mô tả minh chứng..."
                                    rows={3}
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm resize-none transition-all"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditModal(false)
                                        setEditingEvidence(null)
                                    }}
                                    className="px-5 py-2.5 border-2 border-gray-300 dark:border-slate-600 rounded-xl text-sm font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all cursor-pointer"
                                >
                                    Lưu thay đổi
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {showImportResultModal && importResult && typeof window !== 'undefined' && createPortal(
                <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-[9999] px-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 md:p-8">
                        <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-6">
                            Kết quả import minh chứng
                        </h3>

                        <div className="border border-gray-200 rounded-xl overflow-hidden mb-6">
                            <table className="w-full text-sm">
                                <thead className="bg-blue-50">
                                    <tr>
                                        <th className="w-16 px-3 py-2 text-center font-semibold text-gray-700 border-r">STT</th>
                                        <th className="px-4 py-2 text-left font-semibold text-gray-700 border-r">Nội dung</th>
                                        <th className="w-32 px-4 py-2 text-center font-semibold text-gray-700">Số lượng</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">1</td>
                                        <td className="px-4 py-2">Tiêu chuẩn import thành công</td>
                                        <td className="px-4 py-2 text-center font-semibold">{importResult.standardsSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">2</td>
                                        <td className="px-4 py-2">Tiêu chuẩn import thất bại</td>
                                        <td className="px-4 py-2 text-center font-semibold">{importResult.standardsFailed ?? 0}</td>
                                    </tr>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">3</td>
                                        <td className="px-4 py-2">Tiêu chí import thành công</td>
                                        <td className="px-4 py-2 text-center font-semibold">{importResult.criteriaSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">4</td>
                                        <td className="px-4 py-2">Tiêu chí import thất bại</td>
                                        <td className="px-4 py-2 text-center font-semibold">{importResult.criteriaFailed ?? 0}</td>
                                    </tr>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">5</td>
                                        <td className="px-4 py-2">Minh chứng import thành công</td>
                                        <td className="px-4 py-2 text-center font-semibold">{importResult.evidencesSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t">
                                        <td className="px-3 py-2 text-center">6</td>
                                        <td className="px-4 py-2">Minh chứng import thất bại</td>
                                        <td className="px-4 py-2 text-center font-semibold text-red-600">{importResult.evidencesFailed ?? 0}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="mb-6 text-xs md:text-sm text-gray-700">
                            <p className="font-semibold mb-1">Một số loại lỗi có thể xảy ra:</p>
                            <ul className="list-disc pl-5 space-y-1">
                                <li>Sai cấu hình mã minh chứng (không đúng dạng Hn.ab.cd.ef)</li>
                                <li>Không tìm thấy mã tiêu chuẩn / tiêu chí tương ứng trong hệ thống</li>
                                <li>Trùng mã minh chứng đã tồn tại trong Chu kỳ Đánh giá</li>
                                <li>Thiếu tên tiêu chuẩn / tiêu chí / minh chứng để tạo mới</li>
                            </ul>
                        </div>

                        {Array.isArray(importResult.errors) && importResult.errors.length > 0 && (
                            <div className="mb-6 text-xs text-gray-700 max-h-40 overflow-y-auto border border-red-100 rounded-lg p-3 bg-red-50">
                                <p className="font-semibold text-red-700 mb-1">Một số lỗi chi tiết:</p>
                                <ul className="list-disc pl-5 space-y-0.5 text-red-700">
                                    {importResult.errors.slice(0, 10).map((err, idx) => {
                                        const row = err?.row ? `Dòng ${err.row}: ` : ''
                                        const code = err?.code ? `[${err.code}] ` : ''
                                        const msg = err?.message || JSON.stringify(err)
                                        return (
                                            <li key={idx}>{row}{code}{msg}</li>
                                        )
                                    })}
                                    {importResult.errors.length > 10 && (
                                        <li>... và {importResult.errors.length - 10} lỗi khác</li>
                                    )}
                                </ul>
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    const url = importResult.errorFileUrl
                                    const link = document.createElement('a')
                                    link.href = url
                                    link.target = '_blank'
                                    link.rel = 'noopener noreferrer'
                                    link.click()
                                }}
                                disabled={!importResult.errorFileUrl}
                                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors flex items-center justify-center ${
                                    importResult.errorFileUrl
                                        ? 'border-blue-600 text-blue-600 hover:bg-blue-50'
                                        : 'border-gray-300 text-gray-400 cursor-not-allowed'
                                }`}
                            >
                                Tải file Excel lỗi
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowImportResultModal(false)
                                    setImportResult(null)
                                }}
                                className="px-8 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors self-end md:self-auto"
                            >
                                OK
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Popup Modal Thêm mới minh chứng */}
            <AddEvidenceModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onSuccess={() => {
                    fetchEvidences()
                }}
                initialProgramId={filters.programId || effectiveProgramId}
                initialAcademicYearId={filters.academicYearId}
                initialProgramSubCycleId={filters.programSubCycleId}
                initialStandardId={filters.standardId}
                initialCriteriaId={filters.criteriaId}
            />
        </div>
    )
}