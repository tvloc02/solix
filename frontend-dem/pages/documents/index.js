import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { apiMethods } from '../../services/api'
import { ActionButton } from '../../components/ActionButtons'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import toast from 'react-hot-toast'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    FileText,
    Plus,
    Loader2,
    Download,
    Trash2,
    Eye,
    Shield,
    Filter,
    Search,
    X,
    Pencil,
    Upload,
    ChevronDown,
    Check,
    Globe,
    Lock,
} from 'lucide-react'

function StatusDropdownFilter({ value, onChange }) {
    const [open, setOpen] = useState(false)
    const dropdownRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const options = [
        { value: '', label: 'Tất cả trạng thái', dotColor: 'bg-gray-400' },
        { value: 'public', label: 'Công khai', dotColor: 'bg-emerald-500' },
        { value: 'internal', label: 'Nội bộ', dotColor: 'bg-amber-500' },
    ]

    const selectedOption = options.find((opt) => opt.value === value) || options[0]

    return (
        <div ref={dropdownRef} className="relative min-w-[170px]">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm flex items-center justify-between transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                    open
                        ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
                        : 'border-gray-300 dark:border-white/40 hover:border-blue-400'
                }`}
            >
                <div className="flex items-center gap-2 truncate">
                    {selectedOption.value && (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${selectedOption.dotColor}`} />
                    )}
                    <span className="truncate font-medium">{selectedOption.label}</span>
                </div>
                <ChevronDown className={`w-4 h-4 ml-2 text-gray-400 transition-transform duration-200 shrink-0 ${open ? 'rotate-180 text-blue-500' : ''}`} />
            </button>

            {open && (
                <div className="absolute left-0 mt-1.5 w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200/80 dark:border-white/20 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    {options.map((opt) => {
                        const isSelected = opt.value === value
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                    onChange(opt.value)
                                    setOpen(false)
                                }}
                                className={`w-full text-left px-3 py-2 text-sm rounded-xl transition-all flex items-center justify-between ${
                                    isSelected
                                        ? 'text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30'
                                        : 'text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                <div className="flex items-center gap-2 truncate">
                                    {opt.value && <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotColor}`} />}
                                    <span className="truncate">{opt.label}</span>
                                </div>
                                {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                                )}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

let DocViewer = null
let DocViewerRenderers = null
let AllRenderers = null

const loadDocViewer = async () => {
    if (!DocViewer) {
        const module = await import('@cyntler/react-doc-viewer')
        DocViewer = module.default
        DocViewerRenderers = module.DocViewerRenderers
        AllRenderers = DocViewerRenderers

        const { pdfjs } = await import('react-pdf')
        pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
    return { DocViewer, DocViewerRenderers }
}

const STATUS_LABELS = {
    public: 'Công khai',
    internal: 'Nội bộ',
}

const STATUS_COLORS = {
    public: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30',
    internal: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30',
}

const formatDateTime = (value) => {
    if (!value) return ''
    return new Date(value).toLocaleString('vi-VN')
}

export default function DocumentsPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const [items, setItems] = useState([])
    const [pagination, setPagination] = useState({ current: 1, pages: 0, total: 0, hasNext: false, hasPrev: false })
    const [loading, setLoading] = useState(true)

    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [documentType, setDocumentType] = useState('')
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(20)

    const [creating, setCreating] = useState(false)
    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [form, setForm] = useState({
        code: '',
        summary: '',
        documentType: '',
        status: 'public',
        file: null,
    })

    const [showPreviewModal, setShowPreviewModal] = useState(false)
    const [previewDoc, setPreviewDoc] = useState(null)
    const [previewLoading, setPreviewLoading] = useState(false)
    const [viewerReady, setViewerReady] = useState(false)
    const [previewUrl, setPreviewUrl] = useState('')

    const [editStatusModalOpen, setEditStatusModalOpen] = useState(false)
    const [editingDoc, setEditingDoc] = useState(null)
    const [editStatusValue, setEditStatusValue] = useState('public')
    const [updatingStatus, setUpdatingStatus] = useState(false)

    const [editDocModalOpen, setEditDocModalOpen] = useState(false)
    const [editDoc, setEditDoc] = useState(null)
    const [editForm, setEditForm] = useState({
        code: '',
        summary: '',
        documentType: '',
        status: 'public',
    })
    const [savingEdit, setSavingEdit] = useState(false)
    const [editFile, setEditFile] = useState(null)
    const [removeFile, setRemoveFile] = useState(false)

    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])

    const isAdmin = normalizedRoles.includes('admin')
    const isManager = normalizedRoles.includes('manager')
    const canManage = isAdmin || isManager

    const breadcrumbItems = [
        { name: 'Quản lý tài liệu', icon: FileText },
    ]

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        return () => {
            if (typeof window !== 'undefined' && previewUrl?.startsWith('blob:')) {
                try {
                    URL.revokeObjectURL(previewUrl)
                } catch (e) {
                    console.error('Revoke previewUrl error:', e)
                }
            }
        }
    }, [])

    useEffect(() => {
        if (user) {
            fetchDocuments(page)
        }
    }, [user, page, limit, status])

    const fetchDocuments = async (targetPage = 1) => {
        try {
            setLoading(true)
            const params = {
                page: targetPage,
                limit,
            }
            if (search?.trim()) params.search = search.trim()
            if (status) params.status = status
            if (documentType?.trim()) params.documentType = documentType.trim()

            const res = await apiMethods.documents.list(params)
            if (res.data?.success) {
                setItems(res.data.data.items || [])
                setPagination(res.data.data.pagination || {
                    current: targetPage,
                    pages: 0,
                    total: 0,
                    hasNext: false,
                    hasPrev: false,
                })
            } else {
                toast.error(res.data?.message || 'Không thể tải danh sách tài liệu')
            }
        } catch (error) {
            console.error('Fetch documents error:', error)
            toast.error(error.response?.data?.message || 'Lỗi hệ thống khi tải danh sách tài liệu')
        } finally {
            setLoading(false)
        }
    }

    const handleOpenCreateModal = () => {
        setForm({ code: '', summary: '', documentType: '', status: 'public', file: null })
        setCreateModalOpen(true)
    }

    const handleCreate = async (e) => {
        e.preventDefault()
        if (!form.file) {
            toast.error('Vui lòng chọn file đính kèm')
            return
        }

        try {
            setCreating(true)
            const data = new FormData()
            data.append('code', form.code)
            data.append('summary', form.summary)
            data.append('documentType', form.documentType)
            data.append('status', form.status)
            data.append('file', form.file)

            const res = await apiMethods.documents.create(data)
            if (res.data?.success) {
                toast.success('Tạo tài liệu thành công')
                setCreateModalOpen(false)
                fetchDocuments(1)
                setPage(1)
            } else {
                toast.error(res.data?.message || 'Không thể tạo tài liệu')
            }
        } catch (error) {
            console.error('Create document error:', error)
            toast.error(error.response?.data?.message || 'Lỗi hệ thống khi tạo tài liệu')
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = async (id) => {
        if (!canManage) {
            toast.error('Chỉ quản trị viên hoặc quản lý mới có quyền xóa tài liệu')
            return
        }
        const doc = documents.find(d => (d._id || d.id) === id)
        const docTitle = doc?.title || doc?.name ? ` "${doc.title || doc.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa tài liệu',
            message: `Bạn có chắc chắn muốn xóa tài liệu${docTitle}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa tài liệu',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            const res = await apiMethods.documents.delete(id)
            if (res.data?.success) {
                toast.success(res.data.message || 'Xóa tài liệu thành công')
                fetchDocuments(page)
            } else {
                toast.error(res.data?.message || 'Không thể xóa tài liệu')
            }
        } catch (error) {
            console.error('Delete document error:', error)
            toast.error(error.response?.data?.message || 'Lỗi hệ thống khi xóa tài liệu')
        }
    }

    const handleOpenEditStatus = (doc) => {
        if (!canManage || !doc) return

        setEditingDoc(doc)
        setEditStatusValue(doc.status || 'public')
        setEditStatusModalOpen(true)
    }

    const handleOpenEditDoc = (doc) => {
        if (!canManage || !doc) return

        setEditDoc(doc)
        setEditForm({
            code: doc.code || '',
            summary: doc.summary || '',
            documentType: doc.documentType || '',
            status: doc.status || 'public',
        })
        setEditFile(null)
        setRemoveFile(false)
        setEditDocModalOpen(true)
    }

    const handleUpdateStatus = async (e) => {
        if (e && typeof e.preventDefault === 'function') {
            e.preventDefault()
        }

        if (!editingDoc) return

        try {
            setUpdatingStatus(true)
            const res = await apiMethods.documents.updateStatus(editingDoc._id, editStatusValue)
            if (res.data?.success) {
                toast.success('Cập nhật trạng thái tài liệu thành công')
                setEditStatusModalOpen(false)
                setEditingDoc(null)
                fetchDocuments(page)
            } else {
                toast.error(res.data?.message || 'Không thể cập nhật trạng thái tài liệu')
            }
        } catch (error) {
            console.error('Update document status error:', error)
            toast.error(error.response?.data?.message || 'Lỗi hệ thống khi cập nhật trạng thái tài liệu')
        } finally {
            setUpdatingStatus(false)
        }
    }

    const handleUpdateDocument = async (e) => {
        if (e && typeof e.preventDefault === 'function') {
            e.preventDefault()
        }

        if (!editDoc) return

        try {
            setSavingEdit(true)
            const payload = {
                code: editForm.code,
                summary: editForm.summary,
                documentType: editForm.documentType,
                status: editForm.status,
            }
            const res = await apiMethods.documents.update(editDoc._id, payload)
            if (!res.data?.success) {
                toast.error(res.data?.message || 'Không thể cập nhật tài liệu')
                return
            }

            if (editFile || removeFile) {
                const fileData = new FormData()
                fileData.append('removeFile', removeFile ? 'true' : 'false')
                if (editFile) {
                    fileData.append('file', editFile)
                }

                const fileRes = await apiMethods.documents.updateFile(editDoc._id, fileData)
                if (!fileRes.data?.success) {
                    toast.error(fileRes.data?.message || 'Không thể cập nhật file tài liệu')
                    return
                }
            }

            toast.success('Cập nhật tài liệu thành công')
            setEditDocModalOpen(false)
            setEditDoc(null)
            fetchDocuments(page)
        } catch (error) {
            console.error('Update document error:', error)
            toast.error(error.response?.data?.message || 'Lỗi hệ thống khi cập nhật tài liệu')
        } finally {
            setSavingEdit(false)
        }
    }

    const handlePreview = async (doc) => {
        if (!doc || !doc._id) return
        if (typeof window === 'undefined') return

        setPreviewDoc(doc)
        setShowPreviewModal(true)
        setPreviewLoading(true)
        setViewerReady(false)

        try {
            await loadDocViewer()

            if (previewUrl?.startsWith('blob:')) {
                try {
                    URL.revokeObjectURL(previewUrl)
                } catch (e) {
                    console.error('Revoke previous previewUrl error:', e)
                }
            }

            const token = localStorage.getItem('token')
            if (!token) {
                toast.error('Không tìm thấy token đăng nhập')
                setShowPreviewModal(false)
                return
            }

            const baseUrl = process.env.NEXT_PUBLIC_API_URL || ''
            const res = await fetch(`${baseUrl}/api/documents/${doc._id}/stream`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!res.ok) {
                toast.error(`Không thể hiển thị tài liệu (mã ${res.status})`)
                setShowPreviewModal(false)
                return
            }

            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            setPreviewUrl(url)
            setViewerReady(true)
        } catch (error) {
            console.error('Preview document error:', error)
            toast.error('Không thể tải trình xem tài liệu')
            setShowPreviewModal(false)
        } finally {
            setPreviewLoading(false)
        }
    }

    const handleDownload = async (id, fileName) => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
        if (!token) {
            toast.error('Không tìm thấy token đăng nhập')
            return
        }
        try {
            const baseUrl = process.env.NEXT_PUBLIC_API_URL || ''
            const res = await fetch(`${baseUrl}/api/documents/${id}/download`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!res.ok) {
                throw new Error(`Download failed (${res.status})`)
            }

            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = fileName || 'document'
            document.body.appendChild(a)
            a.click()
            a.remove()
            URL.revokeObjectURL(url)
        } catch (e) {
            console.error('Download document error:', e)
            toast.error('Không thể tải xuống tài liệu')
        }
    }

    if (isLoading) {
        return <Loading fullScreen message="Đang tải danh sách tài liệu" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Quản lý tài liệu"
                    icon={FileText}
                    actions={canManage && (
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Thêm tài liệu"
                            onClick={handleOpenCreateModal}
                        />
                    )}
                />

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-5 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                    <div className="flex flex-1 flex-col md:flex-row gap-3 items-stretch md:items-center w-full">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        setPage(1)
                                        fetchDocuments(1)
                                    }
                                }}
                                placeholder="Tìm theo Số hiệu, Trích yếu..."
                                className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                            />
                        </div>

                        <div className="flex gap-3">
                            <StatusDropdownFilter
                                value={status}
                                onChange={(val) => { setStatus(val); setPage(1) }}
                            />

                            <input
                                value={documentType}
                                onChange={(e) => { setDocumentType(e.target.value); setPage(1) }}
                                placeholder="Loại văn bản"
                                className="px-3 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none min-w-[160px] bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center">
                            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
                            <p className="text-gray-600 dark:text-slate-400 text-sm">Đang tải danh sách tài liệu...</p>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="py-16 flex flex-col items-center justify-center">
                            <div className="w-20 h-20 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center mb-4">
                                <FileText className="w-10 h-10 text-blue-500" />
                            </div>
                            <p className="text-gray-700 dark:text-slate-300 font-semibold mb-1">Chưa có tài liệu nào</p>
                            {canManage && <p className="text-gray-500 dark:text-slate-500 text-sm">Hãy nhấn "Thêm tài liệu" để bắt đầu.</p>}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900">
                                        <tr>
                                            <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-12">STT</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 min-w-[110px]">Số hiệu</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 min-w-[220px]">Trích yếu</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 min-w-[140px]">Loại văn bản</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-32">Trạng thái</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 min-w-[160px]">Người tạo</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 min-w-[160px]">Ngày tạo</th>
                                            <th className={`px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 whitespace-nowrap ${canManage ? 'w-44 min-w-[160px]' : 'w-28 min-w-[100px] max-w-[110px]'}`}>Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                        {items.map((doc, idx) => {
                                            const statusKey = doc.status || 'public'
                                            const statusLabel = STATUS_LABELS[statusKey] || statusKey
                                            const statusColor = STATUS_COLORS[statusKey] || 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/5 dark:text-slate-300'
                                            return (
                                                <tr key={doc._id} className="hover:bg-blue-50/40 dark:hover:bg-white/5 transition-colors">
                                                    <td className="px-3 py-3 text-center text-sm text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-white/40">{(pagination.current - 1) * limit + idx + 1}</td>
                                                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-slate-100 border border-gray-200 dark:border-white/40 max-w-[110px] whitespace-nowrap truncate">{doc.code}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-slate-300 max-w-[260px] border border-gray-200 dark:border-white/40">
                                                        <span title={doc.summary} className="line-clamp-2">{doc.summary}</span>
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-white/40">{doc.documentType}</td>
                                                    <td className="px-4 py-3 text-center border border-gray-200 dark:border-white/40">
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${statusColor}`}>
                                                            {statusLabel}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-white/40">
                                                        {doc.createdBy?.fullName || 'N/A'}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-white/40">
                                                        {formatDateTime(doc.createdAt)}
                                                    </td>
                                                    <td className={`px-3 py-3 text-center border border-gray-200 dark:border-white/40 whitespace-nowrap ${canManage ? 'w-44 min-w-[160px]' : 'w-28 min-w-[100px] max-w-[110px]'}`}>
                                                        <div className="flex items-center justify-center gap-2">
                                                            <ActionButton
                                                                icon={Eye}
                                                                variant="view"
                                                                size="sm"
                                                                onClick={() => handlePreview(doc)}
                                                                title="Xem tài liệu"
                                                            />
                                                            <ActionButton
                                                                icon={Download}
                                                                variant="secondary"
                                                                size="sm"
                                                                onClick={() => handleDownload(doc._id, doc.fileOriginalName || doc.code)}
                                                                title="Tải xuống"
                                                            />
                                                            {canManage && (
                                                                <>
                                                                    <ActionButton
                                                                        icon={Pencil}
                                                                        variant="edit"
                                                                        size="sm"
                                                                        onClick={() => handleOpenEditDoc(doc)}
                                                                        title="Sửa tài liệu"
                                                                    />
                                                                    <ActionButton
                                                                        icon={Trash2}
                                                                        variant="delete"
                                                                        size="sm"
                                                                        onClick={() => handleDelete(doc._id)}
                                                                        title="Xóa tài liệu"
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

                            <div className="border-t border-gray-100 dark:border-white/40 px-4 py-3 flex items-center justify-between text-sm text-gray-600 dark:text-slate-400 bg-white dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <span>
                                        Tổng số: <span className="font-semibold text-gray-900 dark:text-slate-200">{pagination.total}</span>
                                    </span>
                                    <span className="hidden sm:inline">
                                        Hiển thị {(pagination.total > 0) ? ((pagination.current - 1) * limit + 1) : 0}
                                        {' - '}
                                        {Math.min(pagination.current * limit, pagination.total || 0)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <select
                                        value={limit}
                                        onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); fetchDocuments(1) }}
                                        className="px-2 py-1 border border-gray-300 dark:border-white/40 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                    >
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                    </select>
                                    <div className="flex items-center gap-1">
                                        {(() => {
                                            const totalPages = pagination.pages || 1
                                            const current = pagination.current || 1
                                            const maxToShow = 5
                                            let start = Math.max(1, current - Math.floor(maxToShow / 2))
                                            let end = Math.min(totalPages, start + maxToShow - 1)
                                            if (end - start < maxToShow - 1) {
                                                start = Math.max(1, end - maxToShow + 1)
                                            }
                                            const pages = []
                                            for (let p = start; p <= end; p += 1) {
                                                pages.push(p)
                                            }

                                            const goToPage = (p) => {
                                                if (p < 1 || p > totalPages || p === current) return
                                                setPage(p)
                                                fetchDocuments(p)
                                            }

                                            return (
                                                <>
                                                    <button
                                                        disabled={current === 1}
                                                        onClick={() => goToPage(1)}
                                                        className="px-2 py-1 border border-gray-300 dark:border-white/40 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-950"
                                                    >
                                                        «
                                                    </button>
                                                    <button
                                                        disabled={current === 1}
                                                        onClick={() => goToPage(current - 1)}
                                                        className="px-2 py-1 border border-gray-300 dark:border-white/40 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-950"
                                                    >
                                                        ‹
                                                    </button>
                                                    {pages.map((p) => (
                                                        <button
                                                            key={p}
                                                            onClick={() => goToPage(p)}
                                                            className={`min-w-[32px] px-2 py-1 rounded-lg text-xs font-semibold border ${
                                                                p === current
                                                                    ? 'bg-blue-600 text-white border-blue-600'
                                                                    : 'bg-white dark:bg-slate-950 text-gray-700 dark:text-slate-200 border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5'
                                                            }`}
                                                        >
                                                            {p}
                                                        </button>
                                                    ))}
                                                    <button
                                                        disabled={current === totalPages}
                                                        onClick={() => goToPage(current + 1)}
                                                        className="px-2 py-1 border border-gray-300 dark:border-white/40 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-950"
                                                    >
                                                        ›
                                                    </button>
                                                    <button
                                                        disabled={current === totalPages}
                                                        onClick={() => goToPage(totalPages)}
                                                        className="px-2 py-1 border border-gray-300 dark:border-white/40 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-950"
                                                    >
                                                        »
                                                    </button>
                                                </>
                                            )
                                        })()}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {createModalOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 dark:bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-transparent dark:border-white/40">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-blue-600" />
                                    Thêm tài liệu
                                </h2>
                                <button
                                    onClick={() => setCreateModalOpen(false)}
                                    className="p-2 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <form onSubmit={handleCreate} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Số hiệu <span className="text-red-500 font-bold ml-1">*</span>
                                        </label>
                                        <input
                                            value={form.code}
                                            onChange={(e) => setForm({ ...form, code: e.target.value })}
                                            required
                                            placeholder="VD: 123/QĐ-ĐH..."
                                            className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Loại văn bản <span className="text-red-500 font-bold ml-1">*</span>
                                        </label>
                                        <input
                                            value={form.documentType}
                                            onChange={(e) => setForm({ ...form, documentType: e.target.value })}
                                            required
                                            placeholder="VD: Quyết định, Kế hoạch..."
                                            className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Trích yếu <span className="text-red-500 font-bold ml-1">*</span>
                                    </label>
                                    <textarea
                                        value={form.summary}
                                        onChange={(e) => setForm({ ...form, summary: e.target.value })}
                                        required
                                        rows={3}
                                        placeholder="Nhập tóm tắt, trích yếu nội dung văn bản..."
                                        className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Trạng thái
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setForm({ ...form, status: 'public' })}
                                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                form.status === 'public'
                                                    ? 'bg-green-50 border-green-500 text-green-700 dark:bg-green-500/20 dark:border-green-500 dark:text-green-300 shadow-sm ring-1 ring-green-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Globe className={`w-3.5 h-3.5 ${form.status === 'public' ? 'text-green-600' : 'text-gray-400'}`} />
                                            <span>Công khai</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setForm({ ...form, status: 'internal' })}
                                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                form.status === 'internal'
                                                    ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-500/20 dark:border-amber-500 dark:text-amber-300 shadow-sm ring-1 ring-amber-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Lock className={`w-3.5 h-3.5 ${form.status === 'internal' ? 'text-amber-600' : 'text-gray-400'}`} />
                                            <span>Nội bộ</span>
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        File đính kèm <span className="text-red-500 font-bold ml-1">*</span>
                                    </label>
                                    
                                    {!form.file ? (
                                        <label className="border-2 border-dashed border-blue-200 dark:border-white/20 hover:border-blue-500 dark:hover:border-blue-400 rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all bg-blue-50/20 hover:bg-blue-50/40 dark:bg-slate-950 group">
                                            <Upload className="w-8 h-8 text-blue-500 group-hover:scale-110 transition-transform mb-2" />
                                            <p className="text-sm text-gray-700 dark:text-slate-300 font-medium">
                                                <span className="text-blue-600 dark:text-blue-400 font-bold underline">Bấm để chọn file</span> hoặc kéo thả vào đây
                                            </p>
                                            <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">
                                                Dung lượng tối đa 50MB. Hỗ trợ PDF, Word, Excel, PowerPoint, Ảnh, TXT...
                                            </p>
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                                onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                                                required
                                                className="hidden"
                                            />
                                        </label>
                                    ) : (
                                        <div className="flex items-center justify-between p-3.5 rounded-2xl border-2 border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-slate-800/80 shadow-sm">
                                            <div className="flex items-center gap-3 min-w-0 pr-2">
                                                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400">
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 truncate">{form.file.name}</p>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400">{(form.file.size / 1024 / 1024).toFixed(2)} MB</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setForm({ ...form, file: null })}
                                                className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors shrink-0"
                                                title="Xóa file đã chọn"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-end gap-3 mt-4 pt-2 border-t border-gray-100 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={() => setCreateModalOpen(false)}
                                        className="px-5 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 rounded-xl border border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-800 transition-all"
                                        disabled={creating}
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={creating}
                                        className="px-6 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-md shadow-blue-500/20 flex items-center gap-2 disabled:opacity-60 transition-all"
                                    >
                                        {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                                        <span>{creating ? 'Đang lưu...' : 'Lưu tài liệu'}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

                {editDocModalOpen && editDoc && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 dark:bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full p-6 border border-transparent dark:border-white/40">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-blue-600" />
                                    Sửa tài liệu
                                </h2>
                                <button
                                    onClick={() => { if (!savingEdit) { setEditDocModalOpen(false); setEditDoc(null) } }}
                                    className="p-2 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="mb-4 rounded-xl bg-blue-50/60 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 p-3">
                                <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">ID tài liệu:</p>
                                <p className="text-xs text-blue-900 dark:text-blue-200 truncate" title={editDoc._id}>{editDoc._id}</p>
                            </div>

                            <form onSubmit={handleUpdateDocument} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Số hiệu <span className="text-red-500 font-bold ml-1">*</span>
                                        </label>
                                        <input
                                            value={editForm.code}
                                            onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                                            required
                                            className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Loại văn bản <span className="text-red-500 font-bold ml-1">*</span>
                                        </label>
                                        <input
                                            value={editForm.documentType}
                                            onChange={(e) => setEditForm({ ...editForm, documentType: e.target.value })}
                                            required
                                            className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Trích yếu <span className="text-red-500 font-bold ml-1">*</span>
                                    </label>
                                    <textarea
                                        value={editForm.summary}
                                        onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                                        required
                                        rows={3}
                                        className="w-full px-3.5 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Trạng thái
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setEditForm({ ...editForm, status: 'public' })}
                                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                editForm.status === 'public'
                                                    ? 'bg-green-50 border-green-500 text-green-700 dark:bg-green-500/20 dark:border-green-500 dark:text-green-300 shadow-sm ring-1 ring-green-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Globe className={`w-3.5 h-3.5 ${editForm.status === 'public' ? 'text-green-600' : 'text-gray-400'}`} />
                                            <span>Công khai</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditForm({ ...editForm, status: 'internal' })}
                                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                editForm.status === 'internal'
                                                    ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-500/20 dark:border-amber-500 dark:text-amber-300 shadow-sm ring-1 ring-amber-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Lock className={`w-3.5 h-3.5 ${editForm.status === 'internal' ? 'text-amber-600' : 'text-gray-400'}`} />
                                            <span>Nội bộ</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-2 rounded-2xl border border-gray-200 dark:border-white/40 bg-gray-50/60 dark:bg-white/5 p-4 text-xs text-gray-700 dark:text-slate-300 space-y-3">
                                    <p className="font-semibold text-gray-800 dark:text-slate-200 mb-1">File đính kèm</p>
                                    {editDoc.fileOriginalName && !removeFile ? (
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/20">
                                            <div className="flex items-center gap-2.5 truncate" title={editDoc.fileOriginalName}>
                                                <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                                                <span className="font-medium text-gray-900 dark:text-slate-200 truncate">{editDoc.fileOriginalName}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => { setRemoveFile(true); setEditFile(null) }}
                                                className="px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 shrink-0 transition-colors"
                                            >
                                                Xóa file hiện tại
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 dark:text-slate-400 italic">Không có file đính kèm hoặc sẽ xoá file hiện tại.</p>
                                    )}

                                    {removeFile && (
                                        <p className="text-xs text-red-600 dark:text-red-400 font-medium">⚠️ File hiện tại sẽ được xoá khi bạn lưu thay đổi.</p>
                                    )}

                                    <div className="mt-3">
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Chọn file mới (không bắt buộc)
                                        </label>
                                        {!editFile ? (
                                            <label className="border-2 border-dashed border-gray-300 dark:border-white/20 hover:border-blue-500 dark:hover:border-blue-400 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all bg-white dark:bg-slate-950 group">
                                                <Upload className="w-6 h-6 text-gray-400 group-hover:text-blue-500 transition-colors mb-1.5" />
                                                <p className="text-xs text-gray-700 dark:text-slate-300 font-medium">
                                                    <span className="text-blue-600 dark:text-blue-400 font-bold underline">Bấm để tải file mới</span> hoặc kéo thả vào đây
                                                </p>
                                                <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">Dung lượng tối đa 50MB</p>
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0] || null
                                                        setEditFile(file)
                                                        if (file) {
                                                            setRemoveFile(false)
                                                        }
                                                    }}
                                                    className="hidden"
                                                />
                                            </label>
                                        ) : (
                                            <div className="flex items-center justify-between p-3 rounded-xl border-2 border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-slate-800 shadow-sm">
                                                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate">{editFile.name}</p>
                                                        <p className="text-[10px] text-gray-500">{(editFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditFile(null)}
                                                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors shrink-0"
                                                    title="Hủy file mới"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        )}
                                        <p className="mt-1.5 text-[11px] text-gray-400 dark:text-slate-500">Nếu chọn file mới, file cũ sẽ được thay thế sau khi lưu.</p>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 mt-4 pt-2 border-t border-gray-100 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={() => { if (!savingEdit) { setEditDocModalOpen(false); setEditDoc(null) } }}
                                        className="px-5 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 rounded-xl border border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-800 disabled:opacity-60 transition-all"
                                        disabled={savingEdit}
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={savingEdit}
                                        className="px-6 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-md shadow-blue-500/20 flex items-center gap-2 disabled:opacity-60 transition-all"
                                    >
                                        {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                                        <span>{savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

                {editStatusModalOpen && editingDoc && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 dark:bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-transparent dark:border-white/40">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                    <Shield className="w-5 h-5 text-amber-600 dark:text-amber-500" />
                                    Cập nhật trạng thái tài liệu
                                </h2>
                                <button
                                    onClick={() => { if (!updatingStatus) { setEditStatusModalOpen(false); setEditingDoc(null) } }}
                                    className="p-2 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="mb-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/40 p-3">
                                <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Số hiệu:</p>
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">{editingDoc.code}</p>
                                <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-2" title={editingDoc.summary}>{editingDoc.summary}</p>
                            </div>

                            <form onSubmit={handleUpdateStatus} className="space-y-4">
                                <div className="flex flex-col gap-3">
                                    <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">Chọn trạng thái hiển thị:</span>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setEditStatusValue('public')}
                                            className={`px-3.5 py-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                editStatusValue === 'public'
                                                    ? 'bg-green-50 border-green-500 text-green-700 dark:bg-green-500/20 dark:border-green-500 dark:text-green-300 shadow-sm ring-1 ring-green-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Globe className={`w-3.5 h-3.5 ${editStatusValue === 'public' ? 'text-green-600' : 'text-gray-400'}`} />
                                            <span>Công khai</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditStatusValue('internal')}
                                            className={`px-3.5 py-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                                editStatusValue === 'internal'
                                                    ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-500/20 dark:border-amber-500 dark:text-amber-300 shadow-sm ring-1 ring-amber-500/20'
                                                    : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/20 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <Lock className={`w-3.5 h-3.5 ${editStatusValue === 'internal' ? 'text-amber-600' : 'text-gray-400'}`} />
                                            <span>Nội bộ</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 mt-2">
                                    <button
                                        type="button"
                                        onClick={() => { if (!updatingStatus) { setEditStatusModalOpen(false); setEditingDoc(null) } }}
                                        className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-slate-300 rounded-xl border border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-800 disabled:opacity-60"
                                        disabled={updatingStatus}
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={updatingStatus}
                                        className="px-5 py-2 text-sm font-semibold text-white rounded-xl bg-amber-600 hover:bg-amber-700 flex items-center gap-2 disabled:opacity-60"
                                    >
                                        {updatingStatus && <Loader2 className="w-4 h-4 animate-spin" />}
                                        <span>Lưu trạng thái</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {showPreviewModal && previewDoc && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] bg-black/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-transparent dark:border-white/40">
                            <div className="flex items-center justify-between px-4 py-2.5 border-b shadow-sm bg-gray-50 dark:bg-slate-800 dark:border-white/40">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-500/10">
                                        <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{previewDoc.code}</p>
                                        <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-1">{previewDoc.summary}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowPreviewModal(false)}
                                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex-1 bg-gray-100 dark:bg-slate-950 p-2 md:p-4 overflow-auto overscroll-contain">
                                {previewLoading || !viewerReady ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="flex flex-col items-center gap-3 text-gray-600 dark:text-slate-400">
                                            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                            <span className="text-sm">Đang tải tài liệu...</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="w-full h-full bg-white dark:bg-slate-800 rounded-xl shadow overflow-hidden flex">
                                        {(() => {
                                            const extension = (previewDoc.fileExtension || previewDoc.fileOriginalName?.split('.').pop() || '')
                                                .toString()
                                                .replace('.', '')
                                                .toLowerCase()
                                            const isPdf = previewDoc.fileMimeType === 'application/pdf' || extension === 'pdf'
                                            const isImage = previewDoc.fileMimeType?.startsWith('image/')

                                            const blobUrl = previewUrl

                                            if (isPdf && DocViewer && AllRenderers) {
                                                return (
                                                    <DocViewer
                                                        prefetchMethod="GET"
                                                        documents={[{
                                                            uri: blobUrl,
                                                            fileName: previewDoc.fileOriginalName || previewDoc.code,
                                                            fileType: previewDoc.fileMimeType || undefined,
                                                        }]}
                                                        pluginRenderers={AllRenderers}
                                                        config={{
                                                            header: {
                                                                disableFileName: false,
                                                                disableHeader: false,
                                                            },
                                                            pdfVerticalScrollByDefault: true,
                                                        }}
                                                        style={{ height: '100%', width: '100%' }}
                                                    />
                                                )
                                            }

                                            if (!isPdf && isImage) {
                                                return (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-slate-900">
                                                        <img
                                                            src={blobUrl}
                                                            alt={previewDoc.fileOriginalName || previewDoc.code}
                                                            className="max-w-full max-h-full object-contain"
                                                        />
                                                    </div>
                                                )
                                            }

                                            return (
                                                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gray-50 dark:bg-slate-900 text-center">
                                                    <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                                        Không thể xem trực tiếp định dạng này trong trình duyệt.
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">
                                                        Vui lòng tải xuống và mở bằng phần mềm tương ứng (Word, Excel, PowerPoint, ...).
                                                    </p>
                                                    <button
                                                        onClick={() => {
                                                            handleDownload(previewDoc._id, previewDoc.fileOriginalName || previewDoc.code)
                                                        }}
                                                        className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                                                    >
                                                        Tải tài liệu xuống
                                                    </button>
                                                </div>
                                            )
                                        })()}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </div>
        </Layout>
    )
}