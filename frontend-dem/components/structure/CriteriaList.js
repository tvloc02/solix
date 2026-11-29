import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { useRouter } from 'next/router'
import { FileText, Plus, Search, Download, Upload, Edit2, Trash2, Target, RefreshCw, CheckSquare, Filter, Eye, LayoutGrid, List, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, Check } from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { formatDate } from '../../utils/helpers'

import { ActionButton } from '../ActionButtons'
import CustomSelect from '../common/CustomSelect'
import useAuth from '../../hooks/useAuth'
import { useApp } from '../../contexts/AppContext'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import { confirmModal } from '../common/ConfirmModal'
import AiProposalBanner from '../ai/AiProposalBanner'

// Lazy load modals
const ImportExcelModal = lazy(() => import('./ImportExcelModal'))
const CriteriaModal = lazy(() => import('./CriteriaModal'))

// Lazy load XLSX
let XLSX = null
const loadXLSX = async () => {
    if (!XLSX) {
        XLSX = await import('xlsx')
    }
    return XLSX
}

const parseRequirements = (text) => {
    if (!text || typeof text !== 'string') return []
    return text
        .split(/\r?\n/)
        .map((line) => String(line || '').trim())
        .filter(Boolean)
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
                className={`p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 transition-colors ${isOpen ? 'bg-gray-100 dark:bg-white/5 text-sky-600 dark:text-sky-400' : 'text-gray-400 dark:text-slate-400'}`}
                title={`Sắp xếp ${label}`}
            >
                <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {isOpen && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 z-50 overflow-hidden py-1 animate-in fade-in zoom-in duration-200">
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

export default function CriteriaList() {

    const router = useRouter()

    const [criteria, setCriteria] = useState([])
    const [standards, setStandards] = useState([])
    const [programs, setPrograms] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [loading, setLoading] = useState(false)

    const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })

    const [search, setSearch] = useState('')
    const [standardId, setStandardId] = useState('')
    const [programId, setProgramId] = useState('')
    const [filterAcademicYearId, setFilterAcademicYearId] = useState('')
    const [programSubCycleId, setProgramSubCycleId] = useState('')
    const [status, setStatus] = useState('')
    const [limit, setLimit] = useState(10)

    const { state: appState } = useApp()
    const fixedProgramId = router.query?.programId ? String(router.query.programId) : (appState?.selectedProgramId ? String(appState.selectedProgramId) : '')

    const [sortConfig, setSortConfig] = useState({
        sortBy: 'code',
        sortOrder: 'asc'
    })

    const [showImportModal, setShowImportModal] = useState(false)
    const [showCriteriaModal, setShowCriteriaModal] = useState(false)
    const [selectedCriteria, setSelectedCriteria] = useState(null)
    const [viewMode, setViewMode] = useState('list') // State viewMode
    const { user } = useAuth()
    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdminOrManager = userRoles.includes('admin') || userRoles.includes('manager')
    const isReporterOrEvaluatorOnly = !isAdminOrManager && (userRoles.includes('reporter') || userRoles.includes('evaluator'))
    const [academicYearId, setAcademicYearId] = useState('')
    const [canEditCriteriaMap, setCanEditCriteriaMap] = useState({}) // criteriaId -> boolean
    const [aiProposal, setAiProposal] = useState(null)

    // Đồng bộ thông tin Chuyên đề, Giai đoạn, Chu kỳ, Tiêu chuẩn đang chọn ra window cho Trợ lý AI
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
            window.__demCurrentStandardId = standardId || ''
        }
    }, [programId, programSubCycleId, programSubCycles, filterAcademicYearId, academicYearId, standardId])

    // Lắng nghe sự kiện duyệt đề xuất từ Trợ lý AI và làm mới dữ liệu
    useEffect(() => {
        const handleDataRefresh = (e) => {
            if (!e?.detail || e.detail.type === 'criteria' || e.detail.type === 'all') {
                loadCriteria()
            }
        }
        const handleAiProposalUpdate = (e) => {
            const detail = e?.detail
            if (detail?.items && detail.items.length > 0) {
                if (detail.actionType === 'create_criteria') {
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
    }, [filterAcademicYearId, programId, programSubCycleId, standardId])

    useEffect(() => {
        loadPrograms()
        fetchUserInfo()
    }, [])

    useEffect(() => {
        if (!router.isReady) return
        if (!fixedProgramId) return
        if (String(programId) === String(fixedProgramId)) return
        setProgramId(String(fixedProgramId))
        setStandardId('')
        setStandards([])
    }, [router.isReady, fixedProgramId, programId])

    const fetchUserInfo = async () => {
        try {
            const response = await apiMethods.users.getProfile?.()
            const academicId = response?.data?.data?.currentAcademicYearId
            if (academicId) setAcademicYearId(academicId)
        } catch (error) {
            console.error('Load user profile error:', error)
        }
    }

    useEffect(() => {
        if (!programId) {
            setAcademicYears([])
            setFilterAcademicYearId('')
            setProgramSubCycleId('')
            setProgramSubCycles([])
            return
        }

        loadAcademicYearsByProgram(programId)
    }, [programId])

    useEffect(() => {
        if (!programId || !filterAcademicYearId) {
            setProgramSubCycles([])
            setProgramSubCycleId('')
            return
        }
        loadProgramSubCycles(programId)
    }, [programId, filterAcademicYearId])

    useEffect(() => {
        if (!programId || !filterAcademicYearId) {
            setStandards([])
            setStandardId('')
            return
        }

        loadStandards()
    }, [programId, filterAcademicYearId])

    useEffect(() => {
        loadCriteria()
    }, [pagination.current, search, standardId, programId, filterAcademicYearId, programSubCycleId, status, limit, sortConfig])

    const handleSort = (sortBy, sortOrder) => {
        setSortConfig({ sortBy, sortOrder })
        setPagination(prev => ({ ...prev, current: 1 }))
    }

    const loadPrograms = async () => {
        try {
            const response = await apiMethods.programs.getGlobal()
            if (response?.data?.success) {
                const list = Array.isArray(response.data.data) ? response.data.data : []
                setPrograms(list)
                if (!fixedProgramId && !programId && list.length > 0) {
                    const activeProg = list.find(p => p.status === 'active') || list[0]
                    const fallbackId = appState?.selectedProgramId ? String(appState.selectedProgramId) : String(activeProg?._id || '')
                    if (fallbackId) {
                        setProgramId(String(fallbackId))
                        if (!appState?.selectedProgramId) {
                            appActions?.setSelectedProgramId?.(String(fallbackId))
                            const progObj = list.find(p => String(p._id) === String(fallbackId))
                            if (progObj) appActions?.setSelectedProgram?.(progObj)
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Load programs error:', error)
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
            setFilterAcademicYearId('')
        }
    }

    const loadStandards = async () => {
        try {
            if (!programId || !filterAcademicYearId) {
                setStandards([])
                return
            }

            const response = await apiMethods.standards.getStandardsByProgramAndOrg({
                academicYearId: filterAcademicYearId || undefined,
                programId
            })

            if (response?.data?.success) {
                const items = Array.isArray(response.data.data)
                    ? response.data.data
                    : (response.data.data.standards || [])

                const filtered = items.filter((s) => s?._id)
                setStandards(filtered)

                if (standardId && !filtered.some((s) => String(s?._id) === String(standardId))) {
                    setStandardId('')
                }
            } else {
                setStandards([])
            }
        } catch (error) {
            console.error('Load standards error:', error)
            setStandards([])
        }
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

    const loadCriteria = async () => {
        try {
            setLoading(true)
            const params = {
                academicYearId: academicYearId || undefined,
                page: pagination.current,
                limit: limit
            };

            if (search) params.search = search;
            if (standardId) params.standardId = standardId;
            if (programId) params.programId = programId;
            if (filterAcademicYearId) params.academicYearId = filterAcademicYearId;
            if (programSubCycleId) params.programSubCycleId = programSubCycleId;
            if (status) params.status = status;

            const serverSortableFields = ['code', 'name', 'createdAt', 'updatedAt']
            if (serverSortableFields.includes(sortConfig.sortBy)) {
                params.sortBy = sortConfig.sortBy
                params.sortOrder = sortConfig.sortOrder
            }

            let response = await apiMethods.criteria.getAll(params);

            if (response.data.success) {
                const data = response.data.data
                let list = data.criteria || []

                // Gán hiển thị Giai đoạn cho các tiêu chí chưa có programSubCycleId trong DB
                const activeSubCycle = (Array.isArray(programSubCycles) && programSubCycles.find(sc => String(sc._id || sc.id) === String(programSubCycleId)))
                    || (Array.isArray(programSubCycles) && (programSubCycles.find(sc => sc?.isCurrent) || programSubCycles[0]))
                    || null

                list = list.map(item => {
                    if (!item.programSubCycleId && activeSubCycle) {
                        return {
                            ...item,
                            programSubCycleId: activeSubCycle
                        }
                    }
                    return item
                })

                if (sortConfig.sortBy === 'standardCode' || sortConfig.sortBy === 'standardName') {
                    const factor = sortConfig.sortOrder === 'asc' ? 1 : -1
                    const getSortVal = (item) => {
                        if (sortConfig.sortBy === 'standardCode') return String(item?.standardId?.code || '')
                        return String(item?.standardId?.name || '')
                    }
                    list = [...list].sort((a, b) => {
                        return getSortVal(a).localeCompare(getSortVal(b), 'en', { numeric: true, sensitivity: 'base' }) * factor
                    })
                }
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

                setCriteria(list)
                setPagination(newPagination)

                // Cập nhật quyền sửa cho từng tiêu chí (reporter/evaluator theo task)
                if (!isAdminOrManager && academicYearId && Array.isArray(list)) {
                    try {
                        const results = await Promise.all(
                            list.map(item =>
                                apiMethods.permissions?.canEditCriteria?.(item._id, academicYearId).catch(() => null)
                            )
                        )
                        const map = {}
                        list.forEach((item, idx) => {
                            const canEdit = results[idx]?.data?.data?.canEdit || false
                            map[item._id] = canEdit
                        })
                        setCanEditCriteriaMap(map)
                    } catch (permError) {
                        console.error('Load criteria permissions error:', permError)
                    }
                } else if (isAdminOrManager && Array.isArray(list)) {
                    const map = {}
                    list.forEach(item => { map[item._id] = true })
                    setCanEditCriteriaMap(map)
                }

            }

        } catch (error) {
            toast.error('Không thể tải danh sách tiêu chí')
        } finally {
            setLoading(false)
        }
    }

    const handleDownloadTemplate = async () => {
        try {
            const XLSXLib = await loadXLSX()
            XLSX = XLSXLib
            const wb = XLSXLib.utils.book_new()
            const introData = [
                [''],
                ['HUONG DAN IMPORT TIEU CHI'],
                [''],
                ['1. Chon day du Chuyen de, Chu ky, Giai doan truoc khi import'],
                ['2. Cau truc file: STT | Ma Tieu chi | Ten Tieu chi | Tieu chi danh gia 1..n'],
                ['3. Cot bat buoc: Ma Tieu chi, Ten Tieu chi va it nhat 1 cot Tieu chi danh gia'],
                ['4. Ma Tieu chi dung dinh dang Standard.Criteria, vi du: 1.2 hoac 01.02'],
                ['5. Phan truoc dau cham la ma Tieu chuan, phan sau la ma Tieu chi'],
                [''],
                ['Ngay tao', new Date().toLocaleDateString('vi-VN')]
            ]
            const wsIntro = XLSXLib.utils.aoa_to_sheet(introData)
            wsIntro['!cols'] = [{ wch: 95 }, { wch: 18 }]
            XLSXLib.utils.book_append_sheet(wb, wsIntro, 'Gioi thieu')

            const templateData = [
                {
                    'STT': '1',
                    'Mã Tiêu chí': standards[0]?.code ? `${Number(standards[0].code)}.2` : '1.2',
                    'Tên Tiêu chí': 'CDR của CTĐT được xác định rõ ràng, bao quát được cả các yêu cầu chung và yêu cầu chuyên biệt',
                    'Tiêu chí đánh giá 1': 'Chuẩn đầu ra (CĐR) của CTĐT được xây dựng, rà soát và điều chỉnh theo quy trình định trước, trong đó có sự tham gia của các bên liên quan.',
                    'Tiêu chí đánh giá 2': 'CĐR của CTĐT được phát biểu rõ ràng, phù hợp với mục tiêu của CTĐT, sứ mạng, tầm nhìn và chiến lược của CSGD.',
                    'Tiêu chí đánh giá 3': 'CĐR của CTĐT được phổ biến đến các bên liên quan để hiểu rõ và thực hiện.'
                }
            ]
            const wsData = XLSXLib.utils.json_to_sheet(templateData)
            wsData['!cols'] = [{ wch: 8 }, { wch: 18 }, { wch: 55 }, { wch: 45 }, { wch: 45 }, { wch: 45 }]
            XLSXLib.utils.book_append_sheet(wb, wsData, 'Du lieu nhap')

            const standardsData = standards.length > 0
                ? standards.map((s) => ({ 'Mã Tiêu chuẩn': s.code, 'Tên Tiêu chuẩn': s.name }))
                : [{ 'Mã Tiêu chuẩn': 'Khong co du lieu', 'Tên Tiêu chuẩn': 'Vui long chon dung bo loc de tai danh sach tieu chuan' }]
            const wsStandards = XLSXLib.utils.json_to_sheet(standardsData)
            wsStandards['!cols'] = [{ wch: 18 }, { wch: 60 }]
            XLSXLib.utils.book_append_sheet(wb, wsStandards, 'DS tieu chuan')

            XLSXLib.writeFile(wb, 'Mau_import_tieu_chi.xlsx')
            toast.success('Tai file mau thanh cong')
        } catch (error) {
            toast.error('Co loi khi tao file mau')
            console.error(error)
        }
    }

    const handleExportExcel = async () => {
        try {
            const XLSXLib = await loadXLSX()
            XLSX = XLSXLib
            const exportData = criteria.map((c, index) => ({
                'STT': index + 1,
                'Mã': c.standardId?.code && c.code ? `${c.standardId.code}.${c.code}` : c.code,
                'Tên tiêu chí': c.name,
                'Tiêu chí đánh giá': c.requirements || '',
                'Tiêu chuẩn': `${c.standardId?.code || ''} - ${c.standardId?.name || ''}`,
                'Chuyên đề': c.programId?.name || '',
                'Trạng thái': getStatusLabel(c.status),
                'Người tạo': c.createdBy?.fullName || '',
                'Ngày tạo': formatDate(c.createdAt)
            }))
            const wb = XLSXLib.utils.book_new()
            const ws = XLSXLib.utils.json_to_sheet(exportData)
            ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 45 }, { wch: 55 }, { wch: 40 }, { wch: 30 }, { wch: 15 }, { wch: 25 }, { wch: 15 }]
            const range = XLSXLib.utils.decode_range(ws['!ref'])
            const customHeaderStyle = { fill: { fgColor: { rgb: '1F4E78' } }, font: { bold: true, color: { rgb: 'FFFFFF' } }, alignment: { horizontal: 'center', vertical: 'center' } }
            for (let C = range.s.c; C <= range.e.c; ++C) { const address = XLSXLib.utils.encode_col(C) + '1'; if (!ws[address]) continue; ws[address].s = customHeaderStyle }
            XLSXLib.utils.book_append_sheet(wb, ws, 'Ti?u ch?')
            XLSXLib.writeFile(wb, `Danh_sach_tieu_chi_${Date.now()}.xlsx`)
            toast.success('Xu?t file th?nh c?ng')
        } catch (error) { toast.error('C? l?i khi xu?t file') }
    }

    const handleImport = async (file) => {
        try {
            const effectiveAcademicYearId = filterAcademicYearId || academicYearId || ''
            if (!programId) throw new Error('Vui long chon Chuyen de truoc khi import')
            if (!effectiveAcademicYearId) throw new Error('Vui long chon Chu ky truoc khi import')
            if (!programSubCycleId) throw new Error('Vui long chon Giai doan truoc khi import')
            if (!Array.isArray(standards) || standards.length === 0) throw new Error('Khong tim thay danh sach tieu chuan de doi chieu ma')

            const XLSXLib = await loadXLSX()
            const buffer = await file.arrayBuffer()
            const workbook = XLSXLib.read(buffer, { type: 'array' })
            const dataSheetName = workbook.SheetNames.find((name) => String(name || '').trim().toLowerCase() === 'du lieu nhap') || workbook.SheetNames[0]
            const rows = XLSXLib.utils.sheet_to_json(workbook.Sheets[dataSheetName], { defval: '' })
            if (!Array.isArray(rows) || rows.length === 0) throw new Error('Sheet import khong co du lieu')

            const normalizeValue = (value) => String(value ?? '').trim()
            const normalizeKey = (value) => normalizeValue(value)
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-zA-Z0-9]+/g, ' ')
                .trim()
                .toLowerCase()

            const standardCodeMap = new Map(
                (standards || []).map((standard) => [String(standard?.code || '').padStart(2, '0'), standard]).filter(([code, standard]) => code && standard?._id)
            )

            const importedCriteria = rows.map((row, index) => {
                const normalizedRow = Object.entries(row || {}).reduce((acc, [key, value]) => {
                    acc[normalizeKey(key)] = value
                    return acc
                }, {})

                const criteriaCodeRaw = normalizeValue(
                    normalizedRow['ma tieu chi'] ??
                    normalizedRow['ma'] ??
                    normalizedRow['code'] ??
                    ''
                )
                const name = normalizeValue(normalizedRow['ten tieu chi'] ?? normalizedRow['ten'] ?? normalizedRow['name'] ?? '')
                const evaluationItems = Object.entries(normalizedRow)
                    .filter(([key]) => {
                        const normalizedHeader = String(key || '').trim()
                        return normalizedHeader === 'tieu chi danh gia'
                            || normalizedHeader.startsWith('tieu chi danh gia ')
                    })
                    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
                    .map(([, value]) => normalizeValue(value))
                    .filter(Boolean)

                const [standardPart = '', criteriaPart = ''] = criteriaCodeRaw.split('.').map((part) => normalizeValue(part))
                const standardCode = standardPart.padStart(2, '0')
                const criteriaCode = criteriaPart.padStart(2, '0')
                const matchedStandard = standardCodeMap.get(standardCode)

                return {
                    row: index + 2,
                    criteriaCodeRaw,
                    standardCode,
                    criteriaCode,
                    standardId: matchedStandard?._id || '',
                    name,
                    requirements: evaluationItems.map((item, itemIndex) => `${itemIndex + 1}. ${item}`).join('\n')
                }
            }).filter((item) => item.criteriaCodeRaw || item.name || item.requirements)

            if (importedCriteria.length === 0) throw new Error('File import khong co dong du lieu hop le')

            const validationErrors = []
            const seenKeys = new Set()
            importedCriteria.forEach((item) => {
                if (!item.criteriaCodeRaw) validationErrors.push('Dong ' + item.row + ': Thieu Ma Tieu chi')
                if (item.criteriaCodeRaw && (!item.standardCode || !item.criteriaCode || !/^\d{1,2}\.\d{1,2}$/.test(item.criteriaCodeRaw.replace(/\s+/g, '')))) {
                    validationErrors.push('Dong ' + item.row + ': Ma Tieu chi phai dung dinh dang 1.2 hoac 01.02')
                }
                if (item.criteriaCode && !/^\d{2}$/.test(item.criteriaCode)) validationErrors.push('Dong ' + item.row + ': Ma tieu chi phan sau dau cham phai la so tu 1-99')
                if (!item.name) validationErrors.push('Dong ' + item.row + ': Thieu Ten Tieu chi')
                if (!item.requirements) validationErrors.push('Dong ' + item.row + ': Bat buoc phai co it nhat 1 cot Tieu chi danh gia')
                if (item.criteriaCodeRaw && item.standardCode && !item.standardId) validationErrors.push('Dong ' + item.row + ': Khong tim thay Tieu chuan co ma ' + item.standardCode)

                const dedupeKey = item.standardCode + '-' + item.criteriaCode
                if (item.standardCode && item.criteriaCode) {
                    if (seenKeys.has(dedupeKey)) validationErrors.push('Dong ' + item.row + ': Ma Tieu chi bi trung trong file')
                    seenKeys.add(dedupeKey)
                }
            })

            if (validationErrors.length > 0) throw new Error(validationErrors.join('\n'))

            const results = await Promise.allSettled(
                importedCriteria.map((item) => apiMethods.criteria.create({
                    academicYearId: effectiveAcademicYearId,
                    standardId: item.standardId,
                    code: item.criteriaCode,
                    name: item.name,
                    requirements: item.requirements,
                    guidelines: '',
                    autoGenerateCode: false,
                    status: 'active'
                }))
            )

            const successCount = results.filter((result) => result.status === 'fulfilled').length
            const failed = results
                .map((result, index) => ({ result, item: importedCriteria[index] }))
                .filter(({ result }) => result.status === 'rejected')

            if (failed.length > 0) {
                const errorList = failed
                    .slice(0, 10)
                    .map(({ result, item }) => 'Dong ' + item.row + ': ' + (result.reason?.response?.data?.message || result.reason?.message || 'Import that bai'))
                    .join('\n')
                if (successCount > 0) toast.success('Import thanh cong ' + successCount + '/' + importedCriteria.length + ' tieu chi')
                throw new Error(errorList)
            }

            toast.success('Import thanh cong ' + successCount + ' tieu chi')
            loadCriteria()
            setShowImportModal(false)
        } catch (error) {
            const errorMsg = error?.response?.data?.message || error?.message || 'Import that bai'
            toast.error(errorMsg, { duration: 8000, style: { maxWidth: '700px', whiteSpace: 'pre-line' } })
        }
    }

    const handleDelete = async (id) => {
        const item = criteria.find(c => (c._id || c.id) === id)
        if (item?.isInUse || item?.canDelete === false) {
            toast.error('Không thể xóa tiêu chí đang được sử dụng')
            return
        }
        const nameText = item?.name ? ` "${item.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa tiêu chí',
            message: `Bạn có chắc chắn muốn xóa tiêu chí${nameText}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa tiêu chí',
            type: 'danger'
        })
        if (!confirmed) return
        try { await apiMethods.criteria.delete(id); toast.success('Xóa thành công'); loadCriteria() } catch (error) { toast.error(error.response?.data?.message || 'Xóa thất bại') }
    }

    const openCriteriaDetail = async (item, isViewMode = false) => {
        try {
            const criteriaId = item?._id || item?.id
            if (!criteriaId) {
                toast.error('Khong xac dinh duoc tieu chi')
                return
            }

            const response = await apiMethods.criteria.getById(criteriaId)
            const detail = response?.data?.data

            if (!response?.data?.success || !detail) {
                toast.error(response?.data?.message || 'Khong the tai chi tiet tieu chi')
                return
            }

            setSelectedCriteria(isViewMode ? { ...detail, isViewMode: true } : detail)
            setShowCriteriaModal(true)
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Khong the tai chi tiet tieu chi')
        }
    }

    const handleViewDetail = (item) => { openCriteriaDetail(item, true) }
    const handleEdit = (item) => { openCriteriaDetail(item, false) }

    const getStatusLabel = (status) => {
        const statuses = { active: 'Hoạt động', archived: 'Lưu trữ' }
        return statuses[status] || (status === 'archived' ? 'Lưu trữ' : 'Hoạt động')
    }

    const getStatusColor = (status) => {
        if (status === 'archived') {
            return 'bg-amber-100 text-amber-700 border border-amber-300 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30'
        }
        return 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30'
    }

    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

    return (
        <div className="space-y-6">
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Quản lý Tiêu chí"
                icon={CheckSquare}
                actions={!isReporterOrEvaluatorOnly && (
                    <>
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Thêm tiêu chí"
                            onClick={() => {
                                setSelectedCriteria(null)
                                setShowCriteriaModal(true)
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

            {/* Bảng Đề xuất Tiêu chí từ Trợ lý AI */}
            {aiProposal && (
                <AiProposalBanner
                    proposal={aiProposal}
                    contextData={{
                        programId,
                        standardId,
                        academicYearId: filterAcademicYearId || academicYearId,
                        programSubCycleId: programSubCycleId || (programSubCycles.find(s => s?.isCurrent) || programSubCycles[0])?._id
                    }}
                    onApproveSuccess={() => {
                        setAiProposal(null)
                        loadCriteria()
                    }}
                    onDiscard={() => {
                        setAiProposal(null)
                    }}
                />
            )}

            {/* Filters Area */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/90 dark:border-slate-800 p-5 space-y-4">
                {/* Hàng 1: Tìm kiếm, Bộ lọc, Làm mới, View Mode */}
                <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm theo tên, mã, số hiệu văn bản..." 
                            value={search} 
                            onChange={(e) => setSearch(e.target.value)} 
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200/90 dark:border-slate-800 bg-[#F1F3F6]/60 dark:bg-slate-950 text-slate-800 dark:text-slate-100 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 focus:bg-white transition-all placeholder:text-slate-400 font-medium text-sm" 
                        />
                    </div>

                    <button 
                        onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                        className={`px-4 py-2.5 rounded-xl border transition-all flex items-center gap-2 font-medium h-[46px] ${
                            showAdvancedFilters 
                            ? 'bg-sky-50 border-sky-200 text-sky-600 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-slate-950 dark:border-white/20 dark:text-slate-300'
                        }`}
                    >
                        <Filter size={18} />
                        <span>Bộ lọc</span>
                    </button>

                    <button 
                        onClick={loadCriteria} 
                        className="px-4 py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center gap-2 font-medium h-[46px]"
                    >
                        <RefreshCw size={18} />
                        <span>Làm mới</span>
                    </button>

                    <div className="flex items-center bg-gray-50 dark:bg-white/5 rounded-xl p-1 h-[46px] border border-gray-200 dark:border-white/10 shrink-0">
                        <button 
                            onClick={() => setViewMode('list')} 
                            className={`h-full px-3 rounded-lg transition-all flex items-center ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 shadow-sm text-sky-600 dark:text-sky-400' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600'}`} 
                        >
                            <List size={20} />
                        </button>
                        <button 
                            onClick={() => setViewMode('grid')} 
                            className={`h-full px-3 rounded-lg transition-all flex items-center ${viewMode === 'grid' ? 'bg-white dark:bg-slate-900 shadow-sm text-sky-600 dark:text-sky-400' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600'}`} 
                        >
                            <LayoutGrid size={20} />
                        </button>
                    </div>
                </div>

                {/* Hàng 2: Lọc nâng cao (Ẩn/Hiện) */}
                {showAdvancedFilters && (
                    <div className="pt-4 border-t border-gray-100 dark:border-white/10 animate-in slide-in-from-top-2 duration-300">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-4 px-1">Lọc nâng cao</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                            <CustomSelect
                                value={programId}
                                onChange={(nextValue) => {
                                    const nextPid = String(nextValue || '')
                                    setProgramId(nextPid)
                                    setFilterAcademicYearId('')
                                    setProgramSubCycleId('')
                                    setStandardId('')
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

                            <CustomSelect
                                value={filterAcademicYearId}
                                onChange={(nextValue) => {
                                    setFilterAcademicYearId(String(nextValue || ''))
                                    setProgramSubCycleId('')
                                }}
                                placeholder="Chọn Chu kỳ"
                                disabled={!programId}
                                options={(Array.isArray(academicYears) ? academicYears : [])
                                    .map((y) => ({
                                        value: y?._id,
                                        label: y?.code ? `${y.code} - ${y.name || ''}`.trim() : (y?.name || '')
                                    }))
                                    .filter((opt) => opt.value && opt.label)}
                            />

                            <CustomSelect
                                value={programSubCycleId}
                                onChange={(nextValue) => setProgramSubCycleId(String(nextValue || ''))}
                                placeholder="Tất cả Giai đoạn"
                                disabled={!programId || !filterAcademicYearId}
                                options={(Array.isArray(programSubCycles) ? programSubCycles : [])
                                    .map((sc) => ({ value: sc?._id, label: sc?.name }))
                                    .filter((opt) => opt.value && opt.label)}
                            />

                            <CustomSelect
                                value={standardId}
                                onChange={(nextValue) => setStandardId(String(nextValue || ''))}
                                placeholder="Tất cả tiêu chuẩn"
                                disabled={!programId}
                                options={(Array.isArray(standards) ? standards : [])
                                    .map((s) => ({ value: s?._id, label: s?._id ? `${s?.code || ''} - ${s?.name || ''}`.trim() : '' }))
                                    .filter((opt) => opt.value && opt.label)}
                            />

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
                )}
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                </div>
            ) : criteria.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <CheckSquare className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
                    <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Không có dữ liệu</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Thử thay đổi bộ lọc hoặc thêm tiêu chí mới</p>
                </div>
            ) : (
                <>
                    {viewMode === 'list' ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead className="bg-[#F1F3F6]/90 dark:bg-slate-850 border-b border-slate-200/90 dark:border-slate-700/80">
                                    <tr>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-16">STT</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-24">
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
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 min-w-[200px]">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Tên tiêu chí</span>
                                                <SortDropdown
                                                    label="Tên tiêu chí"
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
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 min-w-[280px]">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Tiêu chí đánh giá</span>
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-60">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Tiêu chuẩn</span>
                                                <SortDropdown
                                                    label="Tiêu chuẩn"
                                                    currentSort={sortConfig}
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
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-sky-200 dark:border-white/40 w-32">Trạng thái</th>
                                        <th className={`px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-b-2 border-sky-200 dark:border-white/40 whitespace-nowrap ${isAdminOrManager ? 'w-40 min-w-[140px]' : 'w-24 min-w-[80px] max-w-[100px]'}`}>Thao tác</th>
                                    </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                    {criteria.map((item, index) => (
                                        <tr key={item._id} className="hover:bg-sky-50/60 dark:hover:bg-white/5 transition-colors border-b border-gray-200 dark:border-white/40">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/40 text-center">
                                                {((pagination.current - 1) * limit) + index + 1}

                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap border-r border-gray-200 dark:border-white/40 text-center">
                                                <span className="px-3 py-1 text-sm font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 rounded-lg border border-sky-200 dark:border-sky-500/30">
                                                    {item.standardId?.code && item.code
                                                        ? `${item.standardId.code}.${item.code}`
                                                        : item.code}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 border-r border-gray-200 dark:border-white/40">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">{item.name}</div>
                                                {item.description && (
                                                    <div className="text-sm text-gray-500 dark:text-slate-400 truncate max-w-md mt-1">
                                                        {item.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 border-r border-gray-200 dark:border-white/40">
                                                {(() => {
                                                    let reqList = parseRequirements(item.requirements)
                                                    if (reqList.length === 0 && Array.isArray(item.indicators) && item.indicators.length > 0) {
                                                        reqList = item.indicators.map(ind => ind.name || ind.description).filter(Boolean)
                                                    }
                                                    if (reqList.length === 0) {
                                                        return (
                                                            <span className="text-xs text-gray-400 dark:text-slate-500 italic">
                                                                Chưa có tiêu chí đánh giá
                                                            </span>
                                                        )
                                                    }
                                                    if (reqList.length === 1) {
                                                        const cleanReq = reqList[0].replace(/^\s*(?:\d+\s*[\.|\)]\s*|[-•]\s*)/, '')
                                                        return (
                                                            <div className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed max-w-lg" title={cleanReq}>
                                                                {cleanReq}
                                                            </div>
                                                        )
                                                    }
                                                    return (
                                                        <div className="space-y-1.5 max-w-lg">
                                                            {reqList.map((req, idx) => {
                                                                const cleanReq = req.replace(/^\s*(?:\d+\s*[\.|\)]\s*|[-•]\s*)/, '')
                                                                return (
                                                                    <div key={idx} className="flex items-start gap-2 text-xs text-gray-700 dark:text-slate-300 leading-relaxed">
                                                                        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold text-[10px] shrink-0 mt-0.5 border border-teal-200 dark:border-teal-500/30">
                                                                            {idx + 1}
                                                                        </span>
                                                                        <span className="flex-1" title={cleanReq}>{cleanReq}</span>
                                                                    </div>
                                                                )
                                                            })}
                                                        </div>
                                                    )
                                                })()}
                                            </td>
                                            <td className="px-6 py-4 border-r border-gray-200 dark:border-white/40">
                                                <div className="text-sm text-gray-900 dark:text-slate-100">
                                                    <span className="font-bold text-sky-600 dark:text-sky-400">{item.standardId?.code}</span>
                                                    {' - '}
                                                    <span className="text-gray-700 dark:text-slate-300">{item.standardId?.name || '-'}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap border-r border-gray-200 dark:border-white/40">
                                                <span className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${getStatusColor(item.status)}`}>
                                                    {getStatusLabel(item.status)}
                                                </span>
                                            </td>
                                            <td className={`px-4 py-4 whitespace-nowrap text-sm font-medium text-center ${isAdminOrManager ? 'w-40 min-w-[140px]' : 'w-24 min-w-[80px] max-w-[100px]'}`}>
                                                <div className="flex items-center justify-center gap-2">
                                                    <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(item)} title="Xem chi tiết" />
                                                    {(isAdminOrManager || canEditCriteriaMap[item._id]) && (
                                                        <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(item)} title="Chỉnh sửa" />
                                                    )}
                                                    {isAdminOrManager && (
                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            disabled={Boolean(item.isInUse || item.canDelete === false)}
                                                            onClick={(!item.isInUse && item.canDelete !== false) ? () => handleDelete(item._id) : undefined}
                                                            title={item.isInUse || item.canDelete === false ? "Không thể xóa tiêu chí đang được sử dụng" : "Xóa tiêu chí"}
                                                        />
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
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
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
                            {criteria.map((item) => (
                                <div key={item._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group">
                                    <div className="p-5 flex-1">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="p-3 bg-sky-50 dark:bg-sky-500/10 rounded-xl">
                                                <CheckSquare className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                                            </div>
                                            <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${getStatusColor(item.status)}`}>
                                                {getStatusLabel(item.status)}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 line-clamp-2" title={item.name}>
                                            <span className="text-sky-600 dark:text-sky-400 mr-2">[{item.code}]</span>
                                            {item.name}
                                        </h3>
                                        <div className="space-y-2 text-sm text-gray-600 dark:text-slate-400">
                                            <p className="flex items-start gap-2">
                                                <Target className="w-4 h-4 mt-0.5 text-gray-400 dark:text-slate-500" />
                                                <span className="font-medium text-sky-700 dark:text-sky-300 truncate">Tiêu chuẩn: {item.standardId?.code}</span>
                                            </p>
                                            {item.description && (
                                                <p className="text-xs text-gray-500 dark:text-slate-500 line-clamp-2 mt-2 pt-2 border-t border-gray-100 dark:border-white/40">
                                                    {item.description}
                                                </p>
                                            )}
                                            {item.requirements && (
                                                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-white/40">
                                                    <p className="text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                                                        <FileText className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                                                        <span>Tiêu chí đánh giá:</span>
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-2">
                                                        {item.requirements}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl flex items-center justify-end gap-2">
                                        <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(item)} title="Xem chi tiết" />
                                        {!isReporterOrEvaluatorOnly && (
                                            <>
                                                <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(item)} title="Chỉnh sửa" />
                                                <ActionButton
                                                    icon={Trash2}
                                                    variant="delete"
                                                    size="sm"
                                                    disabled={Boolean(item.isInUse || item.canDelete === false)}
                                                    onClick={(!item.isInUse && item.canDelete !== false) ? () => handleDelete(item._id) : undefined}
                                                    title={item.isInUse || item.canDelete === false ? "Không thể xóa tiêu chí đang được sử dụng" : "Xóa tiêu chí"}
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
                    <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xl flex items-center gap-3 border border-transparent dark:border-white/40">
                            <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
                            <span className="text-gray-700 dark:text-slate-300 font-medium">Đang tải...</span>
                        </div>
                    </div>
                }
            >
                {showImportModal && (
                    <ImportExcelModal
                        onClose={() => setShowImportModal(false)}
                        onImport={handleImport}
                        title="Import Tiêu chí"
                    />
                )}
                {showCriteriaModal && (
                    <CriteriaModal
                        criteria={selectedCriteria}
                        standards={standards}
                        programs={programs}
                        academicYearId={filterAcademicYearId || academicYearId}
                        defaultStandardId={standardId}
                        defaultProgramSubCycleId={programSubCycleId}
                        onClose={() => {
                            setShowCriteriaModal(false)
                            setSelectedCriteria(null)
                        }}
                        onSuccess={() => {
                            loadCriteria()
                            setShowCriteriaModal(false)
                            setSelectedCriteria(null)
                        }}
                    />
                )}
            </Suspense>
        </div>
    )
}
