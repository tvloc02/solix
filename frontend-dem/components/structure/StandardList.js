import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { useRouter } from 'next/router'
import { Target, Plus, Search, Download, Upload, Edit2, Trash2, RefreshCw, Filter, Layers, Eye, LayoutGrid, List, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CheckSquare, XCircle, ArrowUpDown, Check } from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { formatDate } from '../../utils/helpers'

import { ActionButton } from '../../components/ActionButtons'
import CustomSelect from '../common/CustomSelect'
import useAuth from '../../hooks/useAuth'
import { useApp } from '../../contexts/AppContext'
import { useAcademicYearContext } from '../../utils/academicYear'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import AiProposalBanner from '../ai/AiProposalBanner'
import { confirmModal } from '../common/ConfirmModal'

// Lazy load modals
const ImportExcelModal = lazy(() => import('./ImportExcelModal'))
const StandardModal = lazy(() => import('./StandardModal'))

// Lazy load XLSX
let XLSX = null
const loadXLSX = async () => {
    if (!XLSX) {
        XLSX = await import('xlsx')
    }
    return XLSX
}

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
                className={`p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 transition-colors ${isOpen ? 'bg-gray-100 dark:bg-white/5 text-sky-600 dark:text-sky-400' : 'text-gray-400 dark:text-slate-500'}`}
                title={`Sắp xếp ${label}`}
            >
                <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {isOpen && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 z-50 overflow-hidden py-1 animate-in fade-in zoom-in duration-200">
                    <div className="px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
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
                                className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors ${isActive ? 'text-sky-600 dark:text-sky-400 font-medium bg-sky-50/50 dark:bg-sky-500/5' : 'text-gray-700 dark:text-slate-200'}`}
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

export default function StandardList() {

    const router = useRouter()

    const [standards, setStandards] = useState([])
    const [programs, setPrograms] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [academicYears, setAcademicYears] = useState([])

    const [loading, setLoading] = useState(false)
    const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })

    const [search, setSearch] = useState('')
    const [filterAcademicYearId, setFilterAcademicYearId] = useState('')
    const [programId, setProgramId] = useState('')
    const [programSubCycleId, setProgramSubCycleId] = useState('')
    const [status, setStatus] = useState('')
    const [limit, setLimit] = useState(10)

    const { state: appState } = useApp()
    const fixedProgramId = router.query?.programId ? String(router.query.programId) : ''
    const headerProgramId = fixedProgramId || (appState?.selectedProgramId ? String(appState.selectedProgramId) : '')

    const [sortConfig, setSortConfig] = useState({
        sortBy: 'code',
        sortOrder: 'asc'
    })

    const [showImportModal, setShowImportModal] = useState(false)
    const [showStandardModal, setShowStandardModal] = useState(false)
    const [selectedStandard, setSelectedStandard] = useState(null)
    const [viewMode, setViewMode] = useState('list')
    const [selectedIds, setSelectedIds] = useState([])
    const [aiProposal, setAiProposal] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const current = window.__demActiveAiProposal || (sessionStorage.getItem('dem_active_ai_proposal') ? JSON.parse(sessionStorage.getItem('dem_active_ai_proposal')) : null)
                if (current?.items?.length && current.actionType === 'create_standards') {
                    return current
                }
            } catch (e) {}
        }
        return null
    })

    const { user } = useAuth()
    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdminOrManager = userRoles.includes('admin') || userRoles.includes('manager')
    const isReporterOrEvaluatorOnly = !isAdminOrManager && (userRoles.includes('reporter') || userRoles.includes('evaluator'))
    const { currentYear } = useAcademicYearContext()
    const academicYearId = currentYear?._id ? String(currentYear._id) : ''
    const [canEditStandardMap, setCanEditStandardMap] = useState({}) // standardId -> boolean
    const [loadedAcademicYear, setLoadedAcademicYear] = useState(null)

    // Đồng bộ thông tin Chuyên đề, Giai đoạn, Chu kỳ đang chọn ra window cho Trợ lý AI
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const activeSubCycle = (Array.isArray(programSubCycles) && (
                programSubCycles.find(s => String(s._id || s.id) === String(programSubCycleId))
                || programSubCycles.find(s => s?.isCurrent)
                || programSubCycles[0]
            )) || null

            window.__demCurrentProgramId = programId || ''
            window.__demCurrentProgramSubCycleId = programSubCycleId || activeSubCycle?._id || activeSubCycle?.id || ''
            window.__demCurrentAcademicYearId = filterAcademicYearId || academicYearId || ''
        }
    }, [programId, programSubCycleId, programSubCycles, filterAcademicYearId, academicYearId])

    // Lắng nghe sự kiện duyệt đề xuất từ Trợ lý AI và làm mới dữ liệu
    useEffect(() => {
        const handleDataRefresh = (e) => {
            if (!e?.detail || e.detail.type === 'standards' || e.detail.type === 'all') {
                loadStandards()
            }
        }
        const handleAiProposalUpdate = (e) => {
            const detail = e?.detail
            if (detail?.items && detail.items.length > 0) {
                if (detail.actionType === 'create_standards') {
                    setAiProposal(detail)
                } else {
                    setAiProposal(null)
                }
            } else if (detail?.action === 'clear' || detail?.action === 'discarded' || detail?.action === 'saved') {
                setAiProposal(null)
            }
        }

        window.addEventListener('dem:data-refresh', handleDataRefresh)
        window.addEventListener('dem:ai-proposal-update', handleAiProposalUpdate)
        return () => {
            window.removeEventListener('dem:data-refresh', handleDataRefresh)
            window.removeEventListener('dem:ai-proposal-update', handleAiProposalUpdate)
        }
    }, [filterAcademicYearId, programId, programSubCycleId])

    useEffect(() => {
        loadPrograms()
    }, [])

    useEffect(() => {
        if (!router.isReady) return
        const targetProgramId = headerProgramId || (appState?.selectedProgramId ? String(appState.selectedProgramId) : '')
        if (targetProgramId && String(programId) !== String(targetProgramId)) {
            setProgramId(String(targetProgramId))
            setProgramSubCycleId('')
        }
    }, [router.isReady, headerProgramId, appState?.selectedProgramId, programId])

    useEffect(() => {
        if (!programId && programs.length > 0) {
            const activeProg = programs.find(p => p.status === 'active') || programs[0]
            const fallbackId = headerProgramId || (appState?.selectedProgramId ? String(appState.selectedProgramId) : String(activeProg?._id || ''))
            if (fallbackId) {
                setProgramId(String(fallbackId))
                if (!appState?.selectedProgramId) {
                    appActions?.setSelectedProgramId?.(String(fallbackId))
                    const progObj = programs.find(p => String(p._id) === String(fallbackId))
                    if (progObj) appActions?.setSelectedProgram?.(progObj)
                }
            }
        }
    }, [programs, programId, headerProgramId, appState?.selectedProgramId])

    useEffect(() => {
        if (!programId) {
            setAcademicYears([])
            setFilterAcademicYearId('')
            setProgramSubCycleId('')
            setProgramSubCycles([])
            setPagination((prev) => ({ ...prev, current: 1 }))
            return
        }

        loadAcademicYearsByProgram(programId)
        setFilterAcademicYearId('')
        setProgramSubCycleId('')
        setProgramSubCycles([])
        setPagination((prev) => ({ ...prev, current: 1 }))
    }, [programId])

    useEffect(() => {
        setProgramSubCycleId('')
        setProgramSubCycles([])
        setPagination((prev) => ({ ...prev, current: 1 }))
    }, [filterAcademicYearId])

    useEffect(() => {
        if (!programId) return
        if (filterAcademicYearId) return
        if (!academicYearId) return
        if (!Array.isArray(academicYears) || academicYears.length === 0) return

        if (academicYears.some((y) => String(y?._id) === String(academicYearId))) {
            setFilterAcademicYearId(String(academicYearId))
        }
    }, [academicYearId, programId, filterAcademicYearId, academicYears])

    useEffect(() => {
        loadStandards()
    }, [pagination.current, search, filterAcademicYearId, programId, programSubCycleId, status, limit, sortConfig, academicYearId])

    useEffect(() => {
        if (!programId) {
            setProgramSubCycles([])
            setProgramSubCycleId('')
            return
        }

        if (!filterAcademicYearId) {
            setProgramSubCycles([])
            setProgramSubCycleId('')
            return
        }

        loadProgramSubCycles(programId)
    }, [programId, filterAcademicYearId])

    useEffect(() => {
        if (Array.isArray(programSubCycles) && programSubCycles.length > 0) {
            const fallbackSubCycle = programSubCycles.find(sc => String(sc._id || sc.id) === String(programSubCycleId))
                || programSubCycles.find(sc => sc?.isCurrent)
                || programSubCycles[0]

            if (fallbackSubCycle) {
                setStandards(prev => prev.map(std => {
                    if (!std.programSubCycleId) {
                        return { ...std, programSubCycleId: fallbackSubCycle }
                    }
                    return std
                }))
            }
        }
    }, [programSubCycles, programSubCycleId])

    // Reset selectedIds khi chuyển trang hoặc filter
    useEffect(() => {
        setSelectedIds([])
    }, [pagination.current, programId, programSubCycleId, status, search])

    const loadPrograms = async () => {
        try {
            const response = await apiMethods.programs.getGlobal()
            if (response?.data?.success) {
                const items = Array.isArray(response.data.data) ? response.data.data : []
                setPrograms(items)
            } else {
                setPrograms([])
            }
        } catch (error) {
            console.error('Load programs error:', error)
            setPrograms([])
        }
    }

    const loadAcademicYearsByProgram = async (targetProgramId) => {
        try {
            const response = await apiMethods.academicYears.getByProgram(targetProgramId)
            if (response?.data?.success) {
                const items = Array.isArray(response.data.data) ? response.data.data : []
                setAcademicYears(items)

                // Chọn sẵn Chu kỳ theo cấu hình: ưu tiên isCurrent = true, rồi đến academicYearId từ profile, rồi item đầu tiên
                const currentYear = items.find((y) => y?.isCurrent)
                const targetYearId = (currentYear ? (currentYear._id || currentYear.id) : null)
                    || (academicYearId && items.some((y) => String(y?._id || y?.id) === String(academicYearId)) ? academicYearId : '')
                    || (items[0]?._id || items[0]?.id || '')

                if (targetYearId) {
                    setFilterAcademicYearId(String(targetYearId))
                }
            } else {
                setAcademicYears([])
                setFilterAcademicYearId('')
            }
        } catch (error) {
            console.error('Load academic years by program error:', error)
            setAcademicYears([])
        }
    }

    const handleSort = (sortBy, sortOrder) => {
        setSortConfig({ sortBy, sortOrder })
        setPagination(prev => ({ ...prev, current: 1 }))
    }

    const loadProgramSubCycles = async (targetProgramId) => {
        try {
            if (!filterAcademicYearId || !targetProgramId) {
                setProgramSubCycles([])
                return
            }

            const yearHeaders = { 'x-academic-year': String(filterAcademicYearId) }

            const [pscRes, ayscRes] = await Promise.all([
                apiMethods.programSubCycles.getAll({
                    academicYearId: filterAcademicYearId,
                    programId: targetProgramId,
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
                            return pid === String(targetProgramId)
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

            if (ayscItems.length > 0) {
                const validNames = new Set(ayscItems.map((sc) => String(sc.name || '').trim().toLowerCase()))
                pscItems = pscItems.filter((p) => validNames.has(String(p.name || '').trim().toLowerCase()))
            }

            pscItems.sort((a, b) => (Number(a.order) || 1) - (Number(b.order) || 1))

            setProgramSubCycles(pscItems)

            // Tự động chọn Giai đoạn theo cấu hình chu kỳ (ưu tiên isCurrent = true, rồi đến item đầu tiên)
            const currentSubCycle = pscItems.find((sc) => sc?.isCurrent) || pscItems[0]
            const targetSubCycleId = currentSubCycle ? String(currentSubCycle._id || currentSubCycle.id || '') : ''

            if (targetSubCycleId && (!programSubCycleId || !pscItems.some((x) => String(x?._id) === String(programSubCycleId)))) {
                setProgramSubCycleId(targetSubCycleId)
            } else if (programSubCycleId && !pscItems.some((x) => String(x?._id) === String(programSubCycleId))) {
                setProgramSubCycleId(targetSubCycleId || '')
            }
        } catch (error) {
            console.error('Load program sub cycles error:', error)
            setProgramSubCycles([])
        }
    }

    const loadStandards = async () => {
        try {
            if (fixedProgramId && !router.isReady) return
            const effectiveProgramId = fixedProgramId || programId
            if (fixedProgramId && !effectiveProgramId) return

            setLoading(true)
            const params = {
                page: pagination.current,
                limit: limit,
                sortBy: sortConfig.sortBy,
                sortOrder: sortConfig.sortOrder
            };

            const effectiveAcademicYearId = filterAcademicYearId || academicYearId || ''
            if (effectiveAcademicYearId) params.academicYearId = effectiveAcademicYearId

            if (search) params.search = search;
            if (effectiveProgramId) params.programId = effectiveProgramId;
            if (programSubCycleId) params.programSubCycleId = programSubCycleId;
            if (status) params.status = status;

            let response = await apiMethods.standards.getAll(params);

            if (response.data.success) {
                const data = response.data.data
                let list = data.standards || []

                // Gán hiển thị Giai đoạn cho các tiêu chuẩn chưa có programSubCycleId trong DB
                const activeSubCycle = (Array.isArray(programSubCycles) && programSubCycles.find(sc => String(sc._id || sc.id) === String(programSubCycleId)))
                    || (Array.isArray(programSubCycles) && (programSubCycles.find(sc => sc?.isCurrent) || programSubCycles[0]))
                    || null

                list = list.map(std => {
                    if (!std.programSubCycleId && activeSubCycle) {
                        return {
                            ...std,
                            programSubCycleId: activeSubCycle
                        }
                    }
                    return std
                })
                const serverPagination = data.pagination || {}

                const total = typeof serverPagination.total === 'number'
                    ? serverPagination.total
                    : (typeof data.total === 'number' ? data.total : list.length)

                const limitValue = serverPagination.limit || limit || (total || 1)
                const pageValue = serverPagination.page || pagination.current || 1
                const pages = serverPagination.pages || Math.max(1, Math.ceil(total / limitValue))

                const newPagination = {
                    current: pageValue,
                    pages,
                    total,
                    hasPrev: pageValue > 1,
                    hasNext: pageValue < pages
                }

                setStandards(list)
                setPagination(newPagination)

                // Cập nhật quyền sửa theo từng tiêu chuẩn cho reporter/evaluator
                const permissionAcademicYearId = effectiveAcademicYearId || academicYearId || ''
                if (!isAdminOrManager && permissionAcademicYearId && Array.isArray(list)) {
                    try {
                        const results = await Promise.all(list.map(std =>
                            apiMethods.permissions?.canEditStandard?.(std._id, permissionAcademicYearId).catch(() => null)
                        ))
                        const map = {}
                        list.forEach((std, idx) => {
                            const canEdit = results[idx]?.data?.data?.canEdit || false
                            map[std._id] = canEdit
                        })
                        setCanEditStandardMap(map)
                    } catch (permError) {
                        console.error('Load standard permissions error:', permError)
                    }
                } else if (isAdminOrManager) {
                    // Admin/Manager luôn có quyền sửa
                    const map = {}
                    list.forEach(std => { map[std._id] = true })
                    setCanEditStandardMap(map)
                }
                setLoadedAcademicYear(data.academicYear || null)
            } else {
                setStandards([])
                setPagination((prev) => ({ ...prev, current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false }))
                const msg = response?.data?.message
                const shouldSuppress = typeof msg === 'string' && msg.toLowerCase().includes('chu kỳ đánh giá')
                if (!shouldSuppress) {
                    toast.error(msg || 'Không thể tải danh sách tiêu chuẩn')
                }
            }

        } catch (error) {
            const msg = error?.response?.data?.message
            const shouldSuppress = typeof msg === 'string' && msg.toLowerCase().includes('chu kỳ đánh giá')
            if (!shouldSuppress) {
                toast.error(msg || 'Không thể tải danh sách tiêu chuẩn')
            }
        } finally {
            setLoading(false)
        }
    }

    // --- FIX: Logic chọn nhiều ---
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(standards.map(s => s._id))
        } else {
            setSelectedIds([])
        }
    }

    const handleSelectOne = (id) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        )
    }

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;

        const deletableSelectedIds = selectedIds.filter(id => {
            const std = standards.find(s => (s._id || s.id) === id);
            return std && !std.isInUse && std.canDelete !== false;
        });

        if (deletableSelectedIds.length === 0) {
            toast.error('Tất cả các tiêu chuẩn đã chọn đều đang được sử dụng, không thể xóa');
            return;
        }

        const skippedCount = selectedIds.length - deletableSelectedIds.length;
        const msg = skippedCount > 0
            ? `Bạn có chắc chắn muốn xóa ${deletableSelectedIds.length} tiêu chuẩn đủ điều kiện? (${skippedCount} tiêu chuẩn đang được sử dụng sẽ được giữ lại)`
            : `Bạn có chắc chắn muốn xóa ${deletableSelectedIds.length} tiêu chuẩn đã chọn? Hành động này không thể hoàn tác.`;

        const confirmed = await confirmModal({
            title: 'Xác nhận xóa các tiêu chuẩn',
            message: msg,
            confirmText: 'Xóa tiêu chuẩn',
            type: 'danger'
        });
        if (!confirmed) return;

        try {
            await Promise.all(deletableSelectedIds.map(id => apiMethods.standards.delete(id)));
            
            toast.success(`Đã xóa ${deletableSelectedIds.length} tiêu chuẩn`);
            setSelectedIds([]);
            loadStandards();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xóa thất bại');
        }
    }
    // ----------------------------

    const handleDownloadTemplate = async () => {
        try {
            const XLSXLib = await loadXLSX()
            XLSX = XLSXLib
            const wb = XLSXLib.utils.book_new()
            const introData = [
                [''],
                ['HUONG DAN IMPORT TIEU CHUAN'],
                [''],
                ['1. Chon day du Chuyen de, Chu ky va Giai doan tren man hinh truoc khi import'],
                ['2. Dien thong tin vao sheet "Du lieu nhap"'],
                ['3. Chi can 2 cot bat buoc: "Ma tieu chuan (*)" va "Ten tieu chuan (*)"'],
                ['4. Chuyen de / Chu ky / Giai doan se lay theo bo loc dang chon'],
                ['5. Ma tieu chuan phai la so tu 1-99'],
                [''],
                ['Ngay tao', new Date().toLocaleDateString('vi-VN')]
            ]
            const wsIntro = XLSXLib.utils.aoa_to_sheet(introData)
            wsIntro['!cols'] = [{ wch: 90 }, { wch: 20 }]
            XLSXLib.utils.book_append_sheet(wb, wsIntro, 'Gioi thieu')

            const templateData = [
                { 'Ma tieu chuan (*)': '1', 'Ten tieu chuan (*)': 'Muc tieu Chuyen de dao tao' }
            ]
            const wsData = XLSXLib.utils.json_to_sheet(templateData)
            wsData['!cols'] = [{ wch: 20 }, { wch: 60 }]
            XLSXLib.utils.book_append_sheet(wb, wsData, 'Du lieu nhap')

            XLSXLib.writeFile(wb, 'Mau_import_tieu_chuan.xlsx')
            toast.success('Tai file mau thanh cong')
        } catch (error) {
            toast.error('Co loi khi tao file mau')
            console.error(error)
        }
    }

    const handleExportExcel = () => {
        try {
            const exportData = standards.map((std, index) => ({
                'STT': index + 1,
                'Mã': std.code,
                'Tên tiêu chuẩn': std.name,
                'Chuyên đề': std.programId?.name || '',
                'Chu kỳ': std.academicYearId?.code || loadedAcademicYear?.code || std.academicYearId?.name || loadedAcademicYear?.name || '',
                'Giai đoạn': std.programSubCycleId?.name || (Array.isArray(programSubCycles) && programSubCycles.find(sc => String(sc._id || sc.id) === String(std.programSubCycleId?._id || std.programSubCycleId))?.name) || '',
                'Trạng thái': getStatusLabel(std.status),
                'Người tạo': std.createdBy?.fullName || '',
                'Ngày tạo': formatDate(std.createdAt)
            }))
            const wb = XLSX.utils.book_new()
            const ws = XLSX.utils.json_to_sheet(exportData)
            ws['!cols'] = [{ wch: 5 }, { wch: 10 }, { wch: 50 }, { wch: 35 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 25 }, { wch: 12 }]
            const range = XLSX.utils.decode_range(ws['!ref'])
            const customHeaderStyle = { fill: { fgColor: { rgb: "1F4E78" } }, font: { bold: true, color: { rgb: "FFFFFF" } }, alignment: { horizontal: "center", vertical: "center" } }
            for (let C = range.s.c; C <= range.e.c; ++C) { const address = XLSX.utils.encode_col(C) + "1"; if (!ws[address]) continue; ws[address].s = customHeaderStyle }
            XLSX.utils.book_append_sheet(wb, ws, 'Tiêu chuẩn')
            XLSX.writeFile(wb, `Danh_sach_tieu_chuan_${Date.now()}.xlsx`)
            toast.success('Xuất file thành công')
        } catch (error) { toast.error('Có lỗi khi xuất file') }
    }

    const handleImport = async (file) => {
        try {
            const effectiveAcademicYearId = filterAcademicYearId || academicYearId || ''
            const effectiveProgramId = fixedProgramId || programId

            if (!effectiveProgramId) throw new Error('Vui long chon Chuyen de truoc khi import')
            if (!effectiveAcademicYearId) throw new Error('Vui long chon Chu ky truoc khi import')
            if (!programSubCycleId) throw new Error('Vui long chon Giai doan truoc khi import')

            const XLSXLib = await loadXLSX()
            const buffer = await file.arrayBuffer()
            const workbook = XLSXLib.read(buffer, { type: 'array' })
            const dataSheetName = workbook.SheetNames.find((name) => {
                const normalized = String(name || '').trim().toLowerCase()
                return normalized === 'du lieu nhap'
            }) || workbook.SheetNames[0]

            const rows = XLSXLib.utils.sheet_to_json(workbook.Sheets[dataSheetName], { defval: '' })
            if (!Array.isArray(rows) || rows.length === 0) {
                throw new Error('Sheet import khong co du lieu')
            }

            const normalizeValue = (value) => String(value ?? '').trim()
            const normalizeKey = (value) => normalizeValue(value)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-zA-Z0-9]+/g, ' ')
                .trim()
                .toLowerCase()

            const importedStandards = rows.map((row, index) => {
                const normalizedRow = Object.entries(row || {}).reduce((acc, [key, value]) => {
                    acc[normalizeKey(key)] = value
                    return acc
                }, {})

                return {
                    row: index + 2,
                    code: normalizeValue(
                        normalizedRow['ma tieu chuan'] ??
                        normalizedRow['ma tieu chuan *'] ??
                        normalizedRow['ma'] ??
                        normalizedRow['code'] ??
                        ''
                    ),
                    name: normalizeValue(
                        normalizedRow['ten tieu chuan'] ??
                        normalizedRow['ten tieu chuan *'] ??
                        normalizedRow['ten'] ??
                        normalizedRow['name'] ??
                        ''
                    )
                }
            }).filter((item) => item.code || item.name)

            if (importedStandards.length === 0) {
                throw new Error('File import phai co cot ma va ten tieu chuan')
            }

            const validationErrors = []
            const seenCodes = new Set()

            importedStandards.forEach((item) => {
                if (!item.code) validationErrors.push('Dong ' + item.row + ': Thieu ma tieu chuan')
                if (!item.name) validationErrors.push('Dong ' + item.row + ': Thieu ten tieu chuan')
                if (item.code && !/^\d{1,2}$/.test(item.code)) {
                    validationErrors.push('Dong ' + item.row + ': Ma tieu chuan phai la so tu 1-99')
                }

                const normalizedCode = item.code ? item.code.padStart(2, '0') : ''
                if (normalizedCode) {
                    if (seenCodes.has(normalizedCode)) {
                        validationErrors.push('Dong ' + item.row + ': Ma tieu chuan ' + item.code + ' bi trung trong file')
                    }
                    seenCodes.add(normalizedCode)
                }
            })

            if (validationErrors.length > 0) {
                throw new Error(validationErrors.join('\n'))
            }

            const results = await Promise.allSettled(
                importedStandards.map((item, index) => apiMethods.standards.create({
                    academicYearId: effectiveAcademicYearId,
                    programId: effectiveProgramId,
                    programSubCycleId,
                    code: item.code,
                    name: item.name,
                    order: index + 1
                }))
            )

            const successCount = results.filter((result) => result.status === 'fulfilled').length
            const failed = results
                .map((result, index) => ({ result, item: importedStandards[index] }))
                .filter(({ result }) => result.status === 'rejected')

            if (failed.length > 0) {
                const errorList = failed
                    .slice(0, 10)
                    .map(({ result, item }) => 'Dong ' + item.row + ': ' + (result.reason?.response?.data?.message || result.reason?.message || 'Import that bai'))
                    .join('\n')

                if (successCount > 0) {
                    toast.success('Import thanh cong ' + successCount + '/' + importedStandards.length + ' tieu chuan')
                }

                throw new Error(errorList)
            }

            toast.success('Import thanh cong ' + successCount + ' tieu chuan')
            loadStandards()
            setShowImportModal(false)
        } catch (error) {
            const errorMsg = error?.response?.data?.message || error?.message || 'Import that bai'
            toast.error(errorMsg, { duration: 8000, style: { maxWidth: '600px', whiteSpace: 'pre-line' } })
        }
    }

    const handleDelete = async (id) => {
        const std = standards.find(s => (s._id || s.id) === id)
        if (std?.isInUse || std?.canDelete === false) {
            toast.error('Không thể xóa tiêu chuẩn đang được sử dụng')
            return
        }
        const stdName = std?.name ? ` "${std.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa tiêu chuẩn',
            message: `Bạn có chắc chắn muốn xóa tiêu chuẩn${stdName}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa tiêu chuẩn',
            type: 'danger'
        })
        if (!confirmed) return
        try { await apiMethods.standards.delete(id); toast.success('Xóa thành công'); loadStandards() } catch (error) { toast.error(error.response?.data?.message || 'Xóa thất bại') }
    }

    const getActiveSubCycle = (std) => {
        if (std?.programSubCycleId && typeof std.programSubCycleId === 'object' && std.programSubCycleId.name) {
            return std.programSubCycleId
        }
        const stdSubCycleId = std?.programSubCycleId?._id || std?.programSubCycleId?.id || (typeof std?.programSubCycleId === 'string' ? std.programSubCycleId : '') || programSubCycleId
        const found = Array.isArray(programSubCycles) && programSubCycles.find(sc =>
            String(sc._id || sc.id) === String(stdSubCycleId)
        )
        if (found) return found

        const fallback = Array.isArray(programSubCycles) && (programSubCycles.find(sc => sc?.isCurrent) || programSubCycles[0])
        return fallback || std?.programSubCycleId || null
    }

    const handleViewDetail = (standard) => {
        const resolvedSubCycle = getActiveSubCycle(standard)

        setSelectedStandard({
            ...standard,
            programSubCycleId: resolvedSubCycle,
            isViewMode: true
        })
        setShowStandardModal(true)
    }

    const handleEdit = (standard) => {
        const resolvedSubCycle = getActiveSubCycle(standard)

        setSelectedStandard({
            ...standard,
            programSubCycleId: resolvedSubCycle
        })
        setShowStandardModal(true)
    }

    const getStatusLabel = (status) => {
        const statuses = { active: 'Hoạt động', archived: 'Lưu trữ' }
        return statuses[status] || (status === 'archived' ? 'Lưu trữ' : 'Hoạt động')
    }

    const getStatusColor = (status) => {
        if (status === 'archived') {
            return 'bg-amber-100 text-amber-700 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30'
        }
        return 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30'
    }

    const selectStyle = "w-full appearance-none px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all truncate bg-white dark:bg-slate-950 dark:text-slate-100 cursor-pointer pr-8"
    const selectArrow = (
        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-500 dark:text-slate-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
    )

    return (
        <div className="space-y-6">
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Quản lý Tiêu chuẩn"
                icon={Target}
                actions={!isReporterOrEvaluatorOnly && (
                    <>
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Thêm tiêu chuẩn"
                            disabled={!programId || !filterAcademicYearId}
                            onClick={() => {
                                if (!programId) {
                                    toast.error('Vui lòng chọn Chuyên đề trước khi thêm tiêu chuẩn')
                                    return
                                }
                                if (!filterAcademicYearId) {
                                    toast.error('Vui lòng chọn Chu kỳ trước khi thêm tiêu chuẩn')
                                    return
                                }
                                setSelectedStandard(null)
                                setShowStandardModal(true)
                            }}
                        />
                        <PageHeaderButton
                            variant="secondary"
                            icon={Download}
                            label="Tải mẫu"
                            onClick={handleDownloadTemplate}
                        />
                        <PageHeaderButton
                            variant="secondary"
                            icon={Upload}
                            label="Import"
                            onClick={() => setShowImportModal(true)}
                        />
                        <PageHeaderButton
                            variant="secondary"
                            icon={Download}
                            label="Export"
                            onClick={handleExportExcel}
                        />
                    </>
                )}
            />

            {/* Bảng Đề xuất Tiêu chuẩn từ Trợ lý AI */}
            {aiProposal && (
                <AiProposalBanner
                    proposal={aiProposal}
                    contextData={{
                        programId,
                        academicYearId: filterAcademicYearId || academicYearId,
                        programSubCycleId: programSubCycleId || (programSubCycles.find(s => s?.isCurrent) || programSubCycles[0])?._id
                    }}
                    onApproveSuccess={() => {
                        setAiProposal(null)
                        loadStandards()
                    }}
                    onDiscard={() => {
                        setAiProposal(null)
                    }}
                />
            )}

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                <div className="flex flex-col lg:flex-row gap-4 justify-between">
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
                            <input type="text" placeholder="Tìm kiếm tiêu chuẩn..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all bg-white dark:bg-slate-950 dark:text-slate-100" />
                        </div>

                        <div className="relative">
                            <CustomSelect
                                value={programId}
                                onChange={(nextValue) => {
                                    const nextPid = String(nextValue || '')
                                    setProgramId(nextPid)
                                    appActions?.setSelectedProgramId?.(nextPid)
                                    const progObj = programs.find(p => String(p._id) === nextPid)
                                    if (progObj) appActions?.setSelectedProgram?.(progObj)
                                }}
                                placeholder="Chọn Chuyên đề"
                                options={(Array.isArray(programs) ? programs : [])
                                    .map((p) => ({
                                        value: p?._id,
                                        label: p?.code ? `${p.code} - ${p.name || ''}`.trim() : (p?.name || '')
                                    }))
                                    .filter((opt) => opt.value && opt.label)}
                            />
                        </div>

                        <div className="relative">
                            <CustomSelect
                                value={filterAcademicYearId}
                                onChange={(nextValue) => setFilterAcademicYearId(String(nextValue || ''))}
                                placeholder="Chọn Chu kỳ"
                                disabled={!programId}
                                options={(Array.isArray(academicYears) ? academicYears : [])
                                    .map((y) => ({
                                        value: y?._id,
                                        label: y?.code ? `${y.code} - ${y.name || ''}`.trim() : (y?.name || '')
                                    }))
                                    .filter((opt) => opt.value && opt.label)}
                            />
                        </div>

                        <div className="relative">
                            <CustomSelect
                                value={programSubCycleId}
                                onChange={(nextValue) => setProgramSubCycleId(String(nextValue || ''))}
                                placeholder="Tất cả Giai đoạn"
                                disabled={!programId || !filterAcademicYearId}
                                options={(Array.isArray(programSubCycles) ? programSubCycles : []).map((s) => ({
                                    value: s?._id,
                                    label: s?.name
                                })).filter((opt) => opt.value && opt.label)}
                            />
                        </div>

                        <div className="relative">
                            <CustomSelect
                                value={status}
                                onChange={(nextValue) => setStatus(String(nextValue || ''))}
                                placeholder="Tất cả trạng thái"
                                options={[
                                    { value: 'active', label: 'Hoạt động' },
                                    { value: 'archived', label: 'Lưu trữ' },
                                ]}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {selectedIds.length > 0 && !isReporterOrEvaluatorOnly && (
                            <button
                                onClick={handleBulkDelete}
                                className="px-4 py-2.5 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-all flex items-center justify-center gap-2 font-medium h-[46px] animate-in fade-in"
                            >
                                <Trash2 size={18} />
                                <span className="hidden sm:inline">Xóa {selectedIds.length} mục</span>
                            </button>
                        )}

                        <button onClick={loadStandards} className="px-4 py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center gap-2 font-medium h-[46px]">
                            <RefreshCw size={18} /> Làm mới
                        </button>
                        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[46px] shrink-0">
                            <button onClick={() => setViewMode('list')} className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-slate-100' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`} title="Dạng danh sách">
                                <List className="w-5 h-5" />
                            </button>
                            <button onClick={() => setViewMode('grid')} className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-slate-100' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`} title="Dạng lưới">
                                <LayoutGrid className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                </div>
            ) : standards.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <Target className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
                    <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Không có dữ liệu</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Thử thay đổi bộ lọc hoặc thêm tiêu chuẩn mới</p>
                </div>
            ) : (
                <>
                    {viewMode === 'list' ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">

                                    <thead className="bg-[#F1F3F6]/90 dark:bg-slate-850 border-b border-slate-200/90 dark:border-slate-700/80">
                                    <tr>

                                        <th className="px-4 py-4 text-center border-r border-b-2 border-sky-200 dark:border-white/40 w-12">
                                            <input
                                                type="checkbox"
                                                checked={standards.length > 0 && selectedIds.length === standards.length}
                                                onChange={handleSelectAll}
                                                className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 cursor-pointer"
                                            />
                                        </th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-12">STT</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap border-r border-b-2 border-sky-200 dark:border-white/40 w-20">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Mã</span>
                                                <SortDropdown
                                                    label="Mã"
                                                    currentSort={sortConfig}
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
                                        <th className="px-6 py-4 whitespace-nowrap text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 min-w-[260px]">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Tên tiêu chuẩn</span>
                                                <SortDropdown
                                                    label="Tên tiêu chuẩn"
                                                    currentSort={sortConfig}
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
                                        <th className="px-4 py-4 whitespace-nowrap text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-[260px]">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Chuyên đề</span>
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 whitespace-nowrap text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Chu kỳ</span>
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 whitespace-nowrap text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Giai đoạn</span>
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 whitespace-nowrap text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Trạng thái</span>
                                            </div>
                                        </th>
                                        <th className={`px-4 py-4 whitespace-nowrap text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider text-center border-b-2 border-sky-200 dark:border-white/40 ${isReporterOrEvaluatorOnly ? 'w-24 min-w-[80px] max-w-[100px]' : 'w-40 min-w-[140px]'}`}>
                                            <div className="flex items-center justify-center gap-2">
                                                <span>Thao tác</span>
                                            </div>
                                        </th>
                                    </tr>

                                    </thead>
                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                    {standards.map((standard, index) => (
                                        <tr key={standard._id} className={`hover:bg-sky-50/60 dark:hover:bg-white/5 transition-colors border-b border-gray-200 dark:border-white/40 ${selectedIds.includes(standard._id) ? 'bg-sky-50/70 dark:bg-sky-900/10' : ''}`}>
                                            <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-white/40">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(standard._id)}
                                                    onChange={() => handleSelectOne(standard._id)}
                                                    className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/40 text-center">
                                                {((pagination.current - 1) * limit) + index + 1}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/40">
                                                <span className="inline-block px-2.5 py-1 text-sm font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-900/30 rounded-lg border border-sky-200 dark:border-sky-700/30">
                                                    {standard.code}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 border-r border-gray-200 dark:border-white/40">
                                                <div className="text-sm font-medium text-gray-900 dark:text-slate-100">{standard.name}</div>
                                                {standard.description && (
                                                    <div className="text-sm text-gray-500 dark:text-slate-400 truncate max-w-md mt-1">
                                                        {standard.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 border-r border-gray-200 dark:border-white/40">
                                                <span className="text-sm text-gray-900 dark:text-slate-200 block max-w-[260px] truncate" title={standard.programId?.name || ''}>
                                                    {standard.programId?.name || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/40">
                                                <span className="text-sm text-gray-900 dark:text-slate-200">
                                                    {standard.academicYearId?.code || loadedAcademicYear?.code || standard.academicYearId?.name || loadedAcademicYear?.name || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/40">
                                                <span className="text-sm text-gray-900 dark:text-slate-200">
                                                    {standard.programSubCycleId?.name || (Array.isArray(programSubCycles) && programSubCycles.find(sc => String(sc._id || sc.id) === String(standard.programSubCycleId?._id || standard.programSubCycleId))?.name) || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/40">
                                                <span className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${getStatusColor(standard.status)}`}>
                                                    {getStatusLabel(standard.status)}
                                                </span>
                                            </td>
                                            <td className={`px-4 py-4 whitespace-nowrap text-sm font-medium text-center ${isReporterOrEvaluatorOnly ? 'w-24 min-w-[80px] max-w-[100px]' : 'w-40 min-w-[140px]'}`}>
                                                <div className="flex items-center justify-center gap-2">
                                                    <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(standard)} title="Xem chi tiết" />
                                                    {!isReporterOrEvaluatorOnly && (
                                                        <>
                                                            <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(standard)} title="Chỉnh sửa" />
                                                            <ActionButton
                                                                icon={Trash2}
                                                                variant="delete"
                                                                size="sm"
                                                                disabled={Boolean(standard.isInUse || standard.canDelete === false)}
                                                                onClick={(!standard.isInUse && standard.canDelete !== false) ? () => handleDelete(standard._id) : undefined}
                                                                title={standard.isInUse || standard.canDelete === false ? "Không thể xóa tiêu chuẩn đang được sử dụng" : "Xóa tiêu chuẩn"}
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

                            {/* Pagination attached */}
                            <div className="bg-[#F1F3F6]/50 dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between sm:px-6">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <select
                                            value={limit}
                                            onChange={(e) => {
                                                setLimit(Number(e.target.value))
                                                setPagination(prev => ({ ...prev, current: 1 }))
                                            }}
                                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-xl leading-tight focus:outline-none focus:border-sky-400 text-sm font-semibold shadow-xs border border-slate-200/90 dark:border-slate-700 transition-colors cursor-pointer"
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
                                        Tổng số: <span className="font-bold">{pagination.total || 0}</span>.
                                        <span className="hidden sm:inline ml-1">
                                            Hiển thị {pagination.total > 0 ? ((pagination.current - 1) * limit) + 1 : 0} - {Math.min(pagination.current * limit, pagination.total || 0)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                                    <button
                                        onClick={() => setPagination({ ...pagination, current: 1 })}
                                        disabled={pagination.current === 1}
                                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                        title="Trang đầu"
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => setPagination({ ...pagination, current: pagination.current - 1 })}
                                        disabled={!pagination.hasPrev}
                                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                        title="Trang trước"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    {(() => {
                                        const totalPages = pagination.pages || 1
                                        const currentPage = pagination.current || 1
                                        let pages = []

                                        if (totalPages <= 7) {
                                            pages = Array.from({ length: totalPages }, (_, i) => i + 1)
                                        } else {
                                            if (currentPage <= 4) {
                                                pages = [1, 2, 3, 4, 5, '...', totalPages]
                                            } else if (currentPage >= totalPages - 3) {
                                                pages = [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
                                            } else {
                                                pages = [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages]
                                            }
                                        }

                                        return pages.map((page, index) => (
                                            <button
                                                key={index}
                                                onClick={() => typeof page === 'number' && setPagination({ ...pagination, current: page })}
                                                disabled={page === '...'}
                                                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${
                                                    page === pagination.current
                                                        ? 'z-10 bg-sky-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ring-sky-600'
                                                        : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                                                }`}
                                            >
                                                {page}
                                            </button>
                                        ))
                                    })()}
                                    <button
                                        onClick={() => setPagination({ ...pagination, current: pagination.current + 1 })}
                                        disabled={!pagination.hasNext}
                                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                        title="Trang sau"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => setPagination({ ...pagination, current: pagination.pages || 1 })}
                                        disabled={pagination.current === pagination.pages}
                                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                        title="Trang cuối"
                                    >
                                        <ChevronsRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                    ) : (
                        // Grid View
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                            {standards.map((standard) => (
                                <div key={standard._id} className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group ${selectedIds.includes(standard._id) ? 'ring-2 ring-sky-500' : ''}`}>
                                    <div className="p-5 flex-1 relative">
                                        {/* FIX: Checkbox trong Grid view */}
                                        <div className="absolute top-4 right-4 z-10">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(standard._id)}
                                                onChange={() => handleSelectOne(standard._id)}
                                                className="w-5 h-5 text-sky-600 rounded focus:ring-sky-500 cursor-pointer shadow-sm"
                                            />
                                        </div>

                                        <div className="flex items-start justify-between mb-4">
                                            <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-xl">
                                                <Target className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                                            </div>
                                            <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${getStatusColor(standard.status)}`}>
                                                {getStatusLabel(standard.status)}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 line-clamp-2 pr-6" title={standard.name}>
                                            <span className="text-sky-600 dark:text-sky-400 mr-2">[{standard.code}]</span>
                                            {standard.name}
                                        </h3>
                                        <div className="space-y-2 text-sm text-gray-600 dark:text-slate-400">
                                            <p className="flex items-start gap-2">
                                                <Layers className="w-4 h-4 mt-0.5 text-gray-400 dark:text-slate-500" />
                                                <span className="line-clamp-1 text-gray-700 dark:text-slate-300" title={standard.programId?.name}>{standard.programId?.name || '-'}</span>
                                            </p>
                                            {standard.description && (
                                                <p className="text-xs text-gray-500 dark:text-slate-500 line-clamp-2 mt-2 pt-2 border-t border-gray-100 dark:border-white/40">
                                                    {standard.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl flex items-center justify-end gap-2">
                                        <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(standard)} title="Xem chi tiết" />
                                        {!isReporterOrEvaluatorOnly && (
                                            <>
                                                <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(standard)} title="Chỉnh sửa" />
                                                <ActionButton
                                                    icon={Trash2}
                                                    variant="delete"
                                                    size="sm"
                                                    disabled={Boolean(standard.isInUse || standard.canDelete === false)}
                                                    onClick={(!standard.isInUse && standard.canDelete !== false) ? () => handleDelete(standard._id) : undefined}
                                                    title={standard.isInUse || standard.canDelete === false ? "Không thể xóa tiêu chuẩn đang được sử dụng" : "Xóa tiêu chuẩn"}
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            <Suspense
                fallback={
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xl flex items-center gap-3">
                            <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
                            <span className="text-gray-700 dark:text-slate-200 font-medium">Đang tải...</span>
                        </div>
                    </div>
                }
            >
                {showImportModal && (
                    <ImportExcelModal
                        onClose={() => setShowImportModal(false)}
                        onImport={handleImport}
                        title="Import Tiêu chuẩn"
                    />
                )}
                {showStandardModal && (
                    <StandardModal
                        standard={selectedStandard}
                        programs={programs || []}
                        currentProgramId={programId}
                        programSubCycles={programSubCycles}
                        currentProgramSubCycleId={programSubCycleId}
                        academicYearId={filterAcademicYearId}
                        onClose={() => setShowStandardModal(false)}
                        onSuccess={() => {
                            setShowStandardModal(false)
                            loadStandards()
                        }}
                    />
                )}
            </Suspense>
        </div>
    )
}
