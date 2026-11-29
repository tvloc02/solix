import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import CustomSelect from '../../components/common/CustomSelect'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'

import { ActionButton } from '../../components/ActionButtons'
import {
    Settings,
    FileText,
    Filter,
    RefreshCw,
    Loader2,
    Search,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Eye,
    Sparkles,
    AlertCircle,
    Check,
    X,
    CheckCircle2,
    AlertTriangle,
    Bot
} from 'lucide-react'
import { apiMethods } from '../../services/api'
import { useAcademicYearContext } from '../../utils/academicYear'

const NotificationModal = ({ isOpen, type, title, message, onConfirm, onCancel, confirmText = "Xác nhận", cancelText = "Hủy" }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform scale-100 animate-in zoom-in-95 duration-200 border border-transparent dark:border-white/40">
                <div className="p-6 text-center">
                    <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${type === 'success' ? 'bg-green-100 text-green-600 dark:bg-green-500/10 dark:text-green-400' :
                            type === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400' : 'bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                        }`}>
                        {type === 'success' ? <CheckCircle2 className="w-8 h-8" /> :
                            type === 'error' ? <AlertTriangle className="w-8 h-8" /> :
                                <Sparkles className="w-8 h-8" />}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">{title}</h3>
                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">{message}</p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-800 px-6 py-4 flex gap-3 justify-center">
                    {onCancel && (
                        <button
                            onClick={onCancel}
                            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-gray-300 dark:border-white/40 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors"
                        >
                            {cancelText}
                        </button>
                    )}
                    <button
                        onClick={onConfirm}
                        className={`px-6 py-2 text-sm font-bold text-white rounded-xl shadow-lg transform transition-all hover:scale-105 ${type === 'success' ? 'bg-green-600 hover:bg-green-700' :
                                type === 'error' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                            }`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    )
}

const SummaryModal = ({ file, open, onClose, onSaveSummary, onReprocess, saving }) => {
    const [summary, setSummary] = useState('')

    useEffect(() => {
        if (file) {
            setSummary(file.summary || '')
        }
    }, [file])

    if (!open || !file) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white dark:bg-slate-700 rounded-lg shadow-sm">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-900 dark:text-slate-100">Tóm tắt File minh chứng</p>
                            <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-1 max-w-md">{file.originalName}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-full hover:bg-gray-200/50 dark:hover:bg-white/10 transition-colors text-gray-500 dark:text-slate-400"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar bg-white dark:bg-slate-900">
                    <div className="bg-blue-50/50 dark:bg-blue-500/10 rounded-xl p-4 border border-blue-100 dark:border-blue-500/20">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-600 dark:text-slate-400">
                            <div className="space-y-2">
                                <p className="font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide mb-2 text-[10px]">Thông tin minh chứng</p>
                                <p className="flex justify-between"><span className="font-medium text-gray-500 dark:text-slate-500">Mã:</span> <span className="font-semibold text-gray-900 dark:text-slate-200">{file.evidenceId?.code || 'N/A'}</span></p>
                                <p className="flex justify-between gap-2"><span className="font-medium text-gray-500 dark:text-slate-500 shrink-0">Tên:</span> <span className="text-gray-900 dark:text-slate-200 text-right line-clamp-2">{file.evidenceId?.name || 'N/A'}</span></p>
                                <p className="flex justify-between"><span className="font-medium text-gray-500 dark:text-slate-500">Size:</span> <span className="text-gray-900 dark:text-slate-200">{Math.round((file.size || 0) / 1024)} KB</span></p>
                                <p className="flex justify-between"><span className="font-medium text-gray-500 dark:text-slate-500">Trạng thái:</span> <span className="text-gray-900 dark:text-slate-200">{file.processStatus || 'N/A'}</span></p>
                            </div>
                            <div className="space-y-2">
                                <p className="font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide mb-2 text-[10px]">Ngữ cảnh</p>
                                <p><span className="font-medium text-gray-500 dark:text-slate-500">Chuyên đề:</span> <br /><span className="text-gray-900 dark:text-slate-200">{file.evidenceId?.programId?.name || 'N/A'}</span></p>
                                <p><span className="font-medium text-gray-500 dark:text-slate-500">Tiêu chuẩn/Tiêu chí:</span> <br />
                                    <span className="text-gray-900 dark:text-slate-200">
                                        {file.evidenceId?.standardId ? `${file.evidenceId.standardId.code}` : ''}
                                        {file.evidenceId?.criteriaId ? ` / ${file.evidenceId.criteriaId.code}` : ''}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2 block flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-500" />
                            Nội dung tóm tắt
                        </label>
                        <div className="relative">
                            <textarea
                                className="w-full min-h-[220px] border border-gray-200 dark:border-white/40 rounded-xl p-4 text-sm text-gray-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-shadow shadow-sm resize-y leading-relaxed"
                                value={summary}
                                onChange={e => setSummary(e.target.value)}
                                placeholder="Nhập hoặc chỉnh sửa tóm tắt minh chứng..."
                            />
                        </div>
                        <p className="mt-2 text-[11px] text-gray-400 dark:text-slate-500 italic">
                            * Tóm tắt này hỗ trợ tìm kiếm ngữ nghĩa thông minh trong hệ thống.
                        </p>
                    </div>
                </div>

                <div className="px-6 py-4 border-t border-gray-100 dark:border-white/40 bg-gray-50 dark:bg-slate-800 flex items-center justify-between gap-3">
                    <button
                        onClick={() => onReprocess(file)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-blue-200 dark:border-white/40 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                    >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        <span>Tạo lại bằng AI</span>
                    </button>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-xs font-medium text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            onClick={() => onSaveSummary(file, summary)}
                            disabled={saving}
                            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-blue-500 text-white hover:shadow-lg hover:to-blue-600 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                        >
                            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>Lưu thay đổi</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

const FileConfigPage = () => {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const { effectiveYear } = useAcademicYearContext()

    const getStatusLabel = (status) => {
        switch (status) {
            case 'completed':
                return 'Hoàn tất'
            case 'processing':
                return 'Đang xử lý'
            case 'error':
                return 'Lỗi'
            case 'pending':
                return 'Chờ xử lý'
            default:
                return status || 'Không rõ'
        }
    }

    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])
    const isAdmin = normalizedRoles.includes('admin')

    const [files, setFiles] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const [limit, setLimit] = useState(10)
    const [pagination, setPagination] = useState({
        current: 1,
        pages: 0,
        total: 0,
        hasNext: false,
        hasPrev: false
    })

    const [programId, setProgramId] = useState('')
    const [cycleId, setCycleId] = useState('')
    const [subCycleId, setSubCycleId] = useState('')
    const [standardId, setStandardId] = useState('')
    const [criteriaId, setCriteriaId] = useState('')

    const [programs, setPrograms] = useState([])
    const [cycles, setCycles] = useState([])
    const [subCycles, setSubCycles] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])

    const [selectedFile, setSelectedFile] = useState(null)
    const [modalOpen, setModalOpen] = useState(false)
    const [saving, setSaving] = useState(false)

    const [notification, setNotification] = useState({
        isOpen: false,
        type: 'info',
        title: '',
        message: '',
        onConfirm: null
    })

    const breadcrumbItems = [
        { name: 'Cấu hình AI', icon: Bot },
        { name: 'Cấu hình Minh chứng', icon: FileText }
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
            fetchFilters()
            fetchFiles(1)
        }
    }, [user, isAdmin, effectiveYear?._id])

    useEffect(() => {
        if (user && isAdmin) {
            fetchFiles(1)
        }
    }, [programId, cycleId, subCycleId, standardId, criteriaId, limit, user, isAdmin, effectiveYear?._id])

    const fetchFilters = async () => {
        try {
            const [programRes] = await Promise.all([
                apiMethods.programs.getAll()
            ])
            setPrograms(programRes.data?.data?.programs || [])
        } catch (e) {
            console.error('Load filters error', e)
        }
    }

    const fetchCriteria = async (sId) => {
        try {
            if (!sId) {
                setCriteria([])
                setCriteriaId('')
                return
            }
            const res = await apiMethods.criteria.getByStandard(sId)
            const data = res.data?.data || res.data || []
            setCriteria(Array.isArray(data) ? data : [])
            setCriteriaId('')
        } catch (e) {
            console.error('Load criteria error', e)
            setCriteria([])
        }
    }

    const fetchFiles = async (targetPage = 1) => {
        try {
            setLoading(true)
            setError(null)

            const params = {
                page: targetPage,
                limit,
                ...(programId ? { programId } : {}),
                ...(cycleId ? { programCycleId: cycleId } : {}),
                ...(subCycleId ? { programSubCycleId: subCycleId } : {}),
                ...(standardId ? { standardId } : {}),
                ...(criteriaId ? { criteriaId } : {}),
            }

            const res = await apiMethods.system.getEvidenceFilesForConfig(params)
            const payload = res.data?.data || res.data

            if (payload?.files) {
                setFiles(payload.files || [])
                setPagination(payload.pagination || { current: targetPage, pages: 0, total: 0, hasNext: false, hasPrev: false })
            } else {
                setFiles([])
            }
        } catch (e) {
            console.error('Fetch files error', e)
            setError(e.response?.data?.message || e.message)
            setFiles([])
        } finally {
            setLoading(false)
        }
    }

    const handleSaveSummary = async (file, summary) => {
        try {
            setSaving(true)

            const res = await apiMethods.system.updateEvidenceFileSummaryForConfig(file._id, { summary })
            const data = res.data?.data || res.data

            setFiles(prev => prev.map(f => f._id === file._id ? { ...f, summary } : f))
            setModalOpen(false)

            setNotification({
                isOpen: true,
                type: 'success',
                title: 'Thành công',
                message: 'Nội dung tóm tắt đã được cập nhật.',
                onConfirm: () => setNotification(prev => ({ ...prev, isOpen: false })),
                confirmText: "Đóng"
            })

        } catch (e) {
            setNotification({
                isOpen: true,
                type: 'error',
                title: 'Lỗi',
                message: e.response?.data?.message || e.message,
                onConfirm: () => setNotification(prev => ({ ...prev, isOpen: false })),
                confirmText: "Đóng"
            })
        } finally {
            setSaving(false)
        }
    }

    const handleReprocess = async (file) => {
        setNotification({
            isOpen: true,
            type: 'info',
            title: 'Xác nhận xử lý lại',
            message: 'Bạn có chắc muốn gửi yêu cầu AI đọc và tóm tắt lại file này không?',
            confirmText: "Đồng ý",
            cancelText: "Hủy",
            onCancel: () => setNotification(prev => ({ ...prev, isOpen: false })),
            onConfirm: async () => {
                setNotification(prev => ({ ...prev, isOpen: false }));

                try {
                    setSaving(true)
                    await apiMethods.files.reprocess(file._id)

                    setModalOpen(false)

                    setNotification({
                        isOpen: true,
                        type: 'success',
                        title: 'Đã gửi yêu cầu',
                        message: 'Hệ thống đang xử lý lại file. Dữ liệu sẽ tự động cập nhật sau vài giây.',
                        confirmText: "OK",
                        onConfirm: () => setNotification(prev => ({ ...prev, isOpen: false }))
                    })

                    const checkStatus = async () => {
                        await fetchFiles(pagination.current || 1)
                    };
                    setTimeout(checkStatus, 3000);
                    setTimeout(checkStatus, 6000);
                    setTimeout(checkStatus, 10000);

                } catch (e) {
                    setNotification({
                        isOpen: true,
                        type: 'error',
                        title: 'Lỗi xử lý',
                        message: e.response?.data?.message || e.message,
                        onConfirm: () => setNotification(prev => ({ ...prev, isOpen: false })),
                        confirmText: "Đóng"
                    })
                } finally {
                    setSaving(false)
                }
            }
        })
    }

    const onChangeProgram = async (value) => {
        setProgramId(value)
        setCycleId('')
        setSubCycleId('')
        setStandardId('')
        setCriteriaId('')
        
        if (value) {
            try {
                // 1. Tải danh sách Chu kỳ (ProgramCycles) của Chuyên đề
                const cycleRes = await apiMethods.programCycles.getAll({ programId: value })
                const cycleData = cycleRes.data?.data || cycleRes.data || []
                setCycles(Array.isArray(cycleData) ? cycleData : [])

                // 2. Tải danh sách Tiêu chuẩn của Chuyên đề này
                const stdRes = await apiMethods.standards.getStandardsByProgramAndOrg({ programId: value })
                setStandards(stdRes.data?.data || [])
            } catch (e) {
                console.error('Load cycles/standards error', e)
                setCycles([])
                setStandards([])
            }
        } else {
            setCycles([])
            setSubCycles([])
            setStandards([])
            setCriteria([])
        }
    }

    const onChangeCycle = async (value) => {
        setCycleId(value)
        setSubCycleId('')
        setStandardId('')
        setCriteriaId('')
        
        if (value) {
            try {
                // 1. Tải danh sách Giai đoạn (ProgramSubCycles) của Chu kỳ
                const res = await apiMethods.programSubCycles.getAll({ programCycleId: value })
                const subCycleData = res.data?.data || res.data || []
                setSubCycles(Array.isArray(subCycleData) ? subCycleData : [])
                
                // 2. Tải danh sách Tiêu chuẩn của Chu kỳ này (mặc định lấy theo chu kỳ)
                const stdRes = await apiMethods.standards.getStandardsByProgramAndOrg({ programId, programCycleId: value })
                setStandards(stdRes.data?.data || [])
            } catch (e) {
                console.error('Load data for cycle error', e)
                setSubCycles([])
                setStandards([])
            }
        } else {
            setSubCycles([])
            setStandards([])
            setCriteria([])
        }
    }

    const onChangeSubCycle = async (value) => {
        setSubCycleId(value)
        setStandardId('')
        setCriteriaId('')
        
        if (value) {
            try {
                // Tải danh sách Tiêu chuẩn lọc theo Giai đoạn
                const stdRes = await apiMethods.standards.getStandardsByProgramAndOrg({ 
                    programId, 
                    programSubCycleId: value 
                })
                setStandards(stdRes.data?.data || [])
            } catch (e) {
                console.error('Load standards for subcycle error', e)
                setStandards([])
            }
        } else {
            // Nếu bỏ chọn giai đoạn, quay lại lấy tiêu chuẩn theo chu kỳ
            if (cycleId) {
                onChangeCycle(cycleId)
            }
        }
    }

    const onChangeStandard = async (value) => {
        setStandardId(value)
        setCriteriaId('')
        if (value) {
            await fetchCriteria(value)
        } else {
            setCriteria([])
        }
    }

    if (isLoading) {
        return <Loading fullScreen message="Đang tải cấu hình minh chứng" />
    }

    if (!user || !isAdmin) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Cấu hình Minh chứng"
                    icon={Settings}
                    actions={
                        <PageHeaderButton
                            variant="secondary"
                            icon={RefreshCw}
                            label="Làm mới dữ liệu"
                            disabled={loading}
                            onClick={() => fetchFiles(1)}
                        />
                    }
                />

                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                    <div className="flex items-center gap-2 mb-4 text-sm font-semibold text-gray-700 dark:text-slate-300">
                        <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Bộ lọc tìm kiếm</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 dark:text-slate-400 ml-1">Chuyên đề</label>
                            <div className="relative">
                                <CustomSelect
                                    value={programId}
                                    onChange={(nextValue) => onChangeProgram(String(nextValue || ''))}
                                    placeholder="Tất cả Chuyên đề"
                                    options={(Array.isArray(programs) ? programs : [])
                                        .map((p) => ({ value: p?._id, label: p?.name }))
                                        .filter((opt) => opt.value && opt.label)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 dark:text-slate-400 ml-1">Chu kỳ</label>
                            <div className="relative">
                                <CustomSelect
                                    value={cycleId}
                                    onChange={(nextValue) => onChangeCycle(String(nextValue || ''))}
                                    placeholder="Tất cả Chu kỳ"
                                    disabled={!programId}
                                    options={(Array.isArray(cycles) ? cycles : [])
                                        .map((c) => ({ 
                                            value: c?._id, 
                                            label: c?.academicYearId?.name || c?.name || 'N/A'
                                        }))
                                        .filter((opt) => opt.value && opt.label)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 dark:text-slate-400 ml-1">Giai đoạn</label>
                            <div className="relative">
                                <CustomSelect
                                    value={subCycleId}
                                    onChange={(nextValue) => onChangeSubCycle(String(nextValue || ''))}
                                    placeholder="Tất cả Giai đoạn"
                                    disabled={!cycleId}
                                    options={(Array.isArray(subCycles) ? subCycles : [])
                                        .map((sc) => ({ 
                                            value: sc?._id, 
                                            label: sc?.name || 'N/A'
                                        }))
                                        .filter((opt) => opt.value && opt.label)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 dark:text-slate-400 ml-1">Tiêu chuẩn</label>
                            <div className="relative">
                                <CustomSelect
                                    value={standardId}
                                    onChange={(nextValue) => onChangeStandard(String(nextValue || ''))}
                                    placeholder="Tất cả tiêu chuẩn"
                                    disabled={!programId}
                                    options={(Array.isArray(standards) ? standards : [])
                                        .map((s) => ({ value: s?._id, label: s?._id ? `${s?.code || ''} - ${s?.name || ''}`.trim() : '' }))
                                        .filter((opt) => opt.value && opt.label)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 dark:text-slate-400 ml-1">Tiêu chí</label>
                            <div className="relative">
                                <CustomSelect
                                    value={criteriaId}
                                    onChange={(nextValue) => setCriteriaId(String(nextValue || ''))}
                                    placeholder="Tất cả tiêu chí"
                                    disabled={!standardId}
                                    options={(Array.isArray(criteria) ? criteria : [])
                                        .map((c) => ({ 
                                            value: c?._id, 
                                            label: c?._id ? `${c?.code || ''} - ${c?.name || ''}`.trim() : '' 
                                        }))
                                        .filter((opt) => opt.value && opt.label)}
                                />
                            </div>
                        </div>
                    </div>
                    {error && (
                        <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 flex items-center gap-3 text-sm text-red-600 dark:text-red-400 animate-in fade-in">
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full table-fixed border-collapse border border-gray-200 dark:border-white/5">
                            <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-800">
                                <tr>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-16 align-middle">
                                        STT
                                    </th>
                                    <th className="px-4 py-4 text-left text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 align-middle w-[320px]">
                                        Thông tin File
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-32 align-middle">
                                        Trạng thái
                                    </th>
                                    <th className="px-4 py-4 text-left text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 align-middle">
                                        Tóm tắt hiện tại
                                    </th>
                                    <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-28 align-middle">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-white/40">
                                            <div className="flex flex-col items-center justify-center">
                                                <Loader2 className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-spin mb-3" />
                                                <p>Đang tải dữ liệu...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : files.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-white/40">
                                            <div className="flex flex-col items-center justify-center">
                                                <FileText className="w-10 h-10 text-gray-300 dark:text-slate-600 mb-2" />
                                                <p className="font-medium">Không có file minh chứng nào phù hợp điều kiện lọc.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    files.map((f, index) => (
                                        <tr key={f._id} className="hover:bg-blue-50/30 dark:hover:bg-white/5 transition-colors group">
                                            <td className="px-4 py-4 text-center text-sm font-medium text-gray-500 dark:text-slate-400 align-middle border border-gray-200 dark:border-white/40">
                                                {((pagination.current - 1) * limit) + index + 1}
                                            </td>
                                            <td className="px-4 py-4 align-top border border-gray-200 dark:border-white/40">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-white/40">
                                                            {f.evidenceId?.code || 'N/A'}
                                                        </span>
                                                        <span className="text-xs text-gray-500 dark:text-slate-400">{Math.round((f.size || 0) / 1024)} KB</span>
                                                    </div>
                                                    <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 line-clamp-2" title={f.originalName}>
                                                        {f.originalName}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-slate-400 line-clamp-1">
                                                        {f.evidenceId?.name}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 align-middle text-center border border-gray-200 dark:border-white/40">
                                                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${f.processStatus === 'completed' ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20' :
                                                        f.processStatus === 'processing' ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20' :
                                                            f.processStatus === 'error' ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20' :
                                                                'bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-white/40'
                                                    }`}>
                                                    {getStatusLabel(f.processStatus)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 align-top border border-gray-200 dark:border-white/40">
                                                <div className="relative group/summary">
                                                    <p className="text-sm text-gray-600 dark:text-slate-300 line-clamp-5 leading-relaxed">
                                                        {f.summary || <span className="italic text-gray-400 dark:text-slate-500">Chưa có tóm tắt. Nhấn chỉnh sửa để thêm thủ công hoặc dùng AI.</span>}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 align-middle text-center border border-gray-200 dark:border-white/40">
                                                <div className="flex items-center justify-center gap-2">
                                                    <ActionButton
                                                        icon={Eye}
                                                        variant="view"
                                                        size="sm"
                                                        inline
                                                        title="Xem và chỉnh sửa chi tiết"
                                                        onClick={() => { setSelectedFile(f); setModalOpen(true); }}
                                                    />
                                                    <ActionButton
                                                        icon={Sparkles}
                                                        variant="primary"
                                                        size="sm"
                                                        inline
                                                        title="Tóm tắt lại bằng AI"
                                                        onClick={() => handleReprocess(f)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <select
                                    value={limit}
                                    onChange={(e) => {
                                        setLimit(Number(e.target.value))
                                    }}
                                    className="min-w-[88px] appearance-none bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 py-2 pl-3 pr-8 rounded-xl leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-shadow text-sm font-medium shadow-sm hover:border-gray-300 dark:hover:border-white/20 cursor-pointer"
                                >
                                    <option value="10">10</option>
                                    <option value="50">50</option>
                                    <option value="100">100</option>
                                    <option value="200">200</option>
                                    <option value="500">500</option>
                                </select>

                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                                </div>
                            </div>

                            <div className="text-sm text-gray-700 dark:text-slate-300">
                                Tổng số: <span className="font-bold">{pagination.total || 0}</span> file.
                                <span className="hidden sm:inline ml-1">
                                    Hiển thị {pagination.total > 0 ? ((pagination.current - 1) * limit) + 1 : 0} - {Math.min(pagination.current * limit, pagination.total || 0)}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                            <button
                                onClick={() => fetchFiles(1)}
                                disabled={pagination.current === 1 || loading}
                                className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                title="Trang đầu"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => fetchFiles(pagination.current - 1)}
                                disabled={!pagination.hasPrev || loading}
                                className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                title="Trang trước"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            {(() => {
                                let pages = [];
                                const total = pagination.pages || 1;
                                const current = pagination.current;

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
                                        onClick={() => typeof page === 'number' && fetchFiles(page)}
                                        disabled={page === '...' || loading}
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${pagination.current === page
                                                ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ring-blue-600'
                                                : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                                            } ${page === '...' ? 'cursor-default' : ''}`}
                                    >
                                        {page}
                                    </button>
                                ));
                            })()}

                            <button
                                onClick={() => fetchFiles(pagination.current + 1)}
                                disabled={!pagination.hasNext || loading}
                                className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                title="Trang sau"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => fetchFiles(pagination.pages || 1)}
                                disabled={pagination.current === (pagination.pages || 1) || loading}
                                className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                title="Trang cuối"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <SummaryModal
                file={selectedFile}
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSaveSummary={handleSaveSummary}
                onReprocess={handleReprocess}
                saving={saving}
            />

            <NotificationModal
                isOpen={notification.isOpen}
                type={notification.type}
                title={notification.title}
                message={notification.message}
                onConfirm={notification.onConfirm}
                onCancel={notification.onCancel}
                confirmText={notification.confirmText}
                cancelText={notification.cancelText}
            />
        </Layout>
    )
}

export default FileConfigPage