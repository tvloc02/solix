import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { ActionButton } from '../../components/ActionButtons'
import {
    AlertCircle,
    CloudUpload,
    Copy,
    Database,
    Download,
    Eye,
    FileCheck,
    FileText,
    FolderOpen,
    Loader2,
    Pencil,
    RefreshCw,
    Save,
    Search,
    Trash2,
    Upload,
    X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'

export default function AiChatbotDocsConfigPage() {
    const { user, isLoading } = useAuth()
    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])
    const isAdmin = normalizedRoles.includes('admin')

    const [uploadedFiles, setUploadedFiles] = useState([])
    const [filesLoading, setFilesLoading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [isDragging, setIsDragging] = useState(false)

    const [chunksModalOpen, setChunksModalOpen] = useState(false)
    const [selectedDoc, setSelectedDoc] = useState(null)
    const [chunks, setChunks] = useState([])
    const [chunksLoading, setChunksLoading] = useState(false)
    const [chunkQuery, setChunkQuery] = useState('')

    const [editingChunkId, setEditingChunkId] = useState(null)
    const [editHeading, setEditHeading] = useState('')
    const [editText, setEditText] = useState('')
    const [chunkSaving, setChunkSaving] = useState(false)
    const [reembeddingDocId, setReembeddingDocId] = useState(null)
    const [reembeddingAll, setReembeddingAll] = useState(false)

    const fileInputRef = useRef(null)

    const breadcrumbItems = [
        { name: 'Cấu hình AI', icon: Database },
        { name: 'Tri thức Chatbot', icon: Database }
    ]

    const loadKnowledgeFiles = async (showToast = false) => {
        setFilesLoading(true)
        try {
            const response = await apiMethods.aiChat.getKnowledgeList()
            if (response.data.success) {
                setUploadedFiles(response.data.files || [])
                if (showToast) toast.success('Đã đồng bộ dữ liệu')
            }
        } catch (error) {
            console.error('Error loading files:', error)
            if (showToast) toast.error('Không tải được danh sách tài liệu')
        } finally {
            setFilesLoading(false)
        }
    }

    useEffect(() => {
        if (isAdmin) {
            loadKnowledgeFiles(false)
        }
    }, [isAdmin])

    const handleFileUpload = async (files) => {
        if (!files || files.length === 0) return

        setUploadProgress(10)
        const formData = new FormData()
        Array.from(files).forEach((file) => formData.append('files', file))

        try {
            const uploadPromise = apiMethods.aiChat.processFile(formData)

            await toast.promise(uploadPromise, {
                loading: 'AI đang đọc và tạo embedding cho dữ liệu...',
                success: 'Đã nạp tài liệu thành công. Kho tri thức đã được cập nhật.',
                error: (err) => err.response?.data?.message || 'Lỗi xử lý tài liệu'
            })

            setUploadProgress(100)
            setTimeout(() => {
                loadKnowledgeFiles(true)
                setUploadProgress(0)
            }, 800)
        } catch (error) {
            console.error('Upload error:', error)
            setUploadProgress(0)
        }

        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    const onFileChange = (e) => {
        handleFileUpload(e.target.files)
    }

    const onDragOver = (e) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const onDragLeave = (e) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const onDrop = (e) => {
        e.preventDefault()
        setIsDragging(false)
        handleFileUpload(e.dataTransfer.files)
    }

    const handleDeleteKnowledge = async (fileId) => {
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa tài liệu AI',
            message: 'Bạn chắc chắn muốn xóa tài liệu này? AI sẽ không còn sử dụng thông tin trong tài liệu này để phản hồi.',
            confirmText: 'Xóa tài liệu',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await apiMethods.aiChat.deleteKnowledge(fileId)
            toast.success('Đã xóa tài liệu')
            loadKnowledgeFiles(false)
        } catch (error) {
            console.error('Delete knowledge error:', error)
            toast.error('Lỗi khi xóa tài liệu')
        }
    }

    const handleDownloadKnowledge = async (file) => {
        const id = file?.file_id
        if (!id) return
        try {
            toast.loading('Đang tải file...', { id: 'download-knowledge' })
            const response = await apiMethods.aiChat.downloadKnowledge(id)
            const blob = new Blob([response.data], { type: 'text/plain;charset=utf-8' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = file.filename || `tai_lieu_${id}.txt`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
            toast.success('Tải file thành công', { id: 'download-knowledge' })
        } catch (error) {
            console.error('Download knowledge error:', error)
            toast.error('Lỗi khi tải file tài liệu', { id: 'download-knowledge' })
        }
    }

    const handleReembedKnowledge = async (file) => {
        const id = file?.file_id
        if (!id || reembeddingDocId) return

        setReembeddingDocId(id)
        try {
            await toast.promise(
                apiMethods.aiChat.reembedKnowledge(id),
                {
                    loading: 'AI đang tạo embedding lại cho tài liệu...',
                    success: 'Đã tạo embedding lại cho tài liệu.',
                    error: (err) => err.response?.data?.message || 'Tạo embedding lại thất bại'
                }
            )

            await loadKnowledgeFiles(false)
            if (selectedDoc?.file_id === id) {
                await openChunksModal(file)
            }
        } catch (error) {
            console.error('Re-embed knowledge error:', error)
        } finally {
            setReembeddingDocId(null)
        }
    }

    const handleReembedAllKnowledge = async () => {
        if (reembeddingAll) return

        setReembeddingAll(true)
        try {
            await toast.promise(
                apiMethods.aiChat.reembedAllKnowledge(),
                {
                    loading: 'AI đang tạo embedding lại cho toàn bộ kho tri thức...',
                    success: (res) => {
                        const successCount = res?.data?.successCount ?? 0
                        const failedCount = res?.data?.failedCount ?? 0
                        return failedCount > 0
                            ? `Đã tạo embedding lại ${successCount} tài liệu, ${failedCount} tài liệu lỗi.`
                            : `Đã tạo embedding lại ${successCount} tài liệu.`
                    },
                    error: (err) => err.response?.data?.message || 'Tạo embedding lại cho kho tri thức thất bại'
                }
            )

            await loadKnowledgeFiles(false)
            if (selectedDoc?.file_id) {
                await openChunksModal(selectedDoc)
            }
        } catch (error) {
            console.error('Re-embed all knowledge error:', error)
        } finally {
            setReembeddingAll(false)
        }
    }

    const openChunksModal = async (file) => {
        const id = file?.file_id
        if (!id) return

        setSelectedDoc(file)
        setChunks([])
        setChunkQuery('')
        setEditingChunkId(null)
        setEditHeading('')
        setEditText('')
        setChunksModalOpen(true)
        setChunksLoading(true)

        try {
            const res = await apiMethods.aiChat.getKnowledgeChunks(id)
            const list = res.data?.chunks || []
            setChunks(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Load chunks error:', error)
            toast.error('Không tải được danh sách đoạn dữ liệu')
            setChunks([])
        } finally {
            setChunksLoading(false)
        }
    }

    const closeChunksModal = () => {
        setChunksModalOpen(false)
        setSelectedDoc(null)
        setChunks([])
        setChunkQuery('')
        setEditingChunkId(null)
        setEditHeading('')
        setEditText('')
    }

    const beginEditChunk = (chunk) => {
        const cid = chunk?.chunkId || chunk?._id
        if (!cid) return
        setEditingChunkId(cid)
        setEditHeading(String(chunk?.heading || ''))
        setEditText(String(chunk?.text || ''))
    }

    const cancelEditChunk = () => {
        setEditingChunkId(null)
        setEditHeading('')
        setEditText('')
    }

    const saveEditChunk = async (chunk) => {
        const knowledgeId = selectedDoc?.file_id
        const cid = chunk?.chunkId
        if (!knowledgeId || !cid) return

        const nextText = String(editText || '').trim()
        if (!nextText) {
            toast.error('Nội dung chunk không được để trống')
            return
        }

        setChunkSaving(true)
        try {
            const res = await apiMethods.aiChat.updateKnowledgeChunk(knowledgeId, cid, {
                heading: String(editHeading || ''),
                text: nextText,
            })

            const updated = res.data?.chunk
            if (updated) {
                setChunks((prev) => prev.map((c) => (c.chunkId === updated.chunkId ? { ...c, ...updated } : c)))
            }
            toast.success('Đã cập nhật chunk')
            cancelEditChunk()
        } catch (error) {
            console.error('Update chunk error:', error)
            toast.error(error.response?.data?.message || 'Cập nhật chunk thất bại')
        } finally {
            setChunkSaving(false)
        }
    }

    const filteredChunks = chunks.filter((chunk) => {
        const q = chunkQuery.trim().toLowerCase()
        if (!q) return true
        const heading = String(chunk.heading || '').toLowerCase()
        const text = String(chunk.text || '').toLowerCase()
        return heading.includes(q) || text.includes(q)
    })

    if (isLoading) return null

    if (!isAdmin) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 text-center border border-gray-100 dark:border-white/40">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">Truy cập bị từ chối</h3>
                    <p className="text-gray-500 dark:text-slate-400 mt-2">Bạn không có quyền quản lý tri thức Chatbot.</p>
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                <PageHeader
                    title="Cơ sở tri thức AI"
                    icon={Database}
                    actions={
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={RefreshCw}
                                label="Làm mới"
                                onClick={() => loadKnowledgeFiles(true)}
                                disabled={filesLoading}
                            />
                            <PageHeaderButton
                                variant="primary"
                                icon={Upload}
                                label="Nạp dữ liệu"
                                onClick={() => fileInputRef.current?.click()}
                            />
                        </>
                    }
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 overflow-hidden h-full flex flex-col">
                            <div className="p-6 border-b border-gray-100 dark:border-white/40 bg-gray-50/50 dark:bg-slate-800/50">
                                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-100 flex items-center">
                                    <CloudUpload className="h-5 w-5 mr-2 text-sky-600 dark:text-sky-400" />
                                    Nạp dữ liệu mới
                                </h3>
                            </div>
                            <div className="p-6 flex-1 flex flex-col justify-center">
                                <div
                                    onDragOver={onDragOver}
                                    onDragLeave={onDragLeave}
                                    onDrop={onDrop}
                                    className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
                                        isDragging
                                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/10 scale-105'
                                            : 'border-gray-200 dark:border-white/40 hover:border-sky-300 dark:hover:border-sky-500/50 hover:bg-gray-50 dark:hover:bg-white/5'
                                    }`}
                                >
                                    <div className="w-16 h-16 bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Upload className="w-8 h-8" />
                                    </div>
                                    <p className="text-gray-900 dark:text-slate-100 font-bold mb-2">Kéo thả file vào đây</p>
                                    <p className="text-gray-500 dark:text-slate-400 text-sm mb-6">Hỗ trợ PDF, DOC, DOCX, TXT, XLS, XLSX</p>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        multiple
                                        onChange={onFileChange}
                                        accept=".pdf,.doc,.docx,.txt,.xls,.xlsx"
                                        className="hidden"
                                    />
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500 text-white rounded-xl transition-all font-semibold shadow-sm hover:shadow w-full flex items-center justify-center"
                                    >
                                        <FolderOpen className="h-4 w-4 mr-2" />
                                        Chọn file từ máy
                                    </button>
                                </div>

                                {uploadProgress > 0 && (
                                    <div className="mt-6 animate-in fade-in slide-in-from-bottom-4">
                                        <div className="flex justify-between text-xs font-semibold text-sky-600 dark:text-sky-400 mb-2">
                                            <span>Đang xử lý...</span>
                                            <span>{uploadProgress}%</span>
                                        </div>
                                        <div className="w-full bg-gray-100 dark:bg-white/10 rounded-full h-2.5 overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-sky-400 to-sky-600 h-2.5 rounded-full transition-all duration-500 ease-out"
                                                style={{ width: `${uploadProgress}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-gray-400 dark:text-slate-500 mt-2 text-center">AI đang đọc hiểu nội dung file...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 overflow-hidden h-full flex flex-col">
                            <div className="p-6 border-b border-gray-100 dark:border-white/40 bg-gray-50/50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
                                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-100 flex items-center">
                                    <FileCheck className="h-5 w-5 mr-2 text-sky-600 dark:text-sky-400" />
                                    Tài liệu đã học
                                </h3>
                                <div className="flex items-center justify-end gap-2">
                                    <PageHeaderButton
                                        variant="secondary"
                                        icon={Database}
                                        label={reembeddingAll ? 'Đang xử lý...' : 'Embed lại tất cả'}
                                        disabled={reembeddingAll || uploadedFiles.length === 0}
                                        onClick={handleReembedAllKnowledge}
                                    />
                                    <PageHeaderButton
                                        variant="secondary"
                                        icon={RefreshCw}
                                        disabled={filesLoading}
                                        onClick={() => loadKnowledgeFiles(true)}
                                        title="Làm mới danh sách"
                                    />
                                </div>
                            </div>

                            <div className="flex-1 p-6 overflow-y-auto max-h-[600px] custom-scrollbar">
                                {filesLoading && uploadedFiles.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-48">
                                        <Loader2 className="w-8 h-8 text-sky-600 dark:text-sky-400 animate-spin mb-3" />
                                        <p className="text-gray-400 dark:text-slate-500 text-sm">Đang đồng bộ dữ liệu...</p>
                                    </div>
                                ) : uploadedFiles.length === 0 ? (
                                    <div className="text-center py-12 border-2 border-dashed border-gray-100 dark:border-white/40 rounded-xl bg-gray-50 dark:bg-white/5">
                                        <Database className="w-12 h-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                                        <p className="text-gray-500 dark:text-slate-400 font-medium">Chưa có tài liệu tri thức nào.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {uploadedFiles.map((file, index) => {
                                            const isCurrentReembedding = reembeddingDocId === file.file_id

                                            return (
                                                <div
                                                    key={index}
                                                    className="group flex items-center justify-between gap-4 p-4 bg-white dark:bg-slate-950 border border-gray-100 dark:border-white/40 rounded-xl hover:border-sky-300 dark:hover:border-sky-500/30 hover:shadow-md transition-all duration-200"
                                                >
                                                    <div className="flex items-center min-w-0 gap-4">
                                                        <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400 flex-shrink-0">
                                                            <FileText className="w-5 h-5" />
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => openChunksModal(file)}
                                                            className="min-w-0 text-left group/title"
                                                            title="Xem các đoạn dữ liệu đã tách"
                                                        >
                                                            <p className="text-sm font-bold text-gray-800 dark:text-slate-100 group-hover/title:text-sky-600 dark:group-hover/title:text-sky-400 transition-colors truncate pr-4" title={file.filename}>
                                                                {file.filename}
                                                            </p>
                                                            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
                                                                <span className="bg-gray-100 dark:bg-white/10 px-2 py-0.5 rounded text-[10px] font-mono">
                                                                    ID: {file.file_id?.slice(0, 8)}
                                                                </span>
                                                                {file.createdAt && (
                                                                    <span>• {new Date(file.createdAt).toLocaleDateString('vi-VN')}</span>
                                                                )}
                                                            </div>
                                                        </button>
                                                    </div>

                                                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                                                        <ActionButton
                                                            icon={Eye}
                                                            variant="view"
                                                            size="sm"
                                                            onClick={() => openChunksModal(file)}
                                                            title="Xem chi tiết các đoạn tri thức"
                                                        />
                                                        <ActionButton
                                                            icon={Download}
                                                            variant="primary"
                                                            size="sm"
                                                            onClick={() => handleDownloadKnowledge(file)}
                                                            title="Tải file về máy"
                                                        />
                                                        <ActionButton
                                                            icon={Database}
                                                            variant="primary"
                                                            size="sm"
                                                            onClick={() => handleReembedKnowledge(file)}
                                                            disabled={isCurrentReembedding || reembeddingAll}
                                                            title="Tạo embedding lại cho tài liệu này"
                                                        />
                                                        <ActionButton
                                                            icon={Trash2}
                                                            variant="delete"
                                                            size="sm"
                                                            onClick={() => handleDeleteKnowledge(file.file_id)}
                                                            title="Xóa khỏi kho tri thức"
                                                        />
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {chunksModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-transparent dark:border-white/40">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-800">
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">
                                    {selectedDoc?.filename || 'Chi tiết các đoạn dữ liệu'}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-slate-400 font-mono">ID: {selectedDoc?.file_id}</p>
                            </div>
                            <button
                                onClick={closeChunksModal}
                                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-4 border-b border-gray-100 dark:border-white/40 bg-white dark:bg-slate-900">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <div className="relative w-full sm:flex-1">
                                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        value={chunkQuery}
                                        onChange={(e) => setChunkQuery(e.target.value)}
                                        placeholder="Tìm trong tiêu đề hoặc nội dung chunk..."
                                        className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/40 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-gray-900 dark:text-slate-100"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleReembedKnowledge(selectedDoc)}
                                    disabled={!selectedDoc?.file_id || reembeddingDocId === selectedDoc?.file_id || reembeddingAll}
                                    className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-sky-500 text-white hover:bg-sky-600 active:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-xs font-semibold whitespace-nowrap shadow-xs"
                                >
                                    <Database className={`h-4 w-4 mr-1.5 ${reembeddingDocId === selectedDoc?.file_id ? 'animate-pulse' : ''}`} />
                                    Embed lại tài liệu này
                                </button>
                                <div className="text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                                    Tổng: <span className="font-semibold text-gray-800 dark:text-slate-200">{chunks.length}</span>
                                    {' '}• Hiển thị: <span className="font-semibold text-gray-800 dark:text-slate-200">{filteredChunks.length}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 bg-[#fafafa] dark:bg-slate-950/50 custom-scrollbar">
                            {chunksLoading ? (
                                <div className="flex flex-col items-center justify-center h-48">
                                    <Loader2 className="w-8 h-8 text-sky-600 dark:text-sky-400 animate-spin mb-3" />
                                    <p className="text-gray-400 dark:text-slate-500 text-sm">Đang tải các đoạn dữ liệu...</p>
                                </div>
                            ) : filteredChunks.length === 0 ? (
                                <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900">
                                    <FileText className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-2" />
                                    <p className="text-gray-500 dark:text-slate-400 font-medium">Không có đoạn nào phù hợp.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {filteredChunks.map((chunk) => {
                                        const isEditing = editingChunkId === (chunk.chunkId || chunk._id)

                                        return (
                                            <div key={chunk.chunkId || chunk._id} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/40 rounded-xl p-4 shadow-sm hover:border-sky-300 dark:hover:border-sky-500/30 transition-all">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-mono text-gray-500 dark:text-slate-400">
                                                                Chunk {typeof chunk.chunkIndex === 'number' ? chunk.chunkIndex + 1 : chunk.chunkIndex}
                                                                {chunk.heading ? <span className="ml-2 font-semibold text-gray-700 dark:text-slate-300">• {chunk.heading}</span> : ''}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {isEditing ? (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        disabled={chunkSaving}
                                                                        onClick={() => saveEditChunk(chunk)}
                                                                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-sky-300 bg-sky-500 text-white hover:bg-sky-600 transition-colors disabled:opacity-60 shadow-xs"
                                                                    >
                                                                        {chunkSaving ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Save className="w-3 h-3 mr-1.5" />}
                                                                        Lưu
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={chunkSaving}
                                                                        onClick={cancelEditChunk}
                                                                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-60"
                                                                    >
                                                                        <X className="w-3 h-3 mr-1.5" />
                                                                        Hủy
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => beginEditChunk(chunk)}
                                                                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                                                    >
                                                                        <Pencil className="w-3 h-3 mr-1.5" />
                                                                        Sửa
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={async () => {
                                                                            try {
                                                                                await navigator.clipboard.writeText(String(chunk.text || ''))
                                                                                toast.success('Đã sao chép nội dung chunk')
                                                                            } catch {
                                                                                toast.error('Sao chép thất bại')
                                                                            }
                                                                        }}
                                                                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-white/40 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                                                    >
                                                                        <Copy className="w-3 h-3 mr-1.5" />
                                                                        Copy
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {isEditing ? (
                                                        <div className="mt-3 space-y-3">
                                                            <input
                                                                value={editHeading}
                                                                onChange={(e) => setEditHeading(e.target.value)}
                                                                placeholder="Tiêu đề chunk (tùy chọn)"
                                                                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/40 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-gray-900 dark:text-slate-100"
                                                            />
                                                            <textarea
                                                                value={editText}
                                                                onChange={(e) => setEditText(e.target.value)}
                                                                rows={10}
                                                                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/40 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-gray-900 dark:text-slate-100 resize-y"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <pre className="mt-2 whitespace-pre-wrap text-sm text-gray-800 dark:text-slate-300 leading-relaxed font-sans">{chunk.text}</pre>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    )
}
