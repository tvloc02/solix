import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { formatDate, formatFileSize, getLocalStorage } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    FileText,
    Upload,
    Link2,
    Download,
    Trash2,
    RefreshCw,
    File as FileIcon,
    FileImage,
    FileSpreadsheet,
    Presentation,
    Loader2,
    ArrowLeft,
    Sparkles,
    X,
    Eye,
    CheckCircle,
    BookOpen,
    Cpu,
    User,
    Clock,
    GraduationCap,
    Layers,
    Target
} from 'lucide-react'

import { ActionButton } from '../../components/ActionButtons'

// ✅ Lazy load DocViewer - nó nặng 200KB+
let DocViewer = null
let DocViewerRenderers = null
let AllRenderers = null // Will be set when loaded
const loadDocViewer = async () => {
    if (!DocViewer) {
        const module = await import("@cyntler/react-doc-viewer")
        DocViewer = module.default
        DocViewerRenderers = module.DocViewerRenderers
        AllRenderers = DocViewerRenderers

        // Load PDF.js worker
        const { pdfjs } = await import('react-pdf')
        pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
    return { DocViewer, DocViewerRenderers }
}

export default function FilesPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()
    const { evidenceId } = router.query
    const resolvedEvidenceId = Array.isArray(evidenceId) ? evidenceId[0] : evidenceId

    const [loading, setLoading] = useState(true)
    const [evidence, setEvidence] = useState(null)
    const [files, setFiles] = useState([])

    const [uploading, setUploading] = useState(false)
    const [showLinkModal, setShowLinkModal] = useState(false)
    const [linkSaving, setLinkSaving] = useState(false)
    const [linkForm, setLinkForm] = useState({ url: '', description: '', summary: '' })
    const [showPreviewModal, setShowPreviewModal] = useState(false)
    const [previewFile, setPreviewFile] = useState(null)
    const [previewLoading, setPreviewLoading] = useState(false)
    const [previewDataUri, setPreviewDataUri] = useState(null)

    // States cho content và summary
    const [showContentModal, setShowContentModal] = useState(false)
    const [fileContent, setFileContent] = useState(null)
    const [contentLoading, setContentLoading] = useState(false)

    const [summaryEditing, setSummaryEditing] = useState(false)
    const [summaryDraft, setSummaryDraft] = useState('')
    const [summarySaving, setSummarySaving] = useState(false)
    const [summaryPolling, setSummaryPolling] = useState(false)

    const userRoles = Array.isArray(user?.roles) ? user.roles : []
    const isAdminOnly = userRoles.includes('admin')
        && !userRoles.some(r => ['manager', 'reporter', 'evaluator'].includes(r))
    const isManager = userRoles.includes('manager')
    const isReporter = userRoles.includes('reporter')

    const [canUploadFromTask, setCanUploadFromTask] = useState(false)
    const [checkingUploadPermission, setCheckingUploadPermission] = useState(false)
    const currentUserId = user?._id?.toString()

    const authToken = typeof window !== 'undefined' ? getLocalStorage('token') : null;

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        if (user && resolvedEvidenceId) {
            fetchData(resolvedEvidenceId)
            return
        }

        if (user && !resolvedEvidenceId) {
            setLoading(false)
        }
    }, [user, resolvedEvidenceId])

    const breadcrumbItems = [
        { name: 'Quản lý minh chứng', href: '/evidence/evidence-management', icon: ArrowLeft },
        { name: 'Files đính kèm', icon: FileIcon }
    ]

    const fetchData = async (id) => {
        try {
            setLoading(true)
            const response = await apiMethods.evidences.getById(id)
            const payload = response?.data
            const data = payload?.data?.data
                ? payload.data.data
                : (payload?.data ? payload.data : payload)

            setEvidence(data)
            setFiles(Array.isArray(data?.files) ? data.files : [])

            setCanUploadFromTask(false)
            if (isReporter && data) {
                const getIdString = (value) => {
                    if (!value) return ''
                    if (typeof value === 'string') return value
                    if (typeof value === 'object') return String(value._id || value.id || '')
                    return ''
                }

                const standardId = getIdString(data.standardId)
                const criteriaId = getIdString(data.criteriaId)

                if (criteriaId && standardId) {
                    setCheckingUploadPermission(true)
                    try {
                        const taskRes = await apiMethods.tasks.getByCriteria(criteriaId)
                        const tasksData = taskRes.data?.data || taskRes.data || []
                        const tasks = Array.isArray(tasksData) ? tasksData : (tasksData.tasks || [])

                        const hasTask = tasks.some((t) => {
                            const tStandardId = getIdString(t.standardId)
                            const tCriteriaId = getIdString(t.criteriaId)
                            const type = t.reportType

                            return (type === 'criteria' && tCriteriaId && tCriteriaId === criteriaId)
                                || (type === 'standard' && tStandardId && tStandardId === standardId)
                        })

                        setCanUploadFromTask(hasTask)
                    } catch (err) {
                        setCanUploadFromTask(false)
                    } finally {
                        setCheckingUploadPermission(false)
                    }
                }
            }
        } catch (error) {
            console.error('Fetch data error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu')
        } finally {
            setLoading(false)
        }
    }

    const fetchFileContent = async (fileId) => {
        setContentLoading(true)
        setFileContent(null)
        setShowContentModal(true)

        setSummaryEditing(false)
        setSummaryDraft('')
        setSummarySaving(false)

        try {
            const response = await apiMethods.files.getContent(fileId)
            if (response.data?.success) {
                const data = response.data.data
                setFileContent(data)
                setSummaryDraft(String(data?.summary || ''))
                if (data?.processStatus === 'processing') {
                    setSummaryPolling(true)
                }
            } else {
                toast.error('Không thể lấy nội dung file')
                setShowContentModal(false)
            }
        } catch (error) {
            console.error('Fetch content error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi lấy nội dung file')
            setShowContentModal(false)
        } finally {
            setContentLoading(false)
        }
    }

    const startSummarize = async () => {
        const targetId = fileContent?._id
        if (!targetId) return

        try {
            await apiMethods.files.summarize(targetId)
            toast.success('Đang tóm tắt bằng AI...')
            setSummaryEditing(false)
            setSummaryPolling(true)
        } catch (e) {
            console.error('Summarize error:', e)
            toast.error(e.response?.data?.message || 'Không thể tóm tắt')
        }
    }

    const saveSummary = async () => {
        const targetId = fileContent?._id
        if (!targetId) return

        const next = String(summaryDraft || '').trim()
        if (!next) {
            toast.error('Tóm tắt không được để trống')
            return
        }

        setSummarySaving(true)
        try {
            const res = await apiMethods.files.updateSummary(targetId, next)
            const updated = res.data?.data?.summary
            setFileContent((prev) => prev ? { ...prev, summary: updated ?? next } : prev)
            toast.success('Đã lưu tóm tắt')
            setSummaryEditing(false)
        } catch (e) {
            console.error('Update summary error:', e)
            toast.error(e.response?.data?.message || 'Lưu tóm tắt thất bại')
        } finally {
            setSummarySaving(false)
        }
    }

    const cancelSummaryEdit = () => {
        setSummaryDraft(String(fileContent?.summary || ''))
        setSummaryEditing(false)
    }

    useEffect(() => {
        if (!showContentModal) {
            setSummaryPolling(false)
            return
        }

        if (!summaryPolling) return

        const targetId = fileContent?._id
        if (!targetId) return

        let alive = true
        const tick = async () => {
            try {
                const res = await apiMethods.files.getContent(targetId)
                const data = res.data?.data
                if (alive && data) {
                    setFileContent((prev) => ({ ...(prev || {}), ...data }))
                    if (data.processStatus !== 'processing') {
                        setSummaryDraft(String(data.summary || ''))
                        setSummaryPolling(false)
                    }
                }
            } catch {
                // ignore
            }
        }

        const interval = setInterval(tick, 1200)
        tick()

        return () => {
            alive = false
            clearInterval(interval)
        }
    }, [showContentModal, summaryPolling, fileContent?._id])

    const reprocessFile = async (fileId) => {
        try {
            const response = await apiMethods.files.reprocess(fileId)
            if (response.data?.success) {
                toast.success('Đang xử lý lại file...')
                // Refresh sau 3 giây
                setTimeout(() => {
                    if (resolvedEvidenceId) fetchData(resolvedEvidenceId)
                }, 3000)
            }
        } catch (error) {
            toast.error('Lỗi khi xử lý lại file')
        }
    }

    // Xử lý preview cho PDF
    const previewPdfFile = (streamUrl) => {
        const docs = [{
            uri: streamUrl,
            fileName: previewFile.originalName,
            fileType: 'application/pdf',
        }];

        return (
            <div className="w-full h-full min-h-[500px] bg-white shadow-lg">
                <DocViewer
                    prefetchMethod="GET"
                    documents={docs}
                    pluginRenderers={AllRenderers}
                    requestHeaders={{
                        Authorization: `Bearer ${authToken}`,
                    }}
                    config={{
                        header: {
                            disableFileName: true,
                            disableHeader: true,
                        },
                        pdfVerticalScrollByDefault: true,
                        pdfZoom: {
                            defaultZoom: 0.8,
                            zoomJump: 0.2,
                        },
                    }}
                    style={{ height: "100%", width: "100%" }}
                />
            </div>
        );
    };

    // Xử lý preview cho Excel
    const previewExcelFile = (streamUrl) => {
        const docs = [{ uri: streamUrl, fileName: previewFile.originalName }];
        return (
            <div className="w-full h-full min-h-[500px] bg-white shadow-lg">
                <DocViewer
                    prefetchMethod="GET"
                    documents={docs}
                    pluginRenderers={AllRenderers}
                    requestHeaders={{
                        Authorization: `Bearer ${authToken}`,
                    }}
                    config={{
                        header: {
                            disableFileName: true,
                            disableHeader: true,
                        },
                    }}
                    style={{ height: "100%", width: "100%" }}
                />
            </div>
        );
    };

    // Xử lý preview cho Word
    const previewWordFile = (streamUrl) => {
        const docs = [{ uri: streamUrl, fileName: previewFile.originalName }];
        return (
            <div className="w-full h-full min-h-[500px] bg-white shadow-lg">
                <DocViewer
                    prefetchMethod="GET"
                    documents={docs}
                    pluginRenderers={AllRenderers}
                    requestHeaders={{
                        Authorization: `Bearer ${authToken}`,
                    }}
                    config={{
                        header: {
                            disableFileName: true,
                            disableHeader: true,
                        },
                    }}
                    style={{ height: "100%", width: "100%" }}
                />
            </div>
        );
    };

    // Xử lý preview cho ảnh
    const previewImageFile = (dataUri) => {
        return (
            <div className="w-full h-full min-h-[500px] bg-gray-200 shadow-lg flex items-center justify-center p-4">
                <img
                    src={dataUri}
                    alt={previewFile.originalName}
                    className="max-w-full max-h-full object-contain"
                />
            </div>
        );
    };

    // Xử lý preview cho Text/CSV
    const previewTextFile = (dataUri) => {
        return (
            <div className="w-full h-full min-h-[500px] bg-white shadow-lg p-6 overflow-y-auto">
                <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm whitespace-pre-wrap break-words">
                    {atob(dataUri.split(',')[1])}
                </div>
            </div>
        );
    };

    const fetchAndDisplayFile = useCallback(async (file) => {
        setPreviewDataUri(null);
        setPreviewLoading(true);
        setPreviewFile(file);
        setShowPreviewModal(true);

        const fileExtension = file.extension?.replace('.', '')?.toLowerCase() || file.originalName.split('.').pop()?.toLowerCase();

        const isOfficeFile = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(fileExtension);
        const isPdfFile = file.mimeType === 'application/pdf';
        const isImageFile = file.mimeType?.startsWith('image/');
        const isTextFile = ['txt', 'csv'].includes(fileExtension);

        // Lazy load DocViewer khi cần preview
        if (isOfficeFile || isPdfFile) {
            try {
                await loadDocViewer()
            } catch (error) {
                console.error('Error loading DocViewer:', error)
                toast.error('Lỗi khi tải công cụ xem file')
                setPreviewLoading(false)
                return
            }
        }

        // Dùng stream URL cho PDF, Office files
        if (isOfficeFile || isPdfFile) {
            const streamUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/files/stream/${file._id}`;
            setPreviewDataUri(streamUrl);
            setPreviewLoading(false);
            return;
        }

        // Các file khác convert thành data URI
        try {
            const response = await apiMethods.files.stream(file._id);
            const blob = new Blob([response.data], { type: file.mimeType });

            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = () => {
                setPreviewDataUri(reader.result);
                setPreviewLoading(false);
            };
            reader.onerror = (e) => {
                console.error("FileReader error:", e);
                toast.error("Lỗi khi đọc file.");
                setPreviewLoading(false);
            }

        } catch (error) {
            console.error('File fetch for preview error:', error);
            const errorMessage = error.response?.data?.message || "Lỗi server: Không thể tải nội dung file.";
            toast.error(errorMessage);
            setPreviewLoading(false);
            setPreviewFile(null);
            setShowPreviewModal(false);
        }
    }, [authToken]);

    const handlePreviewClick = (file) => {
        if (file?.sourceType === 'link' && file?.url) {
            window.open(file.url, '_blank', 'noopener,noreferrer')
            return
        }
        fetchAndDisplayFile(file);
    }

    const isFileViewable = (file) => {
        if (!file) return false;

        const viewableMimes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'text/plain',
            'text/csv',
            'application/vnd.oasis.opendocument.text',
            'application/vnd.oasis.opendocument.spreadsheet'
        ];

        if (file.mimeType?.startsWith('image/')) return true;
        const extension = file.originalName.split('.').pop()?.toLowerCase();
        if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'pdf', 'txt', 'csv'].includes(extension)) return true;

        return viewableMimes.includes(file.mimeType);
    };

    const handleFileSelect = (e) => {
        const selectedFiles = Array.from(e.target.files)
        if (selectedFiles.length > 0) {
            handleUpload(selectedFiles)
        }
        e.target.value = ''
    }

    const handleUpload = async (filesToUpload) => {
        if (filesToUpload.length > 10) {
            toast.error('Chỉ được upload tối đa 10 files mỗi lần')
            return
        }

        const maxSize = 50 * 1024 * 1024
        const oversizedFiles = filesToUpload.filter(file => file.size > maxSize)
        if (oversizedFiles.length > 0) {
            toast.error(`File "${oversizedFiles[0].name}" vượt quá 50MB`)
            return
        }

        setUploading(true)

        try {
            const response = await apiMethods.files.uploadMultiple(filesToUpload, resolvedEvidenceId)

            if (response.data?.success) {
                const savedFilesCount = response.data.data?.length || 0
                toast.success(`Upload thành công ${savedFilesCount} file. Đang xử lý nội dung...`)
                if (resolvedEvidenceId) fetchData(resolvedEvidenceId)
            } else {
                toast.error(response.data?.message || 'Upload thất bại')
            }

        } catch (error) {
            console.error('Upload error:', error)
            const errorMessage = error.response?.data?.message || 'Lỗi khi upload file'
            toast.error(errorMessage)
        } finally {
            setUploading(false)
        }
    }

    const handleDownload = async (fileId, fileName) => {
        try {
            const f = files.find(x => x?._id === fileId)
            if (f?.sourceType === 'link' && f?.url) {
                window.open(f.url, '_blank', 'noopener,noreferrer')
                return
            }
            const response = await apiMethods.files.download(fileId)
            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', fileName)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
            toast.success('Tải file thành công')
        } catch (error) {
            console.error('Download error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tải file')
        }
    }

    const handleDelete = async (fileId, uploadedBy) => {
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa tệp tin',
            message: 'Bạn có chắc chắn muốn xóa file này? Hành động này không thể hoàn tác.',
            confirmText: 'Xóa file',
            type: 'danger'
        })
        if (!confirmed) {
            return
        }

        const isUploader = currentUserId && uploadedBy && uploadedBy.toString() === currentUserId
        const hasManagerRole = isManager
        const canDelete = !isAdminOnly && (hasManagerRole || isUploader)

        if (!canDelete) {
            toast.error('Bạn không có quyền xóa file này.')
            return
        }

        try {
            const response = await apiMethods.files.delete(fileId)
            if (response.data?.success) {
                toast.success(response.data.message || 'Xóa file thành công')
                if (resolvedEvidenceId) fetchData(resolvedEvidenceId)
            }
        } catch (error) {
            console.error('Delete error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi xóa file')
        }
    }

    const getFileIcon = (mimeType) => {
        if (mimeType?.startsWith('image/')) {
            return <FileImage className="h-8 w-8 text-blue-500" />
        } else if (mimeType?.includes('spreadsheet') || mimeType?.includes('excel')) {
            return <FileSpreadsheet className="h-8 w-8 text-green-500" />
        } else if (mimeType?.includes('presentation') || mimeType?.includes('powerpoint')) {
            return <Presentation className="h-8 w-8 text-orange-500" />
        } else if (mimeType?.includes('pdf')) {
            return <FileText className="h-8 w-8 text-red-500" />
        }
        return <FileIcon className="h-8 w-8 text-gray-500" />
    }

    const openCreateLinkModal = () => {
        setLinkForm({ url: '', description: '', summary: '' })
        setShowLinkModal(true)
    }

    const submitCreateLink = async () => {
        const url = String(linkForm.url || '').trim()
        const description = String(linkForm.description || '').trim()
        const summary = String(linkForm.summary || '').trim()

        if (!url) {
            toast.error('Link không được để trống')
            return
        }
        if (!summary) {
            toast.error('Tóm tắt không được để trống')
            return
        }

        setLinkSaving(true)
        try {
            await apiMethods.files.createLink(resolvedEvidenceId, { url, description, summary })
            toast.success('Đã thêm link và vector hóa')
            setShowLinkModal(false)
            if (resolvedEvidenceId) fetchData(resolvedEvidenceId)
        } catch (e) {
            console.error('Create link error:', e)
            toast.error(e.response?.data?.message || 'Thêm link thất bại')
        } finally {
            setLinkSaving(false)
        }
    }

    if (isLoading) {
        return <Loading fullScreen message="Đang tải danh sách tệp minh chứng" />
    }

    if (!user) {
        return null
    }

    if (!resolvedEvidenceId) {
        return (
            <Layout title="Files minh chứng" breadcrumbItems={breadcrumbItems}>
                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-6 dark:bg-yellow-500/10 dark:border-yellow-500/30">
                    <p className="text-yellow-800 dark:text-yellow-300 font-medium">Vui lòng chọn minh chứng để quản lý files</p>
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Quản lý Files"
                    subtitle={evidence?.code ? `${evidence.code} - ${evidence?.name || ''}` : ''}
                    icon={FileIcon}
                    actions={
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={ArrowLeft}
                                label="Quay lại"
                                onClick={() => {
                                    if (typeof window !== 'undefined' && window.history.length > 1) {
                                        router.back()
                                    } else {
                                        router.push('/evidence/evidence-management')
                                    }
                                }}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={RefreshCw}
                                label="Làm mới"
                                disabled={loading}
                                onClick={() => fetchData(resolvedEvidenceId)}
                            />
                            {(!isAdminOnly && (isManager || (isReporter && canUploadFromTask))) && (
                                <>
                                    <label className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white text-xs sm:text-sm font-semibold shadow-xs hover:shadow transition-all ${uploading || checkingUploadPermission ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                                        <Upload size={16} strokeWidth={2.5} />
                                        <span>{uploading ? 'Đang upload...' : 'Upload files'}</span>
                                        <input
                                            type="file"
                                            multiple
                                            onChange={handleFileSelect}
                                            disabled={uploading || checkingUploadPermission}
                                            className="hidden"
                                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                        />
                                    </label>
                                    <PageHeaderButton
                                        variant="secondary"
                                        icon={Link2}
                                        label="Thêm link"
                                        disabled={checkingUploadPermission}
                                        onClick={openCreateLinkModal}
                                    />
                                </>
                            )}
                        </>
                    }
                />

                <div className="flex flex-wrap gap-4 items-stretch">
                    <button
                        type="button"
                        className="flex items-center gap-3 px-5 py-4 rounded-2xl border-2 border-blue-500 bg-white dark:bg-blue-500/10 dark:border-blue-500/30 text-blue-900 dark:text-slate-100 shadow-sm flex-1 min-w-[240px]"
                    >
                        <div className="w-10 h-10 aspect-square shrink-0 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-sm">
                            <GraduationCap className="w-5 h-5 shrink-0" />
                        </div>
                        <div className="text-left min-w-0">
                            <p className="text-sm font-semibold truncate">Chu kỳ</p>
                            <p className="text-xs text-blue-900/80 dark:text-blue-300/80 truncate mt-0.5">
                                {(() => {
                                    const name = evidence?.academicYearId?.name || evidence?.academicYear?.name
                                    const code = evidence?.academicYearId?.code || evidence?.academicYear?.code
                                    if (!name && !code) return '---'
                                    if (name && code) return `${name} (${code})`
                                    return name || code
                                })()}
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="flex items-center gap-3 px-5 py-4 rounded-2xl border-2 border-blue-500 bg-white dark:bg-blue-500/10 dark:border-blue-500/30 text-blue-900 dark:text-slate-100 shadow-sm flex-1 min-w-[240px]"
                    >
                        <div className="w-10 h-10 aspect-square shrink-0 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-sm">
                            <Clock className="w-5 h-5 shrink-0" />
                        </div>
                        <div className="text-left min-w-0">
                            <p className="text-sm font-semibold truncate">Giai đoạn</p>
                            <p className="text-xs text-blue-900/80 dark:text-blue-300/80 truncate mt-0.5">
                                {evidence?.criteriaId?.programSubCycleId?.name
                                    || evidence?.standardId?.programSubCycleId?.name
                                    || evidence?.programSubCycleId?.name
                                    || '---'}
                            </p>
                        </div>
                    </button>

                    {/* Tiêu chuẩn: mã + tên */}
                    <button
                        type="button"
                        className="flex items-center gap-3 px-5 py-4 rounded-2xl border-2 border-blue-500 bg-white dark:bg-blue-500/10 dark:border-blue-500/30 text-blue-900 dark:text-slate-100 shadow-sm flex-1 min-w-[240px]"
                    >
                        <div className="w-10 h-10 aspect-square shrink-0 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-sm">
                            <Target className="w-5 h-5 shrink-0" />
                        </div>
                        <div className="text-left min-w-0">
                            <p className="text-sm font-semibold truncate">Tiêu chuẩn</p>
                            <p className="text-xs text-blue-900/80 dark:text-blue-300/80 truncate mt-0.5">
                                {(() => {
                                    const code = evidence?.standardId?.code || evidence?.standard?.code || evidence?.standardCode;
                                    const name = evidence?.standardId?.name || evidence?.standard?.name || evidence?.standardName;
                                    if (!code && !name) return '---';
                                    if (code && name) return `${code} - ${name}`;
                                    return code || name;
                                })()}
                            </p>
                        </div>
                    </button>

                    {/* Tiêu chí: mã + tên */}
                    <button
                        type="button"
                        className="flex items-center gap-3 px-5 py-4 rounded-2xl border-2 border-blue-500 bg-white dark:bg-blue-500/10 dark:border-blue-500/30 text-blue-900 dark:text-slate-100 shadow-sm flex-1 min-w-[240px]"
                    >
                        <div className="w-10 h-10 aspect-square shrink-0 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-sm">
                            <CheckCircle className="w-5 h-5 shrink-0" />
                        </div>
                        <div className="text-left min-w-0">
                            <p className="text-sm font-semibold truncate">Tiêu chí</p>
                            <p className="text-xs text-blue-900/80 dark:text-blue-300/80 truncate mt-0.5">
                                {(() => {
                                    const code = evidence?.criteriaId?.code || evidence?.criteria?.code || evidence?.criteriaCode;
                                    const name = evidence?.criteriaId?.name || evidence?.criteria?.name || evidence?.criteriaName;
                                    if (!code && !name) return '---';
                                    if (code && name) return `${code} - ${name}`;
                                    return code || name;
                                })()}
                            </p>
                        </div>
                    </button>
                </div>

                {loading ? (
                    <div className="flex flex-col justify-center items-center py-16">
                        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                        <p className="text-gray-600 dark:text-slate-300 font-medium">Đang tải dữ liệu...</p>
                    </div>
                ) : (
                    <>
                        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-300 dark:border-slate-700 overflow-x-auto">
                                <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-900 border-b border-gray-200 dark:border-white/40">
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100 flex items-center">
                                        <Sparkles className="h-5 w-5 mr-2" />
                                        Danh sách files ({files.length})
                                    </h3>
                                </div>

                                <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
                                    <thead className="bg-gray-50 dark:bg-slate-800">
                                        <tr>
                                            <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase w-12 border-r border-gray-200 dark:border-white/40">STT</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border-r border-gray-200 dark:border-white/40">Tên file</th>
                                            <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 dark:text-slate-300 uppercase min-w-[180px] border-r border-gray-200 dark:border-white/40">Người upload</th>
                                            <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase min-w-[100px] border-r border-gray-200 dark:border-white/40">Kích thước</th>
                                            <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase min-w-[150px] border-r border-gray-200 dark:border-white/40">Ngày upload</th>
                                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase min-w-[220px]">Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-white/10">
                                        {files.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="p-16 text-center text-gray-500 dark:text-slate-400">
                                                    Chưa có file nào được upload.
                                                </td>
                                            </tr>
                                        ) : (
                                            files.map((file, index) => {
                                                const isUploader = currentUserId && file.uploadedBy?._id?.toString() === currentUserId
                                                const hasManagerRole = isManager
                                                const canDelete = !isAdminOnly && (hasManagerRole || isUploader)

                                                return (
                                                    <tr key={file._id} className="hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors">
                                                        <td className="px-2 py-4 text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/40">{index + 1}</td>
                                                        <td className="px-6 py-4 border-r border-gray-200 dark:border-white/40">
                                                            <div className="flex items-center space-x-3">
                                                                {getFileIcon(file.mimeType)}
                                                                <div>
                                                                    {file?.sourceType === 'link' && file?.url ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => window.open(file.url, '_blank', 'noopener,noreferrer')}
                                                                            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-2"
                                                                            title={file.originalName}
                                                                        >
                                                                            <Link2 className="w-4 h-4" />
                                                                            <span className="break-all">{file.originalName}</span>
                                                                        </button>
                                                                    ) : (
                                                                        <div className="text-sm font-semibold text-gray-900 dark:text-slate-100" title={file.originalName}>
                                                                            {file.originalName}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td className="px-3 py-4 text-left border-r border-gray-200 dark:border-white/40">
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center text-sm font-medium text-gray-900 dark:text-slate-200">
                                                                    <User className="w-3 h-3 mr-1 text-gray-400 dark:text-slate-500" />
                                                                    {file.uploadedBy?.fullName || 'N/A'}
                                                                </div>
                                                                {file.uploadedBy?.email && (
                                                                    <div className="text-xs text-gray-500 dark:text-slate-400 ml-4">
                                                                        {file.uploadedBy.email}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>

                                                        <td className="px-3 py-4 text-center text-sm text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/40">
                                                            {formatFileSize(file.size)}
                                                        </td>
                                                        <td className="px-3 py-4 text-center text-xs font-medium text-gray-600 dark:text-slate-400 border-r border-gray-200 dark:border-white/40">
                                                            {formatDate(file.uploadedAt, 'dd/MM/yyyy HH:mm')}
                                                        </td>

                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center justify-center gap-2">
                                                                <ActionButton
                                                                    icon={Eye}
                                                                    variant="view"
                                                                    size="sm"
                                                                    onClick={() => handlePreviewClick(file)}
                                                                    title="Xem file gốc"
                                                                />

                                                                <ActionButton
                                                                    icon={Sparkles}
                                                                    variant="purple"
                                                                    size="sm"
                                                                    onClick={() => fetchFileContent(file._id)}
                                                                    title="Xem nội dung tóm tắt AI"
                                                                />

                                                                {file.processStatus === 'failed' && (
                                                                    <button
                                                                        onClick={() => reprocessFile(file._id)}
                                                                        title="Xử lý lại AI"
                                                                        className="p-2 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-500/10 rounded-xl transition-all"
                                                                    >
                                                                        <Cpu className="h-5 w-5" />
                                                                    </button>
                                                                )}

                                                                <ActionButton
                                                                    icon={Download}
                                                                    variant="primary"
                                                                    size="sm"
                                                                    onClick={() => handleDownload(file._id, file.originalName)}
                                                                    title="Tải file"
                                                                />

                                                                <ActionButton
                                                                    icon={Trash2}
                                                                    variant="delete"
                                                                    size="sm"
                                                                    onClick={() => handleDelete(file._id, file.uploadedBy?._id)}
                                                                    disabled={!canDelete}
                                                                    title="Xóa file"
                                                                />
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                        <div className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-900 border-2 border-blue-200 dark:border-blue-500/30 rounded-xl p-6 mt-6">
                            <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-3 flex items-center">
                                <Sparkles className="h-5 w-5 mr-2" />
                                Hướng dẫn sử dụng
                            </h4>
                            <ul className="text-sm text-blue-800 dark:text-blue-200/80 space-y-2">
                                <li className="flex items-start">
                                    <span className="mr-2">•</span>
                                    <span>Hệ thống tự động trích xuất và tóm tắt nội dung file sau khi upload.</span>
                                </li>
                                <li className="flex items-start">
                                    <span className="mr-2">•</span>
                                    <span>Nhấn vào biểu tượng <strong><Sparkles className="inline w-4 h-4" /></strong> để xem tóm tắt và nội dung chi tiết.</span>
                                </li>
                                <li className="flex items-start">
                                    <span className="mr-2">•</span>
                                    <span>Nhấn vào biểu tượng <strong><Eye className="inline w-4 h-4" /></strong> để xem trước file gốc.</span>
                                </li>
                            </ul>
                        </div>
                    </>
                )}
            </div>

            {/* Modal xem nội dung văn bản & Tóm tắt */}
            {showContentModal && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-white/40">
                        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-slate-800 dark:to-slate-900 text-white flex items-center justify-between sticky top-0 z-10 flex-shrink-0">
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                <BookOpen className="h-6 w-6" />
                                <h3 className="text-lg font-bold">Nội dung & Tóm tắt AI</h3>
                            </div>
                            <button
                                onClick={() => setShowContentModal(false)}
                                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {contentLoading ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                </div>
                            ) : fileContent ? (
                                <div className="space-y-6">
                                    <div className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800/50 dark:to-slate-900/50 rounded-xl p-4 border border-blue-200 dark:border-white/40">
                                        <div className="flex items-center justify-between gap-3 mb-2">
                                            <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 flex items-center">
                                                <Sparkles className="h-4 w-4 mr-2" />
                                                Tóm tắt bởi AI
                                            </h4>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={startSummarize}
                                                    disabled={fileContent.processStatus === 'processing'}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-800 transition disabled:opacity-60"
                                                >
                                                    Tóm tắt AI
                                                </button>

                                                {summaryEditing ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={saveSummary}
                                                            disabled={summarySaving}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-60"
                                                        >
                                                            Lưu
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={cancelSummaryEdit}
                                                            disabled={summarySaving}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-60"
                                                        >
                                                            Hủy
                                                        </button>
                                                    </>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSummaryEditing(true)}
                                                        disabled={fileContent.processStatus === 'processing'}
                                                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-60"
                                                    >
                                                        Sửa
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {fileContent.processStatus === 'processing' && (
                                            <div className="mb-3">
                                                <div className="flex items-center justify-between text-xs text-blue-800 dark:text-blue-300 mb-1">
                                                    <span className="font-semibold">{fileContent.processMessage || 'Đang xử lý...'}</span>
                                                    <span className="font-mono">{Math.round(fileContent.processProgress || 0)}%</span>
                                                </div>
                                                <div className="w-full h-2 bg-blue-100 dark:bg-blue-500/20 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-2 bg-blue-600 rounded-full transition-all duration-500"
                                                        style={{ width: `${Math.max(0, Math.min(Number(fileContent.processProgress) || 0, 100))}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {summaryEditing ? (
                                            <textarea
                                                value={summaryDraft}
                                                onChange={(e) => setSummaryDraft(e.target.value)}
                                                rows={8}
                                                className="w-full bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 rounded-lg p-3 text-sm text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                            />
                                        ) : (
                                            <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap">
                                                {fileContent.summary || 'Chưa có tóm tắt'}
                                            </p>
                                        )}
                                    </div>

                                    <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4">
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                                                Thông tin file
                                            </h4>
                                            {fileContent.processStatus === 'completed' && (
                                                <span className="text-xs text-green-600 dark:text-green-400 flex items-center">
                                                    <CheckCircle className="h-3 w-3 mr-1" />
                                                    Đã vector hóa
                                                </span>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="text-gray-500 dark:text-slate-400">Tên file:</span>
                                                <p className="font-medium text-gray-800 dark:text-slate-200">{fileContent.originalName}</p>
                                            </div>
                                            <div>
                                                <span className="text-gray-500 dark:text-slate-400">Người upload:</span>
                                                <p className="font-medium text-gray-800 dark:text-slate-200">{fileContent.uploadedBy?.fullName || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-3">
                                            Nội dung trích xuất (5000 ký tự đầu)
                                        </h4>
                                        <div className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-white/40 rounded-lg p-4 max-h-96 overflow-y-auto">
                                            <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-slate-300 font-mono">
                                                {fileContent.content || 'Không có nội dung'}
                                            </pre>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-12 text-gray-500 dark:text-slate-400">
                                    Không có dữ liệu hoặc file chưa được xử lý.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal preview file gốc */}
            {showPreviewModal && previewFile && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-white/40">
                        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-slate-800 dark:to-slate-900 text-white flex items-center justify-between sticky top-0 z-10 flex-shrink-0">
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                {getFileIcon(previewFile.mimeType)}
                                <div className="min-w-0">
                                    <h3 className="text-lg font-bold truncate">{previewFile.originalName}</h3>
                                    <p className="text-sm text-blue-100 dark:text-slate-300">{formatFileSize(previewFile.size)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <button
                                    onClick={() => handleDownload(previewFile._id, previewFile.originalName)}
                                    className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                                    title="Tải xuống"
                                >
                                    <Download className="h-5 w-5" />
                                </button>
                                <button
                                    onClick={() => setShowPreviewModal(false)}
                                    className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                                >
                                    <X className="h-6 w-6" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto bg-gray-100 dark:bg-slate-800 p-2 sm:p-4">
                            {previewLoading || !previewDataUri ? (
                                <div className="flex items-center justify-center w-full h-full min-h-[500px]">
                                    <div className="text-center">
                                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
                                        <p className="text-gray-600 dark:text-slate-300">Đang tải nội dung file...</p>
                                    </div>
                                </div>
                            ) : (
                                (() => {
                                    const isSupported = isFileViewable(previewFile);
                                    const fileExtension = previewFile.extension?.replace('.', '')?.toLowerCase() || previewFile.originalName.split('.').pop()?.toLowerCase();
                                    const isPdfFile = previewFile.mimeType === 'application/pdf';
                                    const isExcelFile = ['xls', 'xlsx'].includes(fileExtension);
                                    const isWordFile = ['doc', 'docx'].includes(fileExtension);
                                    const isImageFile = previewFile.mimeType?.startsWith('image/');
                                    const isTextFile = ['txt', 'csv'].includes(fileExtension);

                                    if (!isSupported) {
                                        return (
                                            <div className="flex items-center justify-center h-full p-4">
                                                <div className="text-center bg-white dark:bg-slate-900 rounded-lg p-8">
                                                    <FileText className="h-16 w-16 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
                                                    <p className="text-gray-600 dark:text-slate-300 mb-4">
                                                        Định dạng file này không hỗ trợ xem trực tiếp
                                                    </p>
                                                    <button
                                                        onClick={() => handleDownload(previewFile._id, previewFile.originalName)}
                                                        className="inline-flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                                    >
                                                        <Download className="h-5 w-5 mr-2" />
                                                        Tải xuống file
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    }

                                    if (isPdfFile) {
                                        return previewPdfFile(previewDataUri);
                                    }

                                    if (isExcelFile) {
                                        return previewExcelFile(previewDataUri);
                                    }

                                    if (isWordFile) {
                                        return previewWordFile(previewDataUri);
                                    }

                                    if (isImageFile) {
                                        return previewImageFile(previewDataUri);
                                    }

                                    if (isTextFile) {
                                        return previewTextFile(previewDataUri);
                                    }

                                    return (
                                        <div className="flex items-center justify-center h-full p-4">
                                            <div className="text-center">
                                                <FileIcon className="h-16 w-16 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
                                                <p className="text-gray-600 dark:text-slate-300">Không thể xem trước file này</p>
                                            </div>
                                        </div>
                                    );
                                })()
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showLinkModal && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col border border-transparent dark:border-white/40">
                        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-slate-800 dark:to-slate-900 text-white flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <Link2 className="h-6 w-6" />
                                <h3 className="text-lg font-bold">Thêm link file</h3>
                            </div>
                            <button
                                onClick={() => setShowLinkModal(false)}
                                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                                disabled={linkSaving}
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1">Link file</label>
                                <input
                                    value={linkForm.url}
                                    onChange={(e) => setLinkForm((p) => ({ ...p, url: e.target.value }))}
                                    className="w-full border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:text-slate-100"
                                    placeholder="https://..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1">Mô tả</label>
                                <textarea
                                    value={linkForm.description}
                                    onChange={(e) => setLinkForm((p) => ({ ...p, description: e.target.value }))}
                                    rows={4}
                                    className="w-full border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:text-slate-100"
                                    placeholder="Mô tả ngắn về link/file..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1">Tóm tắt (dùng để vector search)</label>
                                <textarea
                                    value={linkForm.summary}
                                    onChange={(e) => setLinkForm((p) => ({ ...p, summary: e.target.value }))}
                                    rows={5}
                                    className="w-full border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:text-slate-100"
                                    placeholder="Nhập tóm tắt để hệ thống embedding & tìm kiếm thông minh..."
                                />
                            </div>
                        </div>

                        <div className="px-6 py-4 bg-gray-50 dark:bg-slate-800/50 border-t border-gray-200 dark:border-white/40 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowLinkModal(false)}
                                disabled={linkSaving}
                                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={submitCreateLink}
                                disabled={linkSaving}
                                className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
                            >
                                {linkSaving ? 'Đang lưu...' : 'Lưu link'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    )
}