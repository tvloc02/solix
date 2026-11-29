import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { ActionButton } from '../../components/ActionButtons'
import CustomSelect from '../../components/common/CustomSelect'
import toast from 'react-hot-toast'
import { canDeleteAcademicYear, useAcademicYearContext } from '../../utils/academicYear'
import { apiMethods } from '../../services/api'
import ViewAcademicYearModal from '../../components/academic-years/ViewAcademicYearModal'
import EditAcademicYearModal from '../../components/academic-years/EditAcademicYearModal'
import ConfigureProgramCyclesModal from '../../components/academic-years/ConfigureProgramCyclesModal'
import CreateAcademicYearModal from '../../components/academic-years/CreateAcademicYearModal'
import SubCycleModal from '../../components/academic-years/SubCycleModal'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import AiProposalBanner from '../../components/ai/AiProposalBanner'
import { confirmModal } from '../../components/common/ConfirmModal'

import {
    Plus, Search, Edit3, Trash2, Calendar, Eye, RefreshCw, X, Loader2,
    LayoutGrid, List, Clock, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, BookOpen, CheckSquare, Check,
    CornerDownRight, ChevronDown, ChevronUp, Layers
} from 'lucide-react'

const AcademicYearsPage = () => {
    const { user, isLoading } = useAuth()
    const { refresh: refreshAcademicYearContext } = useAcademicYearContext()
    const router = useRouter()
    const [academicYears, setAcademicYears] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [sortBy, setSortBy] = useState('createdAt')
    const [sortOrder, setSortOrder] = useState('desc')
    const [currentPage, setCurrentPage] = useState(1)
    const [pagination, setPagination] = useState({})
    const [selectedYear, setSelectedYear] = useState(null)
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [selectedItems, setSelectedItems] = useState([])
    const [viewMode, setViewMode] = useState('list')
    const [limit, setLimit] = useState(20)
    const [viewModalOpen, setViewModalOpen] = useState(false)
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [activeYear, setActiveYear] = useState(null)
    const [savingEdit, setSavingEdit] = useState(false)
    const [configureModalOpen, setConfigureModalOpen] = useState(false)
    const [configureYear, setConfigureYear] = useState(null)
    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [subCycleModalState, setSubCycleModalState] = useState({
        open: false,
        mode: 'view',
        subCycle: null,
        academicYear: null
    })
    const [deleteSubCycleTarget, setDeleteSubCycleTarget] = useState(null)
    const [deletingSubCycle, setDeletingSubCycle] = useState(false)
    const [collapsedYearIds, setCollapsedYearIds] = useState(new Set())
    const [settingSubCycleId, setSettingSubCycleId] = useState(null)
    const [aiProposal, setAiProposal] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const current = window.__demActiveAiProposal || (sessionStorage.getItem('dem_active_ai_proposal') ? JSON.parse(sessionStorage.getItem('dem_active_ai_proposal')) : null)
                if (current?.items?.length && current.actionType === 'create_cycle') {
                    return current
                }
            } catch (e) {}
        }
        return null
    })

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdmin = userRoles.includes('admin')
    const isManager = userRoles.includes('manager')
    const canManageYears = isAdmin || isManager
    const canManageProgramCycles = isAdmin || isManager

    const breadcrumbItems = [
        { name: 'Quản lý chu kỳ', icon: Calendar }
    ]

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        if (!isLoading && user) {
            fetchAcademicYears()
        }

        const handleDataRefresh = (e) => {
            if (!e?.detail || e.detail.type === 'academic-years') {
                fetchAcademicYears()
            }
        }

        const handleAiProposalUpdate = (e) => {
            const detail = e?.detail
            if (detail?.items && detail.items.length > 0) {
                if (detail.actionType === 'create_cycle') {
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
    }, [isLoading, user, currentPage, searchTerm, sortBy, sortOrder, limit])

    const fetchAcademicYears = async () => {
        try {
            setLoading(true)

            const params = {
                page: currentPage,
                limit: limit,
                sortBy,
                sortOrder,
            }
            if (searchTerm) {
                params.search = searchTerm
            }

            const response = await apiMethods.academicYears.getAll(params)
            const result = response.data

            const data = result.data || result
            const rawYears = data.academicYears || data.items || []

            // Bổ sung đầy đủ thông tin chuyên đề và giai đoạn con cho từng chu kỳ (chạy song song)
            const enrichedYears = await Promise.all(
                rawYears.map(async (year) => {
                    const yearId = String(year._id || year.id || '')
                    if (!yearId) return year

                    let yearPrograms = Array.isArray(year.programs) && year.programs.length > 0 ? year.programs : null
                    let yearSubCycles = Array.isArray(year.subCycles) && year.subCycles.length > 0 ? year.subCycles : null

                    const promises = []

                    if (!yearPrograms) {
                        promises.push(
                            apiMethods.programCycles.getAll(undefined, { 'x-academic-year': yearId })
                                .then((res) => {
                                    const cycles = res?.data?.data || []
                                    yearPrograms = cycles
                                        .map((c) => {
                                            const p = c?.programId
                                            if (!p) return null
                                            if (typeof p === 'object') {
                                                return {
                                                    _id: String(p._id || p.id || ''),
                                                    code: p.code || '',
                                                    name: p.name || ''
                                                }
                                            }
                                            return { _id: String(p), code: '', name: '' }
                                        })
                                        .filter(Boolean)
                                })
                                .catch(() => {
                                    yearPrograms = []
                                })
                        )
                    }

                    if (!yearSubCycles) {
                        promises.push(
                            apiMethods.academicYearSubCycles.getAll(undefined, { 'x-academic-year': yearId })
                                .then((res) => {
                                    yearSubCycles = res?.data?.data || []
                                })
                                .catch(() => {
                                    yearSubCycles = []
                                })
                        )
                    }

                    if (promises.length > 0) {
                        await Promise.all(promises)
                    }

                    return {
                        ...year,
                        programs: yearPrograms || [],
                        subCycles: yearSubCycles || []
                    }
                })
            )

            setAcademicYears(enrichedYears)
            setPagination(data.pagination || {})

        } catch (err) {
            const message = err.response?.data?.message || 'Không thể tải danh sách chu kỳ'
            toast.error(message)
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = (e) => {
        setSearchTerm(e.target.value)
        setCurrentPage(1)
    }

    const openViewModal = (year) => {
        setActiveYear(year)
        setViewModalOpen(true)
    }

    const openEditModal = (year) => {
        setActiveYear(year)
        setEditModalOpen(true)
    }

    const openConfigureModal = (year) => {
        setConfigureYear(year)
        setConfigureModalOpen(true)
    }

    const handleViewSubCycle = (subCycle, year) => {
        setSubCycleModalState({
            open: true,
            mode: 'view',
            subCycle,
            academicYear: year
        })
    }

    const handleEditSubCycle = (subCycle, year) => {
        setSubCycleModalState({
            open: true,
            mode: 'edit',
            subCycle,
            academicYear: year
        })
    }

    const handleDeleteSubCycle = (subCycle, year) => {
        setDeleteSubCycleTarget({ subCycle, year })
    }

    const confirmDeleteSubCycle = async () => {
        if (!deleteSubCycleTarget) return
        const { subCycle, year } = deleteSubCycleTarget
        const yearId = year?._id || year?.id
        const scId = subCycle?._id || subCycle?.id

        try {
            setDeletingSubCycle(true)
            const headers = yearId ? { 'x-academic-year': String(yearId) } : undefined
            await apiMethods.academicYearSubCycles.delete(scId, headers)
            toast.success('Xóa Giai đoạn thành công')
            setDeleteSubCycleTarget(null)
            await fetchAcademicYears()
            await refreshAcademicYearContext()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Không thể xóa Giai đoạn')
        } finally {
            setDeletingSubCycle(false)
        }
    }

    const handleUpdateYear = async (payload) => {
        if (!activeYear?._id) return
        const yearId = String(activeYear._id)
        const yearHeaders = { 'x-academic-year': yearId }

        try {
            setSavingEdit(true)

            // 1. Cập nhật thông tin cơ bản chu kỳ
            await apiMethods.academicYears.update(yearId, payload)

            // 2. Đồng bộ Chuyên đề áp dụng (ProgramCycle)
            const targetProgramIds = Array.isArray(payload.selectedProgramIds)
                ? payload.selectedProgramIds.map(String).filter(Boolean)
                : []

            try {
                const existingCyclesRes = await apiMethods.programCycles.getAll(undefined, yearHeaders)
                const existingCycles = existingCyclesRes?.data?.data || []

                const existingProgMap = new Map() // progId -> cycleId
                existingCycles.forEach((c) => {
                    const p = c?.programId
                    const pid = String(typeof p === 'object' ? (p?._id || p?.id || '') : p || '')
                    if (pid) existingProgMap.set(pid, String(c._id || c.id))
                })

                // Xóa các chuyên đề đã bỏ chọn
                for (const [progId, cycleId] of existingProgMap.entries()) {
                    if (!targetProgramIds.includes(progId)) {
                        await apiMethods.programCycles.delete(cycleId, yearHeaders).catch(() => {})
                    }
                }

                // Gắn các chuyên đề mới chọn
                const toAdd = targetProgramIds.filter((pid) => !existingProgMap.has(pid))
                if (toAdd.length > 0) {
                    await apiMethods.programCycles.createBulk({ programIds: toAdd, status: 'active' }, yearHeaders)
                }
            } catch (progErr) {
                console.error('Lỗi khi đồng bộ chuyên đề cho chu kỳ:', progErr)
            }

            // 3. Đồng bộ Giai đoạn đánh giá (AcademicYearSubCycle)
            const targetSubCycles = Array.isArray(payload.subCycles) ? payload.subCycles : []
            try {
                const existingSubCyclesRes = await apiMethods.academicYearSubCycles.getAll(undefined, yearHeaders)
                const existingSubCycles = existingSubCyclesRes?.data?.data || []
                const targetIds = new Set(targetSubCycles.map((sc) => String(sc._id || '')).filter(Boolean))

                // Xóa các giai đoạn đã bị gỡ
                for (const sc of existingSubCycles) {
                    const scId = String(sc._id || sc.id || '')
                    if (scId && !targetIds.has(scId)) {
                        await apiMethods.academicYearSubCycles.delete(scId, yearHeaders).catch(() => {})
                    }
                }

                // Cập nhật hoặc tạo mới từng giai đoạn
                for (const sc of targetSubCycles) {
                    const scData = {
                        name: String(sc.name || '').trim(),
                        startDate: sc.startDate || undefined,
                        endDate: sc.endDate || undefined,
                        status: sc.status || 'active',
                        order: typeof sc.order === 'number' ? sc.order : 1,
                        isCurrent: !!sc.isCurrent
                    }
                    if (sc._id) {
                        await apiMethods.academicYearSubCycles.update(sc._id, scData, yearHeaders).catch(() => {})
                    } else {
                        await apiMethods.academicYearSubCycles.create(scData, yearHeaders).catch(() => {})
                    }
                }
            } catch (scErr) {
                console.error('Lỗi khi đồng bộ giai đoạn cho chu kỳ:', scErr)
            }

            // 4. Đồng bộ Giai đoạn sang ProgramSubCycle cho tất cả chuyên đề đang gắn
            try {
                const currentCyclesRes = await apiMethods.programCycles.getAll(undefined, yearHeaders)
                const currentCycles = currentCyclesRes?.data?.data || []

                for (const c of currentCycles) {
                    const progCycleId = c?._id || c?.id
                    const progId = String(typeof c?.programId === 'object' ? (c?.programId?._id || c?.programId?.id || '') : c?.programId || '')
                    if (!progCycleId || !progId) continue

                    const pscRes = await apiMethods.programSubCycles.getAll({
                        academicYearId: yearId,
                        programId: progId
                    }, yearHeaders).catch(() => ({ data: { data: [] } }))
                    const existingPsc = pscRes?.data?.data || []
                    const existingPscMap = new Map() // name.toLowerCase() -> psc
                    existingPsc.forEach((p) => existingPscMap.set(String(p.name || '').trim().toLowerCase(), p))

                    const targetNames = new Set(targetSubCycles.map((sc) => String(sc.name || '').trim().toLowerCase()))

                    // Xóa ProgramSubCycle đã bị gỡ
                    for (const psc of existingPsc) {
                        if (!targetNames.has(String(psc.name || '').trim().toLowerCase())) {
                            await apiMethods.programSubCycles.delete(psc._id, yearHeaders).catch(() => {})
                        }
                    }

                    // Thêm hoặc cập nhật ProgramSubCycle
                    for (const sc of targetSubCycles) {
                        const key = String(sc.name || '').trim().toLowerCase()
                        const scData = {
                            name: String(sc.name || '').trim(),
                            startDate: sc.startDate || undefined,
                            endDate: sc.endDate || undefined,
                            status: sc.status || 'active',
                            order: typeof sc.order === 'number' ? sc.order : 1,
                            isCurrent: !!sc.isCurrent
                        }
                        if (existingPscMap.has(key)) {
                            const match = existingPscMap.get(key)
                            await apiMethods.programSubCycles.update(match._id, scData, yearHeaders).catch(() => {})
                        } else {
                            await apiMethods.programSubCycles.create({
                                programCycleId: progCycleId,
                                ...scData
                            }, yearHeaders).catch(() => {})
                        }
                    }
                }
            } catch (pscSyncErr) {
                console.error('Lỗi khi đồng bộ ProgramSubCycle:', pscSyncErr)
            }

            toast.success('Cập nhật chu kỳ và lưu chuyên đề, giai đoạn thành công')
            setEditModalOpen(false)
            setActiveYear(null)
            await fetchAcademicYears()
            // Refresh the academic year context so the header updates
            await refreshAcademicYearContext()
        } catch (err) {
            const message = err.response?.data?.message || 'Có lỗi xảy ra khi cập nhật chu kỳ'
            toast.error(message)
        } finally {
            setSavingEdit(false)
        }
    }

    const handleDelete = async () => {
        if (!selectedYear) return

        if (!canDeleteAcademicYear(selectedYear)) {
            toast.error('Chỉ có thể xóa chu kỳ ở trạng thái Nháp và không phải chu kỳ hiện tại')
            return
        }

        try {
            const response = await fetch(`/api/academic-years/${selectedYear._id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            })

            if (response.ok) {
                await fetchAcademicYears()
                setShowDeleteModal(false)
                setSelectedYear(null)
                toast.success('Xóa chu kỳ thành công')
            } else {
                const error = await response.json()
                toast.error(error.message || 'Có lỗi xảy ra')
            }
        } catch (err) {
            toast.error('Có lỗi xảy ra khi xóa chu kỳ')
        }
    }

    const handleBulkDelete = async () => {
        const deletableYears = academicYears.filter(y =>
            selectedItems.includes(y._id) && canDeleteAcademicYear(y)
        )

        if (deletableYears.length === 0) {
            toast.error('Không có chu kỳ nào đủ điều kiện để xóa (chỉ xóa được chu kỳ Nháp và không phải chu kỳ hiện tại)')
            return
        }

        const confirmed = await confirmModal({
            title: 'Xóa nhiều chu kỳ',
            message: `Bạn có chắc chắn muốn xóa ${deletableYears.length} chu kỳ đủ điều kiện? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa chu kỳ',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await Promise.all(deletableYears.map(year =>
                fetch(`/api/academic-years/${year._id}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                })
            ))
            toast.success(`Đã xóa ${deletableYears.length} chu kỳ`)
            setSelectedItems([])
            fetchAcademicYears()
        } catch (error) {
            toast.error('Có lỗi xảy ra khi xóa chu kỳ')
        }
    }

    const toggleSelectItem = (id) => {
        setSelectedItems(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        )
    }

    const toggleSelectAll = () => {
        if (selectedItems.length === academicYears.length) {
            setSelectedItems([])
        } else {
            setSelectedItems(academicYears.map(y => y._id))
        }
    }

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('vi-VN')
    }

    const STATUS_STYLES = {
        draft: {
            label: 'Nháp',
            className: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-200 dark:border-yellow-500/30'
        },
        active: {
            label: 'Đang hoạt động',
            className: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-500/10 dark:text-green-200 dark:border-green-500/30'
        },
        completed: {
            label: 'Đã hoàn thành',
            className: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/10 dark:text-blue-200 dark:border-blue-500/30'
        },
        archived: {
            label: 'Đã lưu trữ',
            className: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/5 dark:text-slate-200 dark:border-white/40'
        }
    }

    const handleSetCurrentYear = async (year) => {
        if (!year?._id) return
        if (year.isCurrent) return
        try {
            await apiMethods.academicYears.setCurrent(year._id)
            toast.success('Đã thiết lập chu kỳ hiện tại')
            await fetchAcademicYears()
            await refreshAcademicYearContext()
        } catch (err) {
            const message = err.response?.data?.message || 'Không thể thiết lập chu kỳ hiện tại'
            toast.error(message)
        }
    }

    const toggleExpandYear = (yearId) => {
        setCollapsedYearIds(prev => {
            const next = new Set(prev)
            if (next.has(yearId)) {
                next.delete(yearId)
            } else {
                next.add(yearId)
            }
            return next
        })
    }

    const handleSetCurrentSubCycle = async (year, subCycle) => {
        if (!subCycle?._id) return
        if (subCycle.isCurrent) return
        try {
            setSettingSubCycleId(subCycle._id)
            await apiMethods.academicYearSubCycles.update(
                subCycle._id,
                { isCurrent: true },
                { 'x-academic-year': String(year._id) }
            )
            toast.success(`Đã kích hoạt "${subCycle.name}" làm giai đoạn chính`)
            await fetchAcademicYears()
            await refreshAcademicYearContext()
        } catch (err) {
            const message = err.response?.data?.message || 'Không thể thiết lập giai đoạn chính'
            toast.error(message)
        } finally {
            setSettingSubCycleId(null)
        }
    }

    // Component Phân trang tái sử dụng
    const PaginationContent = () => {
        const hasNextPage = pagination.hasNext || false
        const hasPrevPage = pagination.hasPrev || false
        const totalPages = pagination.pages || 1
        
        return (
            <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <select
                            value={limit}
                            onChange={(e) => {
                                setLimit(Number(e.target.value))
                                setCurrentPage(1)
                            }}
                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                        >
                            <option value="5">5</option>
                            <option value="10">10</option>
                            <option value="20">20</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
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
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang đầu"
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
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
                                onClick={() => typeof page === 'number' && setCurrentPage(page)}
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
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                        title="Trang sau"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => setCurrentPage(totalPages)}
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

    if (isLoading) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center py-20">
                    <Loading size="md" message="Đang tải dữ liệu năm học" />
                </div>
            </Layout>
        )
    }

    if (!user) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                <PageHeader
                    title="Quản lý chu kỳ"
                    icon={Calendar}
                    actions={
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Tạo chu kỳ mới"
                            onClick={() => setCreateModalOpen(true)}
                        />
                    }
                />

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40">
                    <div className="p-6">
                        <div className="flex flex-col md:flex-row gap-4 justify-between">
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm chu kỳ..."
                                        value={searchTerm}
                                        onChange={handleSearch}
                                        className="w-full pl-10 pr-4 py-2 border-2 border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                    />
                                </div>

                                <div>
                                    <CustomSelect
                                        value={`${sortBy}-${sortOrder}`}
                                        onChange={(nextValue) => {
                                            const [field, order] = String(nextValue || '').split('-')
                                            if (!field || !order) return
                                            setSortBy(field)
                                            setSortOrder(order)
                                        }}
                                        placeholder="Sắp xếp"
                                        options={[
                                            { value: 'createdAt-desc', label: 'Mới nhất' },
                                            { value: 'createdAt-asc', label: 'Cũ nhất' },
                                            { value: 'name-asc', label: 'Tên A-Z' },
                                            { value: 'name-desc', label: 'Tên Z-A' },
                                            { value: 'startYear-desc', label: 'Năm bắt đầu (mới)' },
                                            { value: 'startYear-asc', label: 'Năm bắt đầu (cũ)' },
                                        ]}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[50px] shrink-0">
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
                </div>

                {/* Bảng Đề xuất từ Trợ lý AI trên trang chính */}
                {aiProposal && (
                    <AiProposalBanner
                        proposal={aiProposal}
                        onApproveSuccess={() => {
                            setAiProposal(null)
                            fetchAcademicYears()
                        }}
                        onDiscard={() => {
                            setAiProposal(null)
                        }}
                    />
                )}

                {selectedItems.length > 0 && (
                    <div className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900 border-2 border-blue-200 dark:border-white/40 rounded-xl p-4 shadow-md">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-blue-900 dark:text-slate-200 font-semibold">
                                Đã chọn <strong className="text-lg text-blue-600">{selectedItems.length}</strong> chu kỳ
                            </span>
                            <div className="flex space-x-2">
                                <button
                                    onClick={canManageYears ? handleBulkDelete : undefined}
                                    disabled={!canManageYears}
                                    className={`inline-flex items-center px-5 py-2.5 text-sm rounded-xl font-semibold transition-all ${
                                        canManageYears
                                            ? 'bg-red-600 text-white hover:bg-red-700 shadow-md hover:shadow-lg'
                                            : 'bg-red-100 text-red-400 cursor-not-allowed'
                                    }`}
                                >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Xóa
                                </button>
                                <button
                                    onClick={() => setSelectedItems([])}
                                    className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-950 text-gray-700 dark:text-slate-200 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 border-2 border-gray-300 dark:border-white/40 font-semibold transition-all shadow-md"
                                >
                                    <X className="h-4 w-4 mr-2" />
                                    Hủy chọn
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-white/40 shadow-lg">
                        <div className="text-center">
                            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mx-auto mb-4" />
                            <p className="text-gray-600 dark:text-slate-400 font-medium">Đang tải dữ liệu...</p>
                        </div>
                    </div>
                ) : academicYears.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                        <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Calendar className="w-10 h-10 text-blue-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">Chưa có chu kỳ nào</h3>
                        <p className="text-gray-500 dark:text-slate-400 mb-6">Bắt đầu bằng cách tạo chu kỳ đầu tiên</p>
                        <button
                            onClick={() => setCreateModalOpen(true)}
                            className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
                        >
                            <Plus className="w-5 h-5" />
                            <span>Tạo chu kỳ mới</span>
                        </button>
                    </div>
                ) : (
                    <>
                        {viewMode === 'list' ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse">
                                        <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900 border-b-2 border-blue-200 dark:border-slate-800">
                                        <tr>
                                            <th className="px-3 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 w-14">STT</th>
                                            <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 min-w-[200px]">Chu kỳ Đánh giá</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 min-w-[170px]">Chuyên đề</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 whitespace-nowrap min-w-[100px]">Năm</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 whitespace-nowrap min-w-[110px]">Ngày bắt đầu</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 whitespace-nowrap min-w-[110px]">Ngày kết thúc</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 whitespace-nowrap min-w-[130px]">Đang sử dụng</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-blue-200 dark:border-slate-800 whitespace-nowrap min-w-[130px]">Trạng thái</th>
                                            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap min-w-[160px]">Thao tác</th>
                                        </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                                        {academicYears.map((year, index) => {
                                            const canDelete = canDeleteAcademicYear(year)
                                            const subCycles = Array.isArray(year.subCycles) ? year.subCycles : []
                                            const isCollapsed = collapsedYearIds.has(year._id)

                                            return (
                                            <React.Fragment key={year._id}>
                                            <tr
                                                className={`transition-all ${
                                                    year.isCurrent
                                                        ? 'bg-sky-50/60 dark:bg-sky-950/20'
                                                        : 'hover:bg-gray-50/80 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                {/* Cột 1: STT */}
                                                <td className="px-3 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    <span className="text-sm font-semibold text-gray-700 dark:text-slate-300">
                                                        {((currentPage - 1) * limit) + index + 1}
                                                    </span>
                                                </td>

                                                {/* Cột 2: Chu kỳ Đánh giá */}
                                                <td className="px-5 py-4 border-r border-gray-200 dark:border-slate-800">
                                                    <div className="flex flex-col items-start min-w-[180px]">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span
                                                                onClick={() => openViewModal(year)}
                                                                className="text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer transition-colors"
                                                            >
                                                                {year.name}
                                                            </span>
                                                            {subCycles.length > 0 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleExpandYear(year._id)}
                                                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                                                                    title={isCollapsed ? "Mở rộng xem các giai đoạn" : "Thu gọn các giai đoạn"}
                                                                >
                                                                    <Layers className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                                                                    <span>{subCycles.length} giai đoạn</span>
                                                                    {isCollapsed ? (
                                                                        <ChevronDown className="w-3 h-3 text-slate-400" />
                                                                    ) : (
                                                                        <ChevronUp className="w-3 h-3 text-slate-400" />
                                                                    )}
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="mt-1">
                                                            <span className="px-2 py-0.5 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-xs font-semibold rounded-md border border-sky-200 dark:border-sky-800">
                                                                {year.code}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Cột 3: Chuyên đề (hiện vài cái ngắn gọn) */}
                                                <td className="px-4 py-4 border-r border-gray-200 dark:border-slate-800">
                                                    <div className="flex flex-wrap items-center gap-1.5 min-w-[150px]">
                                                        {(() => {
                                                            const programs = Array.isArray(year?.programs) ? year.programs : [];
                                                            if (programs.length === 0) {
                                                                return <span className="text-xs text-slate-400 dark:text-slate-500 italic">---</span>;
                                                            }
                                                            const displayPrograms = programs.slice(0, 2);
                                                            const remainingCount = programs.length - 2;
                                                            const remainingTooltip = programs.slice(2).map(p => `${p?.code ? p.code + ' - ' : ''}${p?.name || ''}`.trim()).filter(Boolean).join('\n');
                                                            return (
                                                                <>
                                                                    {displayPrograms.map((p) => {
                                                                        const label = p?.code || p?.name || 'Chuyên đề';
                                                                        const fullTitle = `${p?.code ? p.code + ' - ' : ''}${p?.name || ''}`.trim();
                                                                        return (
                                                                            <span
                                                                                key={p?._id || p?.id || label}
                                                                                className="inline-flex items-center px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 max-w-[130px] truncate"
                                                                                title={fullTitle}
                                                                            >
                                                                                {label}
                                                                            </span>
                                                                        );
                                                                    })}
                                                                    {remainingCount > 0 && (
                                                                        <span
                                                                            className="inline-flex items-center px-1.5 py-0.5 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 text-xs font-bold rounded-md border border-sky-200 dark:border-sky-800 cursor-help"
                                                                            title={remainingTooltip}
                                                                        >
                                                                            +{remainingCount}
                                                                        </span>
                                                                    )}
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                </td>

                                                {/* Cột 4: Năm */}
                                                <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    <span className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                                        {year.startYear} - {year.endYear}
                                                    </span>
                                                </td>

                                                {/* Cột 5: Ngày bắt đầu */}
                                                <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    <span className="text-xs sm:text-sm text-gray-700 dark:text-slate-300 font-medium">
                                                        {formatDate(year.startDate)}
                                                    </span>
                                                </td>

                                                {/* Cột 6: Ngày kết thúc */}
                                                <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    <span className="text-xs sm:text-sm text-gray-700 dark:text-slate-300 font-medium">
                                                        {formatDate(year.endDate)}
                                                    </span>
                                                </td>

                                                {/* Cột 7: Đang sử dụng (tick trạng thái kích hoạt) */}
                                                <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    {year.isCurrent ? (
                                                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border-2 border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-600 shadow-xs" title="Chu kỳ đang được kích hoạt sử dụng trong toàn hệ thống">
                                                            <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600 dark:text-emerald-400" />
                                                            <span>Đang dùng</span>
                                                        </div>
                                                    ) : canManageYears ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSetCurrentYear(year)}
                                                            title="Bấm để chọn chu kỳ này làm chu kỳ đang sử dụng"
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-slate-400 hover:text-sky-600 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 border border-dashed border-slate-300 dark:border-slate-700 transition-all cursor-pointer group"
                                                        >
                                                            <CheckSquare className="w-3.5 h-3.5 text-slate-300 group-hover:text-sky-500" />
                                                            <span className="group-hover:text-sky-600">Chọn dùng</span>
                                                        </button>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 text-sm">—</span>
                                                    )}
                                                </td>

                                                {/* Cột 8: Trạng thái */}
                                                <td className="px-4 py-4 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                    {(() => {
                                                        const cfg = STATUS_STYLES[year.status] || STATUS_STYLES.draft
                                                        return (
                                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${cfg.className}`}>
                                                                {cfg.label}
                                                            </span>
                                                        )
                                                    })()}
                                                </td>

                                                {/* Cột 9: Thao tác (Xem, Sửa, Cấu hình chu kỳ, Xóa) */}
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {/* 1. Xem */}
                                                        <ActionButton
                                                            icon={Eye}
                                                            variant="view"
                                                            size="sm"
                                                            onClick={() => openViewModal(year)}
                                                            title="Xem chi tiết"
                                                        />

                                                        {/* 2. Sửa */}
                                                        <ActionButton
                                                            icon={Edit3}
                                                            variant="edit"
                                                            size="sm"
                                                            disabled={!canManageYears}
                                                            title={!canManageYears ? 'Cần quyền manager trở lên' : 'Chỉnh sửa'}
                                                            onClick={canManageYears ? () => openEditModal(year) : undefined}
                                                        />

                                                        {/* 3. Cấu hình chu kỳ */}
                                                        <ActionButton
                                                            icon={BookOpen}
                                                            variant="primary"
                                                            size="sm"
                                                            disabled={!canManageProgramCycles}
                                                            onClick={canManageProgramCycles ? () => openConfigureModal(year) : undefined}
                                                            title={canManageProgramCycles ? 'Cấu hình chu kỳ' : 'Cần quyền manager trở lên'}
                                                        />

                                                        {/* 4. Xóa */}
                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            disabled={!canManageYears || !canDelete}
                                                            title={
                                                                !canManageYears
                                                                    ? 'Chỉ admin mới được xóa Chu kỳ Đánh giá'
                                                                    : canDelete
                                                                        ? 'Xóa Chu kỳ Đánh giá'
                                                                        : 'Chỉ xóa được chu kỳ Nháp và không phải chu kỳ hiện tại'
                                                            }
                                                            onClick={
                                                                canManageYears && canDelete
                                                                    ? () => {
                                                                          setSelectedYear(year)
                                                                          setShowDeleteModal(true)
                                                                      }
                                                                    : undefined
                                                            }
                                                        />
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Dòng các giai đoạn tương ứng với các cột */}
                                            {!isCollapsed && subCycles.map((sc, scIdx) => (
                                                <tr
                                                    key={sc._id || `sc-${scIdx}`}
                                                    className={`transition-colors border-t border-dashed border-slate-200/90 dark:border-slate-800/90 ${
                                                        sc.isCurrent
                                                            ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                                                            : 'bg-slate-50/60 hover:bg-slate-100/60 dark:bg-slate-900/40 dark:hover:bg-slate-800/40'
                                                    }`}
                                                >
                                                    {/* Cột 1: STT phụ */}
                                                    <td className="px-3 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono">
                                                            {((currentPage - 1) * limit) + index + 1}.{scIdx + 1}
                                                        </span>
                                                    </td>

                                                    {/* Cột 2: Giai đoạn (tên, thứ tự) */}
                                                    <td className="px-5 py-3 border-r border-gray-200 dark:border-slate-800">
                                                        <div className="flex items-center pl-4 gap-2">
                                                            <CornerDownRight className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0" />
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 shrink-0">
                                                                GĐ {sc.order || scIdx + 1}
                                                            </span>
                                                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate" title={sc.name}>
                                                                {sc.name}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    {/* Cột 3: Chuyên đề (để trống ở dòng giai đoạn) */}
                                                    <td className="px-4 py-3 border-r border-gray-200 dark:border-slate-800"></td>

                                                    {/* Cột 4: Năm (để trống ở dòng giai đoạn) */}
                                                    <td className="px-4 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap"></td>

                                                    {/* Cột 5: Ngày bắt đầu */}
                                                    <td className="px-4 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                        <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                                                            {sc.startDate ? formatDate(sc.startDate) : '—'}
                                                        </span>
                                                    </td>

                                                    {/* Cột 6: Ngày kết thúc */}
                                                    <td className="px-4 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                        <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                                                            {sc.endDate ? formatDate(sc.endDate) : '—'}
                                                        </span>
                                                    </td>

                                                    {/* Cột 7: Đang sử dụng (nút chọn giai đoạn sử dụng chính) */}
                                                    <td className="px-4 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                        {sc.isCurrent ? (
                                                            <div
                                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border-2 border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-600 shadow-xs"
                                                                title="Giai đoạn đang được chọn sử dụng chính cho chu kỳ này"
                                                            >
                                                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600 dark:text-emerald-400" />
                                                                <span>Giai đoạn chính</span>
                                                            </div>
                                                        ) : canManageYears ? (
                                                            <button
                                                                type="button"
                                                                disabled={settingSubCycleId === sc._id}
                                                                onClick={() => handleSetCurrentSubCycle(year, sc)}
                                                                title="Bấm để chọn giai đoạn này làm giai đoạn chính"
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-slate-500 hover:text-sky-700 hover:border-sky-400 hover:bg-sky-50 dark:text-slate-400 dark:hover:text-sky-300 dark:hover:bg-sky-950/40 border border-dashed border-slate-300 dark:border-slate-700 transition-all cursor-pointer group disabled:opacity-50"
                                                            >
                                                                {settingSubCycleId === sc._id ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                                                                ) : (
                                                                    <CheckSquare className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600" />
                                                                )}
                                                                <span className="group-hover:text-sky-700">Chọn dùng</span>
                                                            </button>
                                                        ) : (
                                                            <span className="text-slate-300 dark:text-slate-600 text-xs">—</span>
                                                        )}
                                                    </td>

                                                    {/* Cột 8: Trạng thái */}
                                                    <td className="px-4 py-3 text-center border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                                                        {(() => {
                                                            const cfg = STATUS_STYLES[sc.status] || STATUS_STYLES.draft
                                                            return (
                                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.className}`}>
                                                                    {cfg.label}
                                                                </span>
                                                            )
                                                        })()}
                                                    </td>

                                                    {/* Cột 9: Thao tác cho giai đoạn */}
                                                    <td className="px-4 py-3 whitespace-nowrap text-center">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            {/* 1. Xem */}
                                                            <ActionButton
                                                                icon={Eye}
                                                                variant="view"
                                                                size="sm"
                                                                onClick={() => handleViewSubCycle(sc, year)}
                                                                title="Xem chi tiết giai đoạn"
                                                            />

                                                            {/* 2. Sửa */}
                                                            <ActionButton
                                                                icon={Edit3}
                                                                variant="edit"
                                                                size="sm"
                                                                disabled={!canManageYears}
                                                                onClick={canManageYears ? () => handleEditSubCycle(sc, year) : undefined}
                                                                title={canManageYears ? 'Chỉnh sửa giai đoạn' : 'Chỉ admin mới được chỉnh sửa'}
                                                            />

                                                            {/* 3. Cấu hình */}
                                                            <ActionButton
                                                                icon={BookOpen}
                                                                variant="primary"
                                                                size="sm"
                                                                disabled={!canManageProgramCycles}
                                                                onClick={canManageProgramCycles ? () => openConfigureModal(year) : undefined}
                                                                title={canManageProgramCycles ? 'Cấu hình chuyên đề & giai đoạn' : 'Cần quyền manager trở lên'}
                                                            />

                                                            {/* 4. Xóa */}
                                                            {(() => {
                                                                const isSubCycleCurrent = !!sc.isCurrent
                                                                const isYearCurrent = !!year.isCurrent
                                                                const canDeleteSc = canManageYears && !isSubCycleCurrent && !isYearCurrent

                                                                let deleteTitle = 'Xóa Giai đoạn'
                                                                if (!canManageYears) {
                                                                    deleteTitle = 'Chỉ admin mới có quyền xóa Giai đoạn'
                                                                } else if (isSubCycleCurrent) {
                                                                    deleteTitle = 'Không thể xóa Giai đoạn chính đang sử dụng'
                                                                } else if (isYearCurrent) {
                                                                    deleteTitle = 'Không thể xóa Giai đoạn thuộc Chu kỳ chính đang sử dụng'
                                                                }

                                                                return (
                                                                    <ActionButton
                                                                        icon={Trash2}
                                                                        variant="delete"
                                                                        size="sm"
                                                                        disabled={!canDeleteSc}
                                                                        onClick={canDeleteSc ? () => handleDeleteSubCycle(sc, year) : undefined}
                                                                        title={deleteTitle}
                                                                    />
                                                                )
                                                            })()}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            </React.Fragment>
                                        )})}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationContent />
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                                    {academicYears.map((year) => {
                                        const canDelete = canDeleteAcademicYear(year)
                                        return (
                                        <div
                                            key={year._id}
                                            className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col relative ${
                                                year.isCurrent ? 'border-blue-300 ring-1 ring-blue-200 dark:border-blue-500/40 dark:ring-0' : 'border-gray-100 dark:border-white/40'
                                            }`}
                                        >
                                            {year.isCurrent && (
                                                <div className="absolute top-0 right-0 bg-gradient-to-bl from-blue-600 to-blue-500 text-white text-xs font-bold px-3 py-1 rounded-bl-xl rounded-tr-xl shadow-sm z-10">
                                                    Chu kỳ Đánh giá hiện tại
                                                </div>
                                            )}

                                            <div className={`p-6 flex-1 rounded-t-2xl ${year.isCurrent ? 'bg-blue-50/30 dark:bg-blue-500/10' : ''}`}>
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className={`p-3 rounded-xl ${year.isCurrent ? 'bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-200' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-slate-300'}`}>
                                                        <Calendar className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 line-clamp-1" title={year.name}>
                                                            {year.name}
                                                        </h3>
                                                        <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-200 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded border border-blue-200 dark:border-white/40">
                                                            {year.code}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/40">
                                                        <div className="text-xs text-gray-500 dark:text-slate-400">Thời gian</div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                                            {year.startYear} - {year.endYear}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div className="p-2 bg-white dark:bg-slate-950 rounded-lg border border-gray-100 dark:border-white/40">
                                                            <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Bắt đầu</div>
                                                            <div className="text-sm font-medium text-gray-900 dark:text-slate-100 flex items-center">
                                                                <Clock className="w-3 h-3 mr-1 text-green-500" />
                                                                {formatDate(year.startDate)}
                                                            </div>
                                                        </div>
                                                        <div className="p-2 bg-white dark:bg-slate-950 rounded-lg border border-gray-100 dark:border-white/40">
                                                            <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Kết thúc</div>
                                                            <div className="text-sm font-medium text-gray-900 dark:text-slate-100 flex items-center">
                                                                <Clock className="w-3 h-3 mr-1 text-red-500" />
                                                                {formatDate(year.endDate)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between px-2 pt-1">
                                                        <span className="text-xs text-gray-500 dark:text-slate-400">Trạng thái</span>
                                                        {(() => {
                                                            const cfg = STATUS_STYLES[year.status] || STATUS_STYLES.draft
                                                            return (
                                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.className}`}>
                                                                    {cfg.label}
                                                                </span>
                                                            )
                                                        })()}
                                                    </div>

                                                    {Array.isArray(year.subCycles) && year.subCycles.length > 0 && (
                                                        <div className="pt-2 border-t border-gray-100 dark:border-white/10">
                                                            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                                                                <span className="flex items-center gap-1">
                                                                    <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                                                    Giai đoạn ({year.subCycles.length}):
                                                                </span>
                                                            </div>
                                                            <div className="space-y-1">
                                                                {year.subCycles.map((sc, scIdx) => (
                                                                    <div
                                                                        key={sc._id || scIdx}
                                                                        className={`flex items-center justify-between px-2.5 py-1 rounded-lg text-xs transition-colors ${
                                                                            sc.isCurrent
                                                                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 font-semibold'
                                                                                : 'bg-gray-50 text-slate-700 dark:bg-white/5 dark:text-slate-300'
                                                                        }`}
                                                                    >
                                                                        <span className="truncate pr-2 font-medium">{sc.name}</span>
                                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleViewSubCycle(sc, year)}
                                                                                title="Xem chi tiết giai đoạn"
                                                                                className="p-0.5 text-slate-400 hover:text-blue-600 transition-colors"
                                                                            >
                                                                                <Eye className="w-3.5 h-3.5" />
                                                                            </button>
                                                                            {canManageYears && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleEditSubCycle(sc, year)}
                                                                                    title="Chỉnh sửa giai đoạn"
                                                                                    className="p-0.5 text-slate-400 hover:text-sky-600 transition-colors"
                                                                                >
                                                                                    <Edit3 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            )}
                                                                            {sc.isCurrent ? (
                                                                                <span className="shrink-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                                                                                    <Check className="w-3 h-3 stroke-[3]" /> Chính
                                                                                </span>
                                                                            ) : canManageYears ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleSetCurrentSubCycle(year, sc)}
                                                                                    disabled={settingSubCycleId === sc._id}
                                                                                    className="shrink-0 text-[11px] text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
                                                                                >
                                                                                    Chọn dùng
                                                                                </button>
                                                                            ) : null}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="px-6 py-4 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedItems.includes(year._id)}
                                                            onChange={() => toggleSelectItem(year._id)}
                                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                                        />
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <ActionButton
                                                            icon={Eye}
                                                            variant="view"
                                                            size="sm"
                                                            onClick={() => openViewModal(year)}
                                                        />
                                                        <ActionButton
                                                            icon={CheckSquare}
                                                            variant="success"
                                                            size="sm"
                                                            disabled={!canManageYears || year.isCurrent}
                                                            title={
                                                                !canManageYears
                                                                    ? 'Cần quyền manager trở lên'
                                                                    : year.isCurrent
                                                                        ? 'Đang là chu kỳ hiện tại'
                                                                        : 'Đặt làm chu kỳ hiện tại'
                                                            }
                                                            onClick={canManageYears ? () => handleSetCurrentYear(year) : undefined}
                                                        />
                                                        <ActionButton
                                                            icon={Edit3}
                                                            variant="edit"
                                                            size="sm"
                                                            disabled={!canManageYears}
                                                            onClick={canManageYears ? () => openEditModal(year) : undefined}
                                                        />
                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            disabled={!canManageYears || !canDelete}
                                                            title={
                                                                !canManageYears
                                                                    ? 'Chỉ admin mới được xóa Chu kỳ Đánh giá'
                                                                    : canDelete
                                                                        ? 'Xóa Chu kỳ Đánh giá'
                                                                        : 'Chỉ xóa được năm Nháp và không phải năm hiện tại'
                                                            }
                                                            onClick={
                                                                canManageYears && canDelete
                                                                    ? () => {
                                                                          setSelectedYear(year)
                                                                          setShowDeleteModal(true)
                                                                      }
                                                                    : undefined
                                                            }
                                                        />
                                                        <ActionButton
                                                            icon={BookOpen}
                                                            variant="primary"
                                                            size="sm"
                                                            disabled={!canManageProgramCycles}
                                                            onClick={canManageProgramCycles ? () => openConfigureModal(year) : undefined}
                                                            title={canManageProgramCycles ? 'Cấu hình Chuyên đề trong Chu kỳ' : 'Cần quyền manager trở lên'}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )})}
                                </div>
                                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40 overflow-hidden mt-6">
                                    <PaginationContent />
                                </div>
                            </>
                        )}
                    </>
                )}

                {showDeleteModal && selectedYear && (
                    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                            <div className="flex items-start space-x-4 mb-6">
                                <div className="w-14 h-14 bg-red-100 dark:bg-red-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <Trash2 className="w-7 h-7 text-red-600" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">Xác nhận xóa Chu kỳ Đánh giá</h3>
                                    <p className="text-gray-600 dark:text-slate-300">
                                        Bạn có chắc chắn muốn xóa Chu kỳ Đánh giá <strong className="text-gray-900 dark:text-slate-100">{selectedYear.name}</strong>?
                                        Hành động này không thể hoàn tác.
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button
                                    onClick={() => {
                                        setShowDeleteModal(false)
                                        setSelectedYear(null)
                                    }}
                                    className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-semibold"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
                                >
                                    Xóa Chu kỳ Đánh giá
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <ViewAcademicYearModal
                    open={viewModalOpen}
                    year={activeYear}
                    onClose={() => {
                        setViewModalOpen(false)
                        setActiveYear(null)
                    }}
                />

                <EditAcademicYearModal
                    open={editModalOpen}
                    year={activeYear}
                    saving={savingEdit}
                    onClose={() => {
                        setEditModalOpen(false)
                        setActiveYear(null)
                    }}
                    onSubmit={handleUpdateYear}
                />

                <ConfigureProgramCyclesModal
                    open={configureModalOpen}
                    year={configureYear}
                    canEdit={canManageProgramCycles}
                    onClose={() => {
                        setConfigureModalOpen(false)
                        setConfigureYear(null)
                    }}
                />

                <CreateAcademicYearModal
                    open={createModalOpen}
                    onClose={() => setCreateModalOpen(false)}
                    onSuccess={() => {
                        fetchAcademicYears()
                        refreshAcademicYearContext()
                    }}
                />

                <SubCycleModal
                    open={subCycleModalState.open}
                    mode={subCycleModalState.mode}
                    subCycle={subCycleModalState.subCycle}
                    academicYear={subCycleModalState.academicYear}
                    onClose={() => setSubCycleModalState(prev => ({ ...prev, open: false }))}
                    onSuccess={() => {
                        fetchAcademicYears()
                        refreshAcademicYearContext()
                    }}
                />

                {deleteSubCycleTarget && (
                    <div className="fixed inset-0 bg-black bg-opacity-30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                            <div className="flex items-start space-x-4 mb-6">
                                <div className="w-14 h-14 bg-red-100 dark:bg-red-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <Trash2 className="w-7 h-7 text-red-600 dark:text-red-400" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">Xác nhận xóa Giai đoạn</h3>
                                    <p className="text-gray-600 dark:text-slate-300 text-sm">
                                        Bạn có chắc chắn muốn xóa Giai đoạn <strong className="text-gray-900 dark:text-slate-100 font-semibold">{deleteSubCycleTarget.subCycle.name}</strong> thuộc Chu kỳ <strong className="text-gray-900 dark:text-slate-100 font-semibold">{deleteSubCycleTarget.year.name}</strong> không?
                                    </p>
                                    <p className="text-red-500 text-xs mt-2 font-medium">Hành động này không thể hoàn tác.</p>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button
                                    type="button"
                                    disabled={deletingSubCycle}
                                    onClick={() => setDeleteSubCycleTarget(null)}
                                    className="px-6 py-2.5 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingSubCycle}
                                    onClick={confirmDeleteSubCycle}
                                    className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold text-sm disabled:opacity-50 flex items-center gap-2"
                                >
                                    {deletingSubCycle ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Đang xóa...</span>
                                        </>
                                    ) : (
                                        <span>Xác nhận xóa</span>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    )
}

export default AcademicYearsPage
