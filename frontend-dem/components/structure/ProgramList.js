import { useState, useEffect } from 'react'
import { BookOpen, Plus, Search, Download, Upload, Edit2, Trash2, RefreshCw, Filter, Calendar, Eye, LayoutGrid, List, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { formatDate } from '../../utils/helpers'
import ImportExcelModal from './ImportExcelModal'
import ProgramModal from './ProgramModal'
import { ActionButton } from '../ActionButtons'
import CustomSelect from '../common/CustomSelect'
import useAuth from '../../hooks/useAuth'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import AiProposalBanner from '../ai/AiProposalBanner'
import { confirmModal } from '../common/ConfirmModal'

let XLSX = null
const loadXLSX = async () => {
    if (!XLSX) {
        XLSX = await import('xlsx')
    }
    return XLSX
}

export default function ProgramList() {
    const [programs, setPrograms] = useState([])
    const [loading, setLoading] = useState(false)
    const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0, hasPrev: false, hasNext: false })
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [limit, setLimit] = useState(20)

    // Đề xuất dữ liệu từ Trợ lý AI trên trang Chuyên đề (chỉ nhận create_programs)
    const [aiProposal, setAiProposal] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const current = window.__demActiveAiProposal || (sessionStorage.getItem('dem_active_ai_proposal') ? JSON.parse(sessionStorage.getItem('dem_active_ai_proposal')) : null)
                if (current?.items?.length && (current.actionType === 'create_programs' || !current.actionType)) {
                    return current
                }
            } catch (e) {}
        }
        return null
    })

    const [showImportModal, setShowImportModal] = useState(false)
    const [showProgramModal, setShowProgramModal] = useState(false)
    const [selectedProgram, setSelectedProgram] = useState(null)
    const [viewMode, setViewMode] = useState('list') 
    const { user } = useAuth()
    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdminOrManager = userRoles.includes('admin') || userRoles.includes('manager')
    const isReporterOrEvaluatorOnly = !isAdminOrManager && (userRoles.includes('reporter') || userRoles.includes('evaluator'))

    useEffect(() => {
        loadPrograms()

        const handleDataRefresh = (e) => {
            if (!e?.detail || e.detail.type === 'programs') {
                loadPrograms()
            }
        }

        const handleAiProposalUpdate = (e) => {
            const detail = e?.detail
            if (detail?.items && detail.items.length > 0) {
                if (detail.actionType === 'create_programs' || !detail.actionType) {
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
    }, [pagination.current, search, status, limit])

    const loadPrograms = async () => {
        try {
            setLoading(true)
            const params = {
                page: pagination.current,
                limit: limit
            };

            if (search) params.search = search;
            if (status) params.status = status;

            const response = await apiMethods.programs.getAll(params);

            if (response.data.success) {
                const data = response.data.data
                const list = data.programs || []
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

                setPrograms(list)
                setPagination(newPagination)
            }

        } catch (error) {
            toast.error('Không thể tải danh sách Chuyên đề', { id: 'programs_load_error' })
        } finally {
            setLoading(false)
        }
    }

    const handleDownloadTemplate = async () => {
        try {
            const XLSXLib = await loadXLSX()
            const wb = XLSXLib.utils.book_new()
            const introAndTemplateData = [[''], ['HỆ THỐNG QUẢN LÝ ĐÁNH GIÁ CHẤT LƯỢNG'], ['FILE MẪU IMPORT Chuyên đề ĐÁNH GIÁ'], [''], ['Hướng dẫn sử dụng:'], ['1. Điền thông tin vào các cột bên dưới.'], ['2. Các cột có dấu (*) là BẮT BUỘC.'], [''],]
            const dataHeader = ['Mã Chuyên đề (*)', 'Tên Chuyên đề (*)', 'Ngày hiệu lực (YYYY-MM-DD)', 'Ngày hết hạn (YYYY-MM-DD)', 'Mục tiêu', 'Hướng dẫn']
            const sampleData = ['DGCL-DH-2025', 'Đánh giá chất lượng Chuyên đề đào tạo đại học năm 2025', '2025-01-01', '2026-01-01', 'Đảm bảo chất lượng đào tạo đáp ứng chuẩn đầu ra.', 'Tham khảo các quy định hiện hành về kiểm định chất lượng.']
            const fullData = [...introAndTemplateData, dataHeader, sampleData]
            const ws = XLSXLib.utils.aoa_to_sheet(fullData)
            ws['!cols'] = [{ wch: 25 }, { wch: 60 }, { wch: 25 }, { wch: 25 }, { wch: 50 }, { wch: 50 }]
            if (ws['A2']) ws['A2'].s = { font: { bold: true, sz: 16, color: { rgb: "1F4E78" } }, alignment: { horizontal: "center" } }
            if (ws['A3']) ws['A3'].s = { font: { bold: true, sz: 14, color: { rgb: "E26B0A" } }, alignment: { horizontal: "center" } }
            const headerRowIndex = 14
            const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "007FFF" } } }
            dataHeader.forEach((_, colIndex) => {
                const cellRef = XLSXLib.utils.encode_cell({ r: headerRowIndex, c: colIndex })
                if (ws[cellRef]) ws[cellRef].s = headerStyle
            })
            XLSXLib.utils.book_append_sheet(XLSXLib.utils.book_new(), ws, 'Du_lieu_chuong_trinh')
            XLSXLib.writeFile(XLSXLib.utils.book_new(), 'Mau_import_chuong_trinh.xlsx')
            toast.success('Đã tải file mẫu thành công')
        } catch (error) { toast.error('Có lỗi khi tạo file mẫu'); console.error(error) }
    }

    const handleExportExcel = async () => {
        try {
            const XLSXLib = await loadXLSX()
            const exportData = programs.map((program, index) => ({
                'STT': index + 1,
                'Mã Chuyên đề': program.code,
                'Tên Chuyên đề': program.name,
                'Trạng thái': getStatusLabel(program.status),
                'Ngày hiệu lực': program.effectiveDate ? formatDate(program.effectiveDate) : '',
                'Ngày hết hạn': program.expiryDate ? formatDate(program.expiryDate) : '',
                'Người tạo': program.createdBy?.fullName || ''
            }))

            const wb = XLSXLib.utils.book_new()
            const ws = XLSXLib.utils.json_to_sheet(exportData)
            ws['!cols'] = [{ wch: 5 }, { wch: 15 }, { wch: 50 }, { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 25 }]

            const customHeaderStyle = { fill: { fgColor: { rgb: "1F4E78" } }, font: { bold: true, color: { rgb: "FFFFFF" } }, alignment: { horizontal: "center", vertical: "center" } }
            const range = XLSXLib.utils.decode_range(ws['!ref'])
            for (let C = range.s.c; C <= range.e.c; ++C) { const address = XLSXLib.utils.encode_col(C) + "1"; if (!ws[address]) continue; ws[address].s = customHeaderStyle }
            XLSXLib.utils.book_append_sheet(wb, ws, 'Chuyên đề')
            XLSXLib.writeFile(wb, `Danh_sach_chuong_trinh_${Date.now()}.xlsx`)
            toast.success('Xuất file thành công')
        } catch (error) { toast.error('Có lỗi khi xuất file') }
    }

    const handleImport = async (file) => {
        try {
            const formData = new FormData()
            formData.append('file', file)
            const response = await apiMethods.programs.import?.(formData) || await apiMethods.programs.bulkImport?.(formData)
            if (response.data.success) { toast.success(`Import thành công ${response.data.data.success} Chuyên đề`); loadPrograms(); setShowImportModal(false) }
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Import thất bại'; const details = error.response?.data?.details
            if (details && Array.isArray(details)) { const errorList = details.map((err, idx) => `\n${idx + 1}. Dòng ${err.row}: ${err.message}`).join(''); toast.error(`${errorMsg}${errorList}`, { duration: 8000 }) } else { toast.error(errorMsg, { duration: 5000 }) }
        }
    }

    const handleDelete = async (id) => {
        const program = programs.find(p => p._id === id)
        if (program && program.status !== 'archived') {
            toast.error('Chuyên đề đang hoạt động, chỉ có thể xóa khi ở trạng thái Lưu trữ')
            return
        }
        if (program?.isInUse || program?.canDelete === false) {
            toast.error('Không thể xóa Chuyên đề đang được sử dụng (có tiêu chuẩn/minh chứng liên quan)')
            return
        }
        const progName = program?.name ? ` "${program.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa Chuyên đề',
            message: `Bạn có chắc chắn muốn xóa Chuyên đề${progName}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa Chuyên đề',
            type: 'danger'
        })
        if (!confirmed) return
        try { 
            await apiMethods.programs.delete(id)
            toast.success('Xóa thành công')
            loadPrograms() 
        } catch (error) { 
            toast.error(error.response?.data?.message || 'Xóa thất bại') 
        }
    }

    const handleViewDetail = (program) => { setSelectedProgram({ ...program, isViewMode: true }); setShowProgramModal(true) }
    const handleEdit = (program) => { setSelectedProgram(program); setShowProgramModal(true) }

    const getStatusLabel = (status) => {
        const statuses = { active: 'Hoạt động', archived: 'Lưu trữ' }
        return statuses[status] || (status === 'draft' || status === 'inactive' ? 'Hoạt động' : status)
    }

    const getStatusColor = (status) => {
        const colors = {
            active: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30',
            archived: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30'
        }
        return colors[status] || 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/10 dark:text-blue-400'
    }

    return (
        <div className="space-y-6">
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Quản lý Chuyên đề"
                icon={BookOpen}
                actions={!isReporterOrEvaluatorOnly && (
                    <>
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Thêm Chuyên đề"
                            onClick={() => {
                                setSelectedProgram(null)
                                setShowProgramModal(true)
                            }}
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

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                <div className="flex flex-col lg:flex-row gap-4 justify-between">
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
                            <input 
                                type="text" 
                                placeholder="Tìm kiếm Chuyên đề..." 
                                value={search} 
                                onChange={(e) => setSearch(e.target.value)} 
                                className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500" 
                            />
                        </div>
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
                    <div className="flex items-center gap-3">
                        <button onClick={loadPrograms} className="px-4 py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center gap-2 font-medium h-[46px]">
                            <RefreshCw size={18} /> Làm mới
                        </button>
                        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[46px] shrink-0">
                            <button onClick={() => setViewMode('list')} className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow text-blue-600 dark:text-slate-100' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`} title="Dạng danh sách">
                                <List className="w-5 h-5" />
                            </button>
                            <button onClick={() => setViewMode('grid')} className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow text-blue-600 dark:text-slate-100' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`} title="Dạng lưới">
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
                        loadPrograms()
                    }}
                    onDiscard={() => {
                        setAiProposal(null)
                    }}
                />
            )}

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                </div>
            ) : programs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                    <BookOpen className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
                    <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Không có dữ liệu</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Thử thay đổi bộ lọc hoặc thêm Chuyên đề mới</p>
                </div>
            ) : (
                <>
                    {viewMode === 'list' ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden flex flex-col">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900">
                                    <tr>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-16 whitespace-nowrap">STT</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-36 whitespace-nowrap">Mã</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 min-w-[260px]">Tên Chuyên đề</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-32 whitespace-nowrap">Trạng thái</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-36 whitespace-nowrap">Ngày hiệu lực</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-r border-b-2 border-blue-200 dark:border-white/40 w-36 whitespace-nowrap">Ngày hết hạn</th>
                                        <th className={`px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider border-b-2 border-blue-200 dark:border-white/40 whitespace-nowrap ${isReporterOrEvaluatorOnly ? 'w-24 min-w-[80px] max-w-[100px]' : 'w-40 min-w-[140px]'}`}>Thao tác</th>
                                    </tr>
                                    </thead>

                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                    {programs.map((program, index) => (
                                        <tr key={program._id} className="hover:bg-blue-50 dark:hover:bg-white/5 transition-colors border-b border-gray-200 dark:border-white/5">
                                            <td className="px-3 py-4 whitespace-nowrap text-sm text-center text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/5 w-16">
                                                {((pagination.current - 1) * limit) + index + 1}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/5 w-36">
                                                <span className="px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-500/10 rounded-lg border border-blue-200 dark:border-blue-500/20">
                                                    {program.code}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 border-r border-gray-200 dark:border-white/5 text-center">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">{program.name}</div>
                                                {program.description && (
                                                    <div className="text-sm text-gray-500 dark:text-slate-400 truncate max-w-xl mx-auto mt-1">
                                                        {program.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center border-r border-gray-200 dark:border-white/5 w-32">
                                                <span className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${getStatusColor(program.status)}`}>
                                                    {getStatusLabel(program.status)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-500 dark:text-slate-400 border-r border-gray-200 dark:border-white/5 w-36">
                                                {program.effectiveDate ? formatDate(program.effectiveDate) : '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-500 dark:text-slate-400 border-r border-gray-200 dark:border-white/5 w-36">
                                                {program.expiryDate ? formatDate(program.expiryDate) : '-'}
                                            </td>

                                            <td className={`px-4 py-4 whitespace-nowrap text-center text-sm font-medium ${isReporterOrEvaluatorOnly ? 'w-24 min-w-[80px] max-w-[100px]' : 'w-40 min-w-[140px]'}`}>
                                                <div className="flex items-center justify-center gap-2">
                                                    <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(program)} title="Xem chi tiết" />
                                                    {!isReporterOrEvaluatorOnly && (
                                                        <>
                                                            <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(program)} title="Chỉnh sửa" />
                                                            <ActionButton 
                                                                icon={Trash2} 
                                                                variant="delete" 
                                                                size="sm" 
                                                                disabled={program.status !== 'archived' || Boolean(program.isInUse || program.canDelete === false)} 
                                                                onClick={(program.status === 'archived' && !program.isInUse && program.canDelete !== false) ? () => handleDelete(program._id) : undefined} 
                                                                title={program.status !== 'archived' ? 'Chuyên đề đang hoạt động, chỉ có thể xóa khi ở trạng thái Lưu trữ' : (program.isInUse || program.canDelete === false ? 'Không thể xóa Chuyên đề đang được sử dụng' : 'Xóa Chuyên đề')} 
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

                            {/* Pagination (gắn liền với bảng) */}
                            <div className="bg-white dark:bg-slate-900 border-t border-gray-300 dark:border-slate-700 px-4 py-3 flex items-center justify-between sm:px-6">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <select
                                            value={limit}
                                            onChange={(e) => {
                                                setLimit(Number(e.target.value))
                                                setPagination(prev => ({ ...prev, current: 1 }))
                                            }}
                                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                                        >
                                            <option value="5">5</option>
                                            <option value="10">10</option>
                                            <option value="20">20</option>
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
                                                        ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ring-blue-600'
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
                            {programs.map((program) => (
                                <div key={program._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group">
                                    <div className="p-5 flex-1">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="p-3 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                                                <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                            </div>
                                            <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${getStatusColor(program.status)}`}>
                                                {getStatusLabel(program.status)}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 line-clamp-2" title={program.name}>
                                            <span className="text-blue-600 dark:text-blue-400 mr-2">[{program.code}]</span>
                                            {program.name}
                                        </h3>
                                        <div className="space-y-2 text-sm text-gray-600 dark:text-slate-400">
                                            {/* Năm áp dụng đã được loại bỏ, chỉ hiển thị mô tả nếu có */}
                                            {program.description && (
                                                <p className="text-xs text-gray-500 dark:text-slate-500 line-clamp-2 mt-2 pt-2 border-t border-gray-100 dark:border-white/40">
                                                    {program.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl flex items-center justify-center gap-2">
                                        <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(program)} title="Xem chi tiết" />
                                        {!isReporterOrEvaluatorOnly && (
                                            <>
                                                <ActionButton icon={Edit2} variant="edit" size="sm" onClick={() => handleEdit(program)} title="Chỉnh sửa" />
                                                <ActionButton 
                                                    icon={Trash2} 
                                                    variant="delete" 
                                                    size="sm" 
                                                    disabled={program.status !== 'archived' || Boolean(program.isInUse || program.canDelete === false)} 
                                                    onClick={(program.status === 'archived' && !program.isInUse && program.canDelete !== false) ? () => handleDelete(program._id) : undefined} 
                                                    title={program.status !== 'archived' ? 'Chuyên đề đang hoạt động, chỉ có thể xóa khi ở trạng thái Lưu trữ' : (program.isInUse || program.canDelete === false ? 'Không thể xóa Chuyên đề đang được sử dụng' : 'Xóa Chuyên đề')} 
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

            {showImportModal && <ImportExcelModal onClose={() => setShowImportModal(false)} onImport={handleImport} title="Import Chuyên đề" />}
            {showProgramModal && <ProgramModal program={selectedProgram} onClose={() => { setShowProgramModal(false); setSelectedProgram(null) }} onSuccess={() => { loadPrograms(); setShowProgramModal(false); setSelectedProgram(null) }} />}
        </div>
    )
}