import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'

import {
    Plus,
    FileText,
    Loader2,
    Search,
    Filter,
    RefreshCw,
    List,
    LayoutGrid,

    UserCheck,
    SlidersHorizontal,
    X,
    Download,
    ChevronDown,
    Clock,
    Users,
    CheckCircle,
    XCircle
} from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import ReportListTable from '../../components/reports/status/ReportListTable'
import { formatDate } from '../../utils/helpers'
import * as XLSX from 'xlsx'
import ReportDetailPopup from '../../components/reports/ReportDetailPopup'

export default function ReportsManagement() {

    const router = useRouter()
    const { user, isLoading } = useAuth()
    const { state: appState } = useApp()

    const [detailModalOpen, setDetailModalOpen] = useState(false)
    const [detailReportId, setDetailReportId] = useState('')

    const getQueryParamFromPath = (path, key) => {
        try {
            const raw = typeof path === 'string' ? path : ''
            const queryString = raw.includes('?') ? raw.split('?')[1] : ''
            const params = new URLSearchParams(queryString)
            return params.get(key) || ''
        } catch {
            return ''
        }
    }

    const rawType = router.query?.type
    const queryType = Array.isArray(rawType) ? rawType[0] : rawType
    const queryProgramId = typeof router.query?.programId === 'string' ? router.query.programId : ''

    const asPathType = getQueryParamFromPath(router.asPath, 'type')
    const asPathProgramId = getQueryParamFromPath(router.asPath, 'programId')

    let locationType = ''
    let locationProgramId = ''
    if (typeof window !== 'undefined') {
        try {
            const params = new URLSearchParams(window.location.search || '')
            locationType = params.get('type') || ''
            locationProgramId = params.get('programId') || ''
        } catch {
        }
    }

    const effectiveQueryType = queryType || asPathType || locationType
    const effectiveQueryProgramId = queryProgramId || asPathProgramId || locationProgramId

    useEffect(() => {
        if (!router.isReady) return
        const viewIdRaw = router.query?.viewReportId
        const viewId = Array.isArray(viewIdRaw) ? viewIdRaw[0] : viewIdRaw

        if (typeof viewId === 'string' && viewId.trim()) {
            setDetailReportId(viewId)
            setDetailModalOpen(true)
        } else {
            setDetailModalOpen(false)
            setDetailReportId('')
        }
    }, [router.isReady, router.query?.viewReportId])

    useEffect(() => {
        if (typeof window === 'undefined') return

        const onMessage = (event) => {
            const data = event?.data
            if (!data || typeof data !== 'object') return
            if (data.type !== 'closeReportDetailModal') return
            handleCloseDetailModal()
        }

        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [router.isReady, router.asPath])

    const handleCloseDetailModal = () => {
        setDetailModalOpen(false)
        setDetailReportId('')

        if (!router.isReady) return

        const nextQuery = { ...router.query }
        delete nextQuery.viewReportId

        router.replace(
            {
                pathname: '/reports/reports',
                query: nextQuery,
            },
            undefined,
            { shallow: true }
        )
    }

    const getReturnToWithoutViewId = () => {
        try {
            if (typeof window === 'undefined') return '/reports/reports'
            const url = new URL(window.location.href)
            url.searchParams.delete('viewReportId')
            return url.pathname + url.search
        } catch {
            return '/reports/reports'
        }
    }

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isManagerOrAdmin = userRoles.includes('manager') || userRoles.includes('admin')
    const isReporter = userRoles.includes('reporter')
    const isEvaluator = userRoles.includes('evaluator')

    const [activeType, setActiveType] = useState('overall_tdg')
    const [viewMode, setViewMode] = useState('list')
    const [loading, setLoading] = useState(false)
    const [reports, setReports] = useState([])
    const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0, limit: 10, hasNext: false, hasPrev: false })

    const [showFilters, setShowFilters] = useState(false)
    const [filters, setFilters] = useState({
        search: '',
        status: '',
        createdByMe: false,
        academicYearId: '',
        programSubCycleId: '',
        programId: '',
        standardId: '',
        criteriaId: '',
        fromDate: '', 
        toDate: '', 
        createdBy: ''
    })

    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])

    const [showExportMenu, setShowExportMenu] = useState(false)
    const [usersList, setUsersList] = useState([])
    const [showEditRequestsModal, setShowEditRequestsModal] = useState(false)
    const [pendingEditRequests, setPendingEditRequests] = useState([])

    const fetchSeqRef = useRef(0)

    useEffect(() => {
        if (!router.isReady) return

        const allowedTypes = ['overall_tdg', 'standard', 'criteria', 'survey']

        if (effectiveQueryType && allowedTypes.includes(effectiveQueryType) && effectiveQueryType !== activeType) {
            setActiveType(effectiveQueryType)
        }

        let fromStorage = ''
        if (typeof window !== 'undefined') {
            try {
                fromStorage = window.localStorage.getItem('selectedProgramId') || ''
            } catch {
            }
        }

        const preferred = fromStorage
        const targetProgramId = effectiveQueryProgramId || appState?.selectedProgramId || preferred || ''

        if (targetProgramId) {
            if (String(filters.programId) !== String(targetProgramId)) {
                setFilters(prev => ({
                    ...prev,
                    programId: targetProgramId,
                    standardId: '',
                    criteriaId: '',
                    academicYearId: '',
                    programSubCycleId: ''
                }))
            }
            return
        }
    }, [router.isReady, router.asPath, router.query?.type, router.query?.programId, appState?.selectedProgramId])

    useEffect(() => {
        if (!router?.events) return

        const handleRouteChangeComplete = (url) => {
            const raw = typeof url === 'string' ? url : ''
            if (!raw.startsWith('/reports/reports')) return

            const programId = getQueryParamFromPath(raw, 'programId')
            const type = getQueryParamFromPath(raw, 'type')

            if (programId && String(filters.programId) !== String(programId)) {
                setFilters(prev => ({
                    ...prev,
                    programId,
                    standardId: '',
                    criteriaId: '',
                    academicYearId: '',
                    programSubCycleId: ''
                }))
            }

            if (!user || isLoading) return
            if (raw.includes('programId=') && !programId) return

            fetchReports(1, null, { programId, type })
        }

        router.events.on('routeChangeComplete', handleRouteChangeComplete)
        return () => {
            router.events.off('routeChangeComplete', handleRouteChangeComplete)
        }
    }, [router, router?.events, user, isLoading, filters.programId])

    useEffect(() => {
        if (!filters.programId) return
        if (typeof window !== 'undefined') {
            try {
                window.localStorage.setItem('selectedProgramId', String(filters.programId))
            } catch {
            }
        }

        fetchAcademicYearsByProgram(filters.programId)
        fetchStandards(filters.programId, filters.academicYearId, filters.programSubCycleId)
    }, [filters.programId])

    useEffect(() => {
        if (!filters.programId || !filters.academicYearId) {
            setProgramSubCycles([])
            if (filters.programSubCycleId) {
                setFilters(prev => ({
                    ...prev,
                    programSubCycleId: '',
                    standardId: '',
                    criteriaId: ''
                }))
            }
            return
        }
        fetchProgramSubCycles(filters.programId, filters.academicYearId)
    }, [filters.programId, filters.academicYearId])

    useEffect(() => {
        if (!filters.programId) return
        fetchStandards(filters.programId, filters.academicYearId, filters.programSubCycleId)
    }, [filters.programId, filters.academicYearId, filters.programSubCycleId])

    const FilterDropdown = ({
        value,
        onChange,
        placeholder,
        options,
        disabled = false,
        className = '',
        searchable = false,
        searchPlaceholder = 'Tìm kiếm...'
    }) => {
        const [isOpen, setIsOpen] = useState(false)
        const [searchQuery, setSearchQuery] = useState('')

        const selected = (Array.isArray(options) ? options : []).find(o => o.value === value)
        const safeOptions = Array.isArray(options) ? options : []
        const filteredOptions = searchable
            ? safeOptions.filter(opt => String(opt?.label || '').toLowerCase().includes(String(searchQuery || '').toLowerCase()))
            : safeOptions

        return (
            <div className={`relative ${className}`}>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                        if (!disabled) setIsOpen(prev => !prev)
                        if (!disabled && !isOpen) setSearchQuery('')
                    }}
                    className={`w-full px-4 py-3 border border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-sm flex items-center justify-between transition-all ${
                        disabled
                            ? 'text-gray-400 dark:text-slate-500 cursor-not-allowed bg-gray-100 dark:bg-white/5'
                            : 'text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500'
                    }`}
                >
                    <span className={`truncate ${!selected ? 'text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-100'}`}>
                        {selected ? selected.label : placeholder}
                    </span>
                    <ChevronDown className="w-4 h-4 ml-2 text-gray-400 dark:text-slate-500" />
                </button>

                {isOpen && !disabled && (
                    <div className="absolute left-0 right-0 mt-2 w-full bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-white/40 max-h-64 overflow-auto custom-scrollbar z-30 animate-in fade-in zoom-in duration-100">
                        {searchable && (
                            <div className="p-3 border-b border-gray-200 dark:border-white/10">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={searchPlaceholder}
                                    className="w-full px-3 py-2 border border-gray-200 dark:border-white/20 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                                />
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                onChange('')
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-white/5 ${
                                !selected ? 'text-sky-600 dark:text-sky-400 font-medium bg-sky-50/60 dark:bg-sky-500/10' : 'text-gray-700 dark:text-slate-300'
                            }`}
                        >
                            {placeholder}
                        </button>
                        {filteredOptions.length === 0 ? (
                            <div className="px-4 py-3 text-sm text-gray-500 dark:text-slate-400">
                                Không tìm thấy
                            </div>
                        ) : (
                            filteredOptions.map(opt => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value)
                                        setIsOpen(false)
                                    }}
                                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-white/5 ${
                                        value === opt.value ? 'text-sky-600 dark:text-sky-400 font-medium bg-sky-50/60 dark:bg-sky-500/10' : 'text-gray-700 dark:text-slate-300'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        )
    }

    useEffect(() => {
        if (isLoading || !user) return

        const wantsProgramFromUrl = typeof router.asPath === 'string' && router.asPath.includes('programId=')
        if (wantsProgramFromUrl && !effectiveQueryProgramId) return

        fetchReports(1)
    }, [
        user,
        isLoading,
        router.asPath,
        activeType,
        filters.status,
        filters.createdByMe,
        filters.programId,
        filters.standardId,
        filters.criteriaId,
        filters.fromDate,
        filters.toDate,
        filters.createdBy,
        filters.academicYearId,
        filters.programSubCycleId
    ])

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                // Gọi API lấy tất cả người dùng mà không truyền tham số để tránh lỗi validation 400
                const response = await apiMethods.users.getAll();
                
                // Kiểm tra nhiều cấu trúc dữ liệu trả về khác nhau từ API
                const userData = response.data?.data?.users || 
                                 response.data?.users || 
                                 response.data?.data || 
                                 (Array.isArray(response.data) ? response.data : []);
                
                setUsersList(userData);
            } catch (error) {
                console.error('Error fetching users:', error);
                setUsersList([]);
            }
        };
        fetchUsers();
    }, []);

    const fetchAcademicYearsByProgram = async (programId) => {
        if (!programId) {
            setAcademicYears([])
            return
        }
        try {
            const res = await apiMethods.academicYears.getByProgram(programId)
            const list = res?.data?.success
                ? (Array.isArray(res.data.data) ? res.data.data : [])
                : []
            setAcademicYears(list)

            // Tự động chọn Chu kỳ theo cấu hình: ưu tiên isCurrent = true, rồi đến user profile, rồi item đầu tiên
            const currentYear = list.find((y) => y?.isCurrent)
            const preferredYearId = (currentYear ? (currentYear._id || currentYear.id) : null)
                || (user?.currentAcademicYearId && list.some((y) => String(y?._id || y?.id) === String(user.currentAcademicYearId)) ? user.currentAcademicYearId : '')
                || (list[0]?._id || list[0]?.id || '')

            if (preferredYearId) {
                setFilters(prev => ({
                    ...prev,
                    academicYearId: String(preferredYearId)
                }))
            }
        } catch (e) {
            setAcademicYears([])
        }
    }

    const fetchProgramSubCycles = async (programId, academicYearId) => {
        if (!programId || !academicYearId) {
            setProgramSubCycles([])
            return
        }
        try {
            const yearHeaders = { 'x-academic-year': String(academicYearId) }

            const [pscRes, ayscRes] = await Promise.all([
                apiMethods.programSubCycles.getAll({
                    academicYearId,
                    programId,
                    status: 'active'
                }, yearHeaders).catch(() => ({ data: { data: [] } })),
                apiMethods.academicYearSubCycles.getAll(undefined, yearHeaders).catch(() => ({ data: { data: [] } }))
            ])

            let pscItems = Array.isArray(pscRes?.data?.data) ? pscRes.data.data : []
            const ayscItems = Array.isArray(ayscRes?.data?.data) ? ayscRes.data.data : []

            if (ayscItems.length > 0) {
                const existingNames = new Set(pscItems.map((p) => String(p.name || '').trim().toLowerCase()))
                const missingInPsc = ayscItems.filter((sc) => sc.name && !existingNames.has(String(sc.name).trim().toLowerCase()))

                if (missingInPsc.length > 0) {
                    try {
                        const cycleRes = await apiMethods.programCycles.getAll(undefined, yearHeaders)
                        const cycles = cycleRes?.data?.data || []
                        const matchingCycle = cycles.find((c) => {
                            const pid = String(typeof c?.programId === 'object' ? (c?.programId?._id || c?.programId?.id) : c?.programId || '')
                            return pid === String(programId)
                        })

                        if (matchingCycle?._id) {
                            for (const m of missingInPsc) {
                                const createdRes = await apiMethods.programSubCycles.create({
                                    programCycleId: matchingCycle._id,
                                    name: m.name,
                                    startDate: m.startDate || undefined,
                                    endDate: m.endDate || undefined,
                                    order: m.order || 1,
                                    status: m.status || 'active',
                                    isCurrent: !!m.isCurrent
                                }, yearHeaders).catch(() => null)

                                if (createdRes?.data?.data) {
                                    pscItems.push(createdRes.data.data)
                                } else {
                                    pscItems.push({
                                        _id: m._id,
                                        name: m.name,
                                        order: m.order,
                                        status: m.status,
                                        isCurrent: m.isCurrent
                                    })
                                }
                            }
                        } else {
                            missingInPsc.forEach((m) => {
                                pscItems.push({
                                    _id: m._id,
                                    name: m.name,
                                    order: m.order,
                                    status: m.status,
                                    isCurrent: m.isCurrent
                                })
                            })
                        }
                    } catch (syncErr) {
                        missingInPsc.forEach((m) => {
                            pscItems.push({
                                _id: m._id,
                                name: m.name,
                                order: m.order,
                                status: m.status,
                                isCurrent: m.isCurrent
                            })
                        })
                    }
                }
            }

            pscItems.sort((a, b) => (Number(a.order) || 1) - (Number(b.order) || 1))
            setProgramSubCycles(pscItems)

            // Tự động chọn Giai đoạn theo cấu hình: ưu tiên isCurrent = true, rồi đến item đầu tiên
            const currentSubCycle = pscItems.find((sc) => sc?.isCurrent)
            const preferredSubCycleId = (currentSubCycle ? (currentSubCycle._id || currentSubCycle.id) : null)
                || (pscItems[0]?._id || pscItems[0]?.id || '')

            if (preferredSubCycleId) {
                setFilters(prev => ({
                    ...prev,
                    programSubCycleId: String(preferredSubCycleId)
                }))
            }
        } catch (e) {
            setProgramSubCycles([])
        }
    }

    const fetchStandards = async (programId, academicYearId, programSubCycleId) => {
        if (!programId) return;
        try {
            const params = {
                programId,
                ...(academicYearId ? { academicYearId } : {}),
                ...(programSubCycleId ? { programSubCycleId } : {})
            }
            const response = await apiMethods.standards.getAll(params);
            setStandards(response.data?.data?.standards || response.data?.data || []);
        } catch (error) {
            setStandards([]);
        }
    };

    const fetchCriteria = async (standardId, academicYearId, programSubCycleId) => {
        if (!standardId) return;
        try {
            const params = {
                standardId,
                ...(academicYearId ? { academicYearId } : {}),
                ...(programSubCycleId ? { programSubCycleId } : {})
            }
            const response = await apiMethods.criteria.getAll(params);
            setCriteria(response.data?.data?.criterias || response.data?.data?.criteria || []);
        } catch (error) {
            setCriteria([]);
        }
    };

    const fetchReports = async (page = 1, customLimit = null, overrides = {}) => {
        const requestSeq = ++fetchSeqRef.current
        try {
            setLoading(true)

            const currentLimit = customLimit || pagination.limit;

            const allowedTypes = ['overall_tdg', 'standard', 'criteria', 'survey']
            const overrideType = typeof overrides?.type === 'string' ? overrides.type : ''
            const overrideProgramId = typeof overrides?.programId === 'string' ? overrides.programId : ''
            const nextType = overrideType || effectiveQueryType || activeType
            const effectiveType = allowedTypes.includes(nextType) ? nextType : activeType
            const effectiveProgramId = overrideProgramId || effectiveQueryProgramId || filters.programId

            const params = {
                page,
                limit: currentLimit,
                type: effectiveType,
                sortBy: 'createdAt',
                sortOrder: 'desc',
                ...filters,
                programId: effectiveProgramId
            }

            if (filters.createdByMe) {
                params.createdBy = user._id
            }
            delete params.createdByMe

            if (isEvaluator) {
                params.evaluatorId = user._id
            }

            Object.keys(params).forEach(key => {
                if (params[key] === '' || params[key] === null || params[key] === undefined) {
                    delete params[key]
                }
            })

            const response = await apiMethods.reports.getAll(params)
            const data = response.data?.data || response.data

            const paginationData = data?.pagination || {}

            if (requestSeq !== fetchSeqRef.current) {
                return
            }

            setReports(data?.reports || [])
            setPagination({
                current: page,
                pages: paginationData.pages || Math.ceil((paginationData.total || 0) / currentLimit) || 1,
                total: paginationData.total || 0,
                limit: currentLimit,
                hasNext: Boolean(paginationData.hasNext),
                hasPrev: Boolean(paginationData.hasPrev),
            })

        } catch (error) {
            if (requestSeq === fetchSeqRef.current) {
                console.error("Fetch reports error:", error)
                toast.error('Không thể tải danh sách báo cáo')
                setReports([])
            }
        } finally {
            if (requestSeq === fetchSeqRef.current) {
                setLoading(false)
            }
        }
    }

    const handleSearch = (e) => {
        if (e.key === 'Enter') {
            fetchReports(1)
        }
    }

    const handleFilterChange = (name, value) => {
        setFilters(prev => {
            const newFilters = { ...prev, [name]: value }

            if (name === 'programId') {
                setStandards([])
                setCriteria([])
                setProgramSubCycles([])
                newFilters.standardId = ''
                newFilters.criteriaId = ''
                newFilters.academicYearId = ''
                newFilters.programSubCycleId = ''
                if (newFilters.programId) {
                    fetchAcademicYearsByProgram(newFilters.programId)
                    fetchStandards(newFilters.programId, newFilters.academicYearId, newFilters.programSubCycleId)
                }
            } else if (name === 'academicYearId') {
                setProgramSubCycles([])
                setStandards([])
                setCriteria([])
                newFilters.programSubCycleId = ''
                newFilters.standardId = ''
                newFilters.criteriaId = ''
                if (newFilters.programId && newFilters.academicYearId) {
                    fetchProgramSubCycles(newFilters.programId, newFilters.academicYearId)
                }
            } else if (name === 'programSubCycleId') {
                setStandards([])
                setCriteria([])
                newFilters.standardId = ''
                newFilters.criteriaId = ''
                if (newFilters.programId) {
                    fetchStandards(newFilters.programId, newFilters.academicYearId, newFilters.programSubCycleId)
                }
            } else if (name === 'standardId') {
                setCriteria([])
                newFilters.criteriaId = ''
                if (newFilters.standardId) {
                    fetchCriteria(newFilters.standardId, newFilters.academicYearId, newFilters.programSubCycleId)
                }
            }

            // Không gọi fetchReports trực tiếp ở đây để tránh gọi trùng với useEffect
            // Việc load lại danh sách sẽ do useEffect theo dõi "filters" đảm nhiệm
            return newFilters
        })
    }

    const handlePageChange = (newPage) => {
        fetchReports(newPage)
    }

    const handleLimitChange = (newLimit) => {
        fetchReports(1, parseInt(newLimit));
    }

    const handleActionSuccess = () => {
        fetchReports(pagination.current)
    }

    const getTypeText = (type) => {
        const labels = {
            'criteria': 'Báo cáo Tiêu chí',
            'standard': 'Báo cáo Tiêu chuẩn',
            'overall_tdg': 'Báo cáo TĐG',
            'survey': 'Khảo sát',
        }
        return labels[type] || type
    }

    const getStatusText = (status) => {
        const texts = {
            draft: 'Bản nháp',
            public: 'Công khai',
            approved: 'Đã duyệt',
            rejected: 'Bị từ chối',
            published: 'Đã phát hành',
            submitted: 'Chờ duyệt',
            in_evaluation: 'Đang đánh giá'
        }
        return texts[status] || status
    }

    const renderCreatedDateTime = (value) => {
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
                <span className="text-xs text-gray-500">{formatDate(value)}</span>
            </div>
        )
    }

    const handleExport = (format = 'csv') => {
        if (!reports || reports.length === 0) {
            toast.error('Không có dữ liệu để xuất')
            return
        }

        try {
            const headers = [
                'STT',
                'Nhiệm vụ',
                'Mã báo cáo',
                'Loại',
                'Tiêu chuẩn',
                'Tiêu chí',
                'Trạng thái',
                'Người tạo',
                'Ngày tạo'
            ]

            const rows = reports.map((report, index) => {
                const currentPage = pagination.current || 1
                const limit = pagination.limit || 10
                const stt = (currentPage - 1) * limit + index + 1

                const taskCode = report.taskId?.taskCode || report.taskCode || ''
                const createdAtStr = formatDate(report.createdAt, 'DD/MM/YYYY HH:mm')

                const typeText = getTypeText(report.type).replace('Báo cáo ', '')
                const statusText = getStatusText(report.status)
                const standardCode = report.standardId?.code || ''
                const criteriaCode = report.criteriaId?.code || ''
                const creatorName = report.createdBy?.fullName || ''

                return [
                    stt,
                    taskCode,
                    report.code || '',
                    typeText,
                    standardCode,
                    criteriaCode,
                    statusText,
                    creatorName,
                    createdAtStr
                ]
            })

            const worksheetData = [headers, ...rows]

            if (format === 'xlsx') {
                const workbook = XLSX.utils.book_new()
                const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
                XLSX.utils.book_append_sheet(workbook, worksheet, 'BaoCao')

                const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
                const blob = new Blob(
                    [wbout],
                    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
                )

                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                const dateStr = new Date().toISOString().slice(0, 10)

                link.href = url
                link.setAttribute('download', `danh-sach-bao-cao-${dateStr}.xlsx`)

                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                URL.revokeObjectURL(url)

                toast.success('Đã xuất danh sách báo cáo (Excel)')
                return
            }

            const csvContent = worksheetData
                .map(row => row
                    .map(cell => {
                        const value = String(cell ?? '')

                        if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes(';')) {
                            return '"' + value.replace(/"/g, '""') + '"'
                        }
                        return value
                    })
                    .join(',')
                )
                .join('\n')

            const csvWithBom = '\uFEFF' + csvContent

            const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            const dateStr = new Date().toISOString().slice(0, 10)

            link.href = url
            link.setAttribute('download', `danh-sach-bao-cao-${dateStr}.csv`)

            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)

            toast.success('Đã xuất danh sách báo cáo (CSV)')
        } catch (error) {
            console.error('Export reports error:', error)
            toast.error('Xuất danh sách báo cáo thất bại')
        }
    }

    const breadcrumbItems = [
        { name: 'Quản lý báo cáo', icon: FileText }
    ]

    if (isLoading) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center py-20">
                    <Loading size="md" message="Đang tải danh sách báo cáo" />
                </div>
            </Layout>
        )
    }

    if (!user) return null

    return (
        <Layout title={''} breadcrumbItems={breadcrumbItems}>
            {detailModalOpen && detailReportId && (
                <div className="fixed inset-0 z-[10000] bg-black/50 flex items-start justify-center p-4 md:p-6 overflow-y-auto">
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={handleCloseDetailModal}
                        className="absolute inset-0"
                    />
                    <div className="relative w-full max-w-7xl">
                        <ReportDetailPopup
                            reportId={detailReportId}
                            onClose={handleCloseDetailModal}
                            embedded
                            show
                        />
                    </div>
                </div>
            )}
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title={getTypeText(activeType)}
                    icon={FileText}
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
                                    <div className="absolute right-0 mt-2 w-32 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 rounded-xl shadow-lg border border-gray-200 dark:border-white/40 py-1 z-20 animate-in fade-in zoom-in duration-200">
                                        <button
                                            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors"
                                            onClick={() => {
                                                handleExport('csv')
                                                setShowExportMenu(false)
                                            }}
                                        >
                                            CSV
                                        </button>
                                        <button
                                            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors"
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

                            {isReporter && (
                                <PageHeaderButton
                                    variant="primary"
                                    icon={Plus}
                                    label="Tạo báo cáo mới"
                                    onClick={() => {
                                        const nextReportType = effectiveQueryType || activeType
                                        const nextQuery = {
                                            reportType: nextReportType,
                                            type: nextReportType,
                                            ...(filters.programId ? { programId: filters.programId } : {}),
                                            ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
                                            ...(filters.programSubCycleId ? { programSubCycleId: filters.programSubCycleId } : {}),
                                            ...(filters.standardId ? { standardId: filters.standardId } : {}),
                                            ...(filters.criteriaId ? { criteriaId: filters.criteriaId } : {}),
                                        }

                                        router.push({
                                            pathname: '/reports/create',
                                            query: nextQuery,
                                        })
                                    }}
                                />
                            )}
                        </>
                    }
                />

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                    <div className="flex flex-col lg:flex-row gap-4 justify-between">
                        <div className="flex-1 flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-slate-500" />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm báo cáo..."
                                    value={filters.search}
                                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                    onKeyDown={handleSearch}
                                    className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                                />
                            </div>

                            <div className="sm:w-48">
                                <FilterDropdown
                                    value={filters.status}
                                    onChange={(val) => handleFilterChange('status', val)}
                                    placeholder="Tất cả trạng thái"
                                    options={[
                                        { value: 'draft', label: 'Bản nháp' },
                                        { value: 'submitted', label: 'Chờ duyệt' },
                                        { value: 'approved', label: 'Đã duyệt' },
                                        { value: 'rejected', label: 'Bị từ chối' },
                                        { value: 'in_evaluation', label: 'Đang đánh giá' },
                                        { value: 'evaluated', label: 'Đã đánh giá' },
                                        { value: 'published', label: 'Đã phát hành' },
                                    ]}
                                />
                            </div>

                            <button
                                onClick={() => handleFilterChange('createdByMe', !filters.createdByMe)}
                                className={`px-4 py-3 rounded-xl border font-medium transition-all flex items-center gap-2 whitespace-nowrap h-[50px] ${
                                    filters.createdByMe
                                        ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-300'
                                        : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/40 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-white/5'
                                }`}
                            >
                                <UserCheck className="w-5 h-5" />
                                Của tôi
                            </button>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`inline-flex items-center px-4 py-3 rounded-xl transition-all font-medium border h-[50px] min-w-fit ${
                                    showFilters
                                        ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30'
                                        : 'bg-white dark:bg-slate-950 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5'
                                }`}
                            >
                                <SlidersHorizontal className="h-5 w-5 mr-2" />
                                Nâng cao
                            </button>

                            <button
                                onClick={() => fetchReports(1)}
                                disabled={loading}
                                className="inline-flex items-center px-4 py-3 bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-xl hover:shadow-lg hover:shadow-sky-500/25 transition-all font-medium h-[50px] min-w-fit shadow-sm"
                            >
                                <RefreshCw className={`h-5 w-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                Làm mới
                            </button>

                            <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[50px]">
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`h-full px-3 rounded-lg transition-all flex items-center ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow-sm text-sky-600 dark:text-slate-100' : 'text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200'}`}
                                    title="Danh sách"
                                >
                                    <List className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={`h-full px-3 rounded-lg transition-all flex items-center ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow-sm text-sky-600 dark:text-slate-100' : 'text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200'}`}
                                    title="Lưới"
                                >
                                    <LayoutGrid className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {showFilters && (
                        <div className="mt-4 p-5 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/40 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Chu kỳ</label>
                                <FilterDropdown
                                    value={filters.academicYearId}
                                    onChange={(val) => handleFilterChange('academicYearId', val)}
                                    placeholder="Tất cả Chu kỳ"
                                    disabled={!filters.programId}
                                    options={academicYears.map(y => ({ value: y._id, label: y.code ? `${y.name} (${y.code})` : y.name }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Giai đoạn</label>
                                <FilterDropdown
                                    value={filters.programSubCycleId}
                                    onChange={(val) => handleFilterChange('programSubCycleId', val)}
                                    placeholder="Tất cả Giai đoạn"
                                    disabled={!filters.programId || !filters.academicYearId}
                                    options={programSubCycles.map(s => ({ value: s._id, label: s.name }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Tiêu chuẩn</label>
                                <FilterDropdown
                                    value={filters.standardId}
                                    onChange={(val) => handleFilterChange('standardId', val)}
                                    placeholder="Tất cả"
                                    disabled={!filters.programId}
                                    options={standards.map(s => ({ value: s._id, label: `${s.code} - ${s.name}` }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Tiêu chí</label>
                                <FilterDropdown
                                    value={filters.criteriaId}
                                    onChange={(val) => handleFilterChange('criteriaId', val)}
                                    placeholder="Tất cả"
                                    disabled={!filters.standardId}
                                    options={criteria.map(c => ({ value: c._id, label: `${c.code} - ${c.name}` }))}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Từ ngày (Ngày tạo)</label>
                                <input
                                    type="date"
                                    value={filters.fromDate}
                                    onChange={(e) => handleFilterChange('fromDate', e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Đến ngày (Ngày tạo)</label>
                                <input
                                    type="date"
                                    value={filters.toDate}
                                    onChange={(e) => handleFilterChange('toDate', e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Người tạo (Thành viên nhóm chuyên trách)</label>
                                <FilterDropdown
                                    value={filters.createdBy}
                                    onChange={(val) => handleFilterChange('createdBy', val)}
                                    placeholder="Tất cả"
                                    options={(usersList || []).map(u => ({
                                        value: u._id,
                                        label: u.fullName
                                    }))}
                                    searchable={true}
                                    searchPlaceholder="Tìm kiếm người tạo..."
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Trạng thái (Chi tiết)</label>
                                <FilterDropdown
                                    value={filters.status}
                                    onChange={(val) => handleFilterChange('status', val)}
                                    placeholder="Tất cả"
                                    options={[
                                        { value: 'draft', label: 'Bản nháp' },
                                        { value: 'submitted', label: 'Chờ duyệt' },
                                        { value: 'approved', label: 'Đã duyệt' },
                                        { value: 'rejected', label: 'Bị từ chối' },
                                        { value: 'in_evaluation', label: 'Đang đánh giá' },
                                        { value: 'evaluated', label: 'Đã đánh giá' },
                                        { value: 'published', label: 'Đã phát hành' },
                                    ]}
                                />
                            </div>

                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-0 overflow-hidden">
                    <ReportListTable
                        reports={reports}
                        loading={loading}
                        pagination={pagination}
                        handlePageChange={handlePageChange}
                        handleLimitChange={handleLimitChange}
                        userRoles={userRoles}
                        userId={user._id}
                        handleActionSuccess={handleActionSuccess}
                        isEvaluatorView={isEvaluator}
                        viewMode={viewMode}
                        activeType={activeType}
                    />
                </div>
            </div>
        </Layout>
    )
}
