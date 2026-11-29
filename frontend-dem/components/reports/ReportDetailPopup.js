import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/router'
import toast from 'react-hot-toast'
import {
    FileText,
    Loader2,
    ChevronDown,
    Download,
    Send,
    RotateCcw,
    Trash2,
    Edit,
    Eye,
    Link as LinkIcon,
    MessageSquare,
    Clock,
    Activity,
    Users,
    CheckCircle,
    XCircle,
    Sparkles,
    ArrowDown,
} from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { apiMethods } from '../../services/api'
import reportService from '../../services/reportService'
import EditRequestsPopup from './EditRequestsPopup'

export default function ReportDetailPopup({ reportId, onClose, show = true, embedded = false }) {
    const router = useRouter()
    const { user } = useAuth()

    const [report, setReport] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(null)

    const [evidences, setEvidences] = useState([])
    const [programName, setProgramName] = useState(null)

    const [versions, setVersions] = useState([])
    const [versionsLoading, setVersionsLoading] = useState(false)
    const [previewVersionIndex, setPreviewVersionIndex] = useState(null)
    const [previewContent, setPreviewContent] = useState(null)
    const [applyingVersionIndex, setApplyingVersionIndex] = useState(null)

    const [comments, setComments] = useState([])
    const [newComment, setNewComment] = useState('')
    const [addingComment, setAddingComment] = useState(false)

    const [popupSections, setPopupSections] = useState({
        info: true,
        file: true,
        criteriaEval: false,
        content: true,
        evidences: false,
        comments: false,
        versions: false,
    })

    const [criteriaDetail, setCriteriaDetail] = useState(null)
    const [criteriaDetailLoading, setCriteriaDetailLoading] = useState(false)

    const [showCriteriaAiModal, setShowCriteriaAiModal] = useState(false)
    const [criteriaAiLoading, setCriteriaAiLoading] = useState(false)
    const [criteriaAiResult, setCriteriaAiResult] = useState(null)

    const [showWorkflowModal, setShowWorkflowModal] = useState(false)
    const [showEditRequestsModal, setShowEditRequestsModal] = useState(false)

    const [confirmState, setConfirmState] = useState({
        open: false,
        action: null,
        title: 'Xác nhận',
        message: 'Bạn có chắc chắn?',
        confirmText: 'Xác nhận',
        danger: false,
    })
    const [confirmLoading, setConfirmLoading] = useState(false)

    const formatDate = useCallback((dateString) => {
        if (!dateString) return ''
        try {
            return new Date(dateString).toLocaleDateString('vi-VN')
        } catch {
            return ''
        }
    }, [])

    const getDisplayReportContentHtml = useCallback((html) => {
        let input = String(html || '').replace(/ï¿½/g, '')
        if (!input.trim()) return ''
        if (typeof document === 'undefined') return input

        const container = document.createElement('div')
        container.innerHTML = input

        // 1. Remove all elements with data-criteria-hint
        container.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

        // 2. Process data-criteria-eval blocks: remove hint children and unwrap answers
        container.querySelectorAll('[data-criteria-eval="true"], [data-criteria-eval]').forEach((evalEl) => {
            evalEl.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

            // Remove any non-answer child nodes inside eval block (e.g. indicators list, hint paragraphs)
            Array.from(evalEl.children).forEach((child) => {
                const isAnswer = child.getAttribute('data-criteria-answer') === 'true' || child.querySelector('[data-criteria-answer="true"]')
                if (!isAnswer) {
                    child.remove()
                }
            })

            // Unwrap evalEl: move all remaining children before evalEl
            const parent = evalEl.parentNode
            if (parent) {
                while (evalEl.firstChild) {
                    parent.insertBefore(evalEl.firstChild, evalEl)
                }
                evalEl.remove()
            }
        })

        // 3. Process data-criteria-answer blocks
        container.querySelectorAll('[data-criteria-answer="true"], [data-criteria-answer]').forEach((el) => {
            const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
            const hasMedia = el.querySelector('img,table,ul,ol,a,span.evidence-link,iframe,video,audio')
            if (!text && !hasMedia) {
                el.remove()
                return
            }
            if (el?.style) {
                el.style.marginLeft = '0px'
                el.style.paddingLeft = '0px'
                el.style.textIndent = '0px'
            }
            el.removeAttribute('data-criteria-answer')
        })

        // 4. Remove standalone hint titles/paragraphs if any remain
        const criteriaName = String(criteriaDetail?.name || report?.criteriaId?.name || '').trim()
        const criteriaDesc = String(criteriaDetail?.description || report?.criteriaId?.description || '').trim()

        container.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6').forEach((el) => {
            const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
            if (
                text === 'Tiêu chí đánh giá' ||
                text === 'Tiêu chí đánh giá:' ||
                text === 'Hướng dẫn' ||
                text === 'Chỉ số' ||
                (text.startsWith('Tiêu chí đánh giá') && (text.length < 300 || (criteriaName && text.includes(criteriaName)))) ||
                (criteriaName && text === criteriaName && el.getAttribute('data-criteria-hint')) ||
                (criteriaDesc && text === criteriaDesc && el.getAttribute('data-criteria-hint'))
            ) {
                el.remove()
            }
        })

        // 5. Remove empty leading elements
        while (container.firstChild) {
            const first = container.firstChild
            if (first.nodeType === 3 && !first.textContent.trim()) {
                first.remove()
            } else if (first.nodeType === 1 && (first.tagName === 'P' || first.tagName === 'DIV')) {
                const text = (first.textContent || '').replace(/\u00A0/g, ' ').trim()
                const hasMedia = first.querySelector('img,table,ul,ol,a,iframe,span.evidence-link')
                if (!text && !hasMedia) {
                    first.remove()
                } else {
                    break
                }
            } else {
                break
            }
        }

        // 6. Normalize all evidence links to absolute /public/evidences/ paths
        container.querySelectorAll('a.evidence-link, a[data-id], a[href*="public/evidences"]').forEach((a) => {
            const evidenceId = a.getAttribute('data-id') || a.getAttribute('data-evidence-id')
            let href = a.getAttribute('href') || ''
            if (evidenceId) {
                a.setAttribute('href', `/public/evidences/id-${encodeURIComponent(evidenceId)}`)
            } else if (href.includes('public/evidences/')) {
                const match = href.match(/public\/evidences\/(.+)$/)
                if (match && match[1]) {
                    let cleanTarget = match[1].trim().replace(/^id[\s%20_.-]*([a-fA-F0-9]{24})/i, 'id-$1')
                    a.setAttribute('href', `/public/evidences/${cleanTarget}`)
                }
            }
            a.setAttribute('target', '_blank')
            a.setAttribute('rel', 'noopener noreferrer')
        })

        return container.innerHTML
    }, [criteriaDetail, report?.criteriaId])

    const handleContentClick = useCallback((e) => {
        const target = e.target.closest('a, [data-id], .evidence-link')
        if (!target) return
        const evidenceId = target.getAttribute('data-id') || target.getAttribute('data-evidence-id')
        let href = target.getAttribute('href') || ''

        if (evidenceId) {
            e.preventDefault()
            window.open(`/public/evidences/id-${encodeURIComponent(evidenceId)}`, '_blank')
            return
        }

        if (href.includes('public/evidences/')) {
            e.preventDefault()
            const match = href.match(/public\/evidences\/(.+)$/)
            if (match && match[1]) {
                let cleanTarget = match[1].trim().replace(/^id[\s%20_.-]*([a-fA-F0-9]{24})/i, 'id-$1')
                window.open(`/public/evidences/${cleanTarget}`, '_blank')
                return
            }
        }

        if (href && !href.startsWith('#')) {
            e.preventDefault()
            window.open(href, '_blank')
        }
    }, [])

    const formatDateTimeFull = useCallback((dateString) => {
        if (!dateString) return ''
        try {
            return new Date(dateString).toLocaleString('vi-VN')
        } catch {
            return ''
        }
    }, [])

    const togglePopupSection = (key) => {
        setPopupSections((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    const getStatusLabel = (status) => {
        const labels = {
            draft: 'Bản nháp',
            in_progress: 'Đang thực hiện',
            submitted: 'Chờ duyệt',
            public: 'Công khai',
            approved: 'Đã duyệt',
            rejected: 'Bị từ chối',
            in_evaluation: 'Đang đánh giá',
            published: 'Đã phát hành',
        }
        return labels[status] || status
    }

    const getStatusColor = (status) => {
        const colors = {
            draft: 'bg-gray-100 text-gray-700 border-gray-200',
            in_progress: 'bg-sky-100 text-sky-700 border-sky-200',
            submitted: 'bg-indigo-100 text-indigo-700 border-indigo-200',
            public: 'bg-sky-100 text-sky-700 border-sky-200',
            approved: 'bg-green-100 text-green-700 border-green-200',
            rejected: 'bg-red-100 text-red-700 border-red-200',
            in_evaluation: 'bg-amber-100 text-amber-700 border-amber-200',
            published: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        }
        return colors[status] || 'bg-gray-100 text-gray-700 border-gray-200'
    }

    const fetchReportDetail = useCallback(async () => {
        const id = String(reportId || '').trim()
        if (!id) return

        try {
            setLoading(true)
            setLoadError(null)

            const res = await apiMethods.reports.getById(id)
            const data = res?.data?.data || res?.data || null
            setReport(data)

            setComments(Array.isArray(data?.reviewerComments) ? data.reviewerComments : [])

            const prog = data?.programId || data?.program
            const progName = typeof prog === 'object' ? prog?.name : null
            setProgramName(progName || null)
        } catch (error) {
            console.error('Fetch report detail error:', error)
            setLoadError(error)
            setReport(null)
        } finally {
            setLoading(false)
        }
    }, [reportId])

    const fetchEvidences = useCallback(async () => {
        const id = String(reportId || '').trim()
        if (!id) return
        try {
            const response = await apiMethods.reports.getEvidences(id)
            const raw = response?.data?.data ?? response?.data ?? []
            const list = Array.isArray(raw)
                ? raw
                : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.evidences) ? raw.evidences : []))
            setEvidences(list)
        } catch (error) {
            console.error('Fetch evidences error:', error)
            setEvidences([])
        }
    }, [reportId])

    const fetchVersions = useCallback(async () => {
        const id = String(reportId || '').trim()
        if (!id) return
        try {
            setVersionsLoading(true)
            const response = await apiMethods.reports.getVersions(id)
            const data = response?.data?.data || response?.data || []
            setVersions(Array.isArray(data) ? data : [])
        } catch (error) {
            console.error('Versions error:', error)
            setVersions([])
        } finally {
            setVersionsLoading(false)
        }
    }, [reportId])

    const handleAddComment = async () => {
        const id = String(reportId || '').trim()
        const commentText = String(newComment || '').trim()

        if (!id || !commentText) return

        try {
            setAddingComment(true)
            const response = await apiMethods.reports.addComment(id, {
                comment: commentText,
                section: 'report_detail'
            })

            const nextComments = response?.data?.data || []
            setComments(Array.isArray(nextComments) ? nextComments : [])
            setNewComment('')
            toast.success('Đã gửi nhận xét')
        } catch (error) {
            console.error('Add report comment error:', error)
            toast.error(error.response?.data?.message || 'Không thể gửi nhận xét')
        } finally {
            setAddingComment(false)
        }
    }

    const handlePreviewVersion = (version, versionIndex) => {
        if (!version?.content) {
            toast.error('Phiên bản này không có nội dung để xem')
            return
        }

        setPreviewVersionIndex(versionIndex)
        setPreviewContent(String(version.content))
    }

    const handleApplyVersion = async (versionIndex) => {
        const id = String(reportId || '').trim()
        const version = Array.isArray(versions) ? versions[versionIndex - 1] : null
        const versionContent = String(version?.content || '').trim()

        if (!id || !versionContent) {
            toast.error('Không tìm thấy nội dung phiên bản để khôi phục')
            return
        }

        if (!report?.canEdit) {
            toast.error('Bạn không có quyền khôi phục phiên bản cho báo cáo này')
            return
        }

        try {
            setApplyingVersionIndex(versionIndex)
            await apiMethods.reports.update(id, {
                content: version.content
            })

            setPreviewVersionIndex(versionIndex)
            setPreviewContent(String(version.content))
            toast.success(`Đã khôi phục phiên bản ${versionIndex}`)
            await fetchReportDetail()
            await fetchVersions()
        } catch (error) {
            console.error('Apply report version error:', error)
            toast.error(error.response?.data?.message || 'Không thể khôi phục phiên bản')
        } finally {
            setApplyingVersionIndex(null)
        }
    }

    useEffect(() => {
        fetchReportDetail()
    }, [fetchReportDetail])

    useEffect(() => {
        if (!reportId) return
        fetchEvidences()
    }, [reportId, fetchEvidences])

    useEffect(() => {
        if (!reportId) return
        fetchVersions()
    }, [reportId, fetchVersions])

    useEffect(() => {
        const id = String(reportId || '').trim()
        if (!id) return
        if (!report || report?.type !== 'criteria') return
        if (!popupSections.criteriaEval) return

        let alive = true

        const run = async () => {
            try {
                setCriteriaDetailLoading(true)
                const critId =
                    typeof report?.criteriaId === 'object'
                        ? report?.criteriaId?._id || report?.criteriaId?.id
                        : report?.criteriaId

                if (!critId) {
                    setCriteriaDetail(null)
                    return
                }

                const res = await apiMethods.criteria.getById(critId)
                const data = res?.data?.data || res?.data || null
                if (!alive) return
                setCriteriaDetail(data)
            } catch (error) {
                console.error('Fetch criteria detail error:', error)
                if (!alive) return
                setCriteriaDetail(null)
            } finally {
                if (!alive) return
                setCriteriaDetailLoading(false)
            }
        }

        run()

        return () => {
            alive = false
        }
    }, [reportId, report, popupSections.criteriaEval])

    const handleDownloadAttachedFile = async () => {
        if (!report?.attachedFile) return
        try {
            await reportService.downloadFile(String(reportId), report.attachedFile.originalName)
        } catch (error) {
            console.error('Download attached file error:', error)
            toast.error(error.response?.data?.message || 'Lỗi tải file đính kèm')
        }
    }

    const [previewAttachedOpen, setPreviewAttachedOpen] = useState(false)
    const [previewAttachedUrl, setPreviewAttachedUrl] = useState(null)
    const [previewLoading, setPreviewLoading] = useState(false)
    const [evidenceFileLoading, setEvidenceFileLoading] = useState({})
    const [previewEvidenceOpen, setPreviewEvidenceOpen] = useState(false)
    const [previewEvidenceUrl, setPreviewEvidenceUrl] = useState(null)
    const [previewEvidenceName, setPreviewEvidenceName] = useState(null)

    const handleViewAttachedFile = async () => {
        if (!report?.attachedFile) return

        const path = report?.attachedFile?.path
        const mimeType = String(report?.attachedFile?.mimeType || '')

        if (!path) {
            toast.error('Không thể xem file này. Vui lòng tải xuống.')
            return
        }

        try {
            setPreviewLoading(true)
            const response = await apiMethods.reports.downloadFile(String(reportId))
            const blob = new Blob([response.data], { type: mimeType || 'application/octet-stream' })
            const url = window.URL.createObjectURL(blob)
            setPreviewAttachedUrl(url)
            setPreviewAttachedOpen(true)
        } catch (error) {
            console.error('View attached file error:', error)
            toast.error('Không thể xem file này. Vui lòng tải xuống.')
        } finally {
            setPreviewLoading(false)
        }
    }

    const renderAttachedPreview = () => {
        if (!report?.attachedFile || !previewAttachedUrl) return null

        const mimeType = String(report?.attachedFile?.mimeType || '')
        const lower = mimeType.toLowerCase()

        if (lower.startsWith('image/')) {
            return (
                <img
                    src={previewAttachedUrl}
                    alt={report?.attachedFile?.originalName || 'attached-file'}
                    className="max-w-full max-h-[70vh] object-contain"
                />
            )
        }

        if (lower.includes('pdf') || lower.startsWith('text/') || lower.includes('html') || lower.includes('word')) {
            return (
                <iframe
                    src={previewAttachedUrl}
                    title={report?.attachedFile?.originalName || 'attached-file'}
                    className="w-full h-[70vh] border-0"
                />
            )
        }

        return (
            <div className="text-sm text-gray-600 dark:text-slate-300">
                Không hỗ trợ preview file loại <span className="font-semibold">{mimeType || 'unknown'}</span>. Bạn có thể tải xuống.
            </div>
        )
    }

    const handleDownloadReport = async (format = 'docx') => {
        try {
            const id = String(reportId || '').trim()
            if (!id) return

            if (format === 'docx') {
                const res = await apiMethods.reports.download(id, 'docx')
                const blob = new Blob([res.data], {
                    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                })

                const url = window.URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.setAttribute('download', `${report?.code || id}.docx`)
                document.body.appendChild(link)
                link.click()
                link.remove()
                window.URL.revokeObjectURL(url)
                return
            }

            const res = await apiMethods.reports.download(id, 'html')
            const blob = new Blob([res.data], {
                type: 'text/html;charset=utf-8',
            })

            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `${report?.code || id}.html`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        } catch (error) {
            console.error('Download report error:', error)
            toast.error('Lỗi tải báo cáo')
        }
    }

    const permissions = useMemo(() => {
        const userRoles = Array.isArray(user?.roles)
            ? user.roles.map(role => String(role).toLowerCase())
            : []
        const isManagerOrAdmin = userRoles.includes('manager') || userRoles.includes('admin')
        const isEvaluator = userRoles.includes('evaluator')
        const createdById = String(report?.createdBy?._id || report?.createdBy || '')
        const currentUserId = String(user?._id || '')
        const isMyReport = createdById && currentUserId && createdById === currentUserId
        const status = String(report?.status || '').toLowerCase()
        const canEdit = isManagerOrAdmin || (status === 'draft' && (report?.canEdit || isMyReport))
        const hasPendingEditRequests = Array.isArray(report?.editRequests)
            ? report.editRequests.some(editRequest => String(editRequest?.status || '').toLowerCase() === 'pending')
            : false
        const canMakePublic = canEdit && ['draft', 'rejected'].includes(status)
        const canRetractPublic = canEdit && status === 'public'
        const canApproveOrRejectReport = isManagerOrAdmin && ['public', 'submitted'].includes(status)
        const canPublish = isManagerOrAdmin && ['in_evaluation', 'evaluated', 'approved'].includes(status)
        const canUnpublish = isManagerOrAdmin && status === 'published'

        if (isEvaluator) {
            return {
                isEvaluator: true,
                canShowWorkflow: false,
                canRequestEditPermission: false,
                canViewEditRequests: false,
                canShowEditButton: false,
                canMakePublic: false,
                canRetractPublic: false,
                canApproveOrRejectReport: false,
                canPublish: false,
                canUnpublish: false,
                canDelete: false,
            }
        }

        // Quy tắc hiển thị/cho phép sửa cho nút "Sửa" trong popup:
        // - Nháp (draft): reporter/creator được sửa
        // - Manager/Admin: luôn thấy và cho phép sửa (mọi trạng thái)
        // - Các role khác: chỉ khi report.canEdit hoặc là của mình
        return {
            isEvaluator: false,
            canShowWorkflow: true,
            canRequestEditPermission: !isManagerOrAdmin && !canEdit,
            canViewEditRequests: (isManagerOrAdmin || isMyReport) && hasPendingEditRequests,
            canShowEditButton: isManagerOrAdmin || canEdit || isMyReport,
            canMakePublic,
            canRetractPublic,
            canApproveOrRejectReport,
            canPublish,
            canUnpublish,
            canDelete: isManagerOrAdmin,
        }
    }, [user, report])

    const actionButtonClass = 'min-w-[130px] flex-shrink-0 px-4 py-2 bg-white dark:bg-slate-950 text-sky-800 dark:text-slate-100 rounded-xl font-bold border-2 border-sky-200 dark:border-white/20 hover:bg-sky-50 dark:hover:bg-white/5 shadow-sm hover:shadow-md active:scale-[0.99] transition-all text-sm flex items-center justify-center gap-1 whitespace-nowrap'
    const dangerButtonClass = 'min-w-[130px] flex-shrink-0 px-4 py-2 text-red-700 bg-red-50 hover:bg-red-100 rounded-xl font-bold border-2 border-red-200 shadow-sm hover:shadow-md active:scale-[0.99] transition-all text-sm flex items-center justify-center gap-1 whitespace-nowrap'

    const executeAction = async (action) => {
        const id = String(reportId || '').trim()
        if (!id) return

        try {
            if (action === 'delete') {
                await apiMethods.reports.delete(id)
                toast.success('Xóa báo cáo thành công')
                onClose?.()
                return
            }

            if (action === 'publish') {
                await apiMethods.reports.publish(id)
                toast.success('Phát hành báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'unpublish') {
                await apiMethods.reports.unpublish(id)
                toast.success('Thu hồi báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'approve') {
                await apiMethods.reports.approve(id)
                toast.success('Duyệt báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'reject') {
                await apiMethods.reports.reject(id)
                toast.success('Từ chối báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'requestEdit') {
                await apiMethods.reports.requestEditPermission(id)
                toast.success('Đã gửi yêu cầu chỉnh sửa')
                await fetchReportDetail()
                return
            }

            if (action === 'edit') {
                router.push(`/reports/${encodeURIComponent(id)}/edit`)
                return
            }

            if (action === 'makePublic') {
                await apiMethods.reports.makePublic(id)
                toast.success('Nộp báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'retractPublic') {
                await apiMethods.reports.retractPublic(id)
                toast.success('Thu hồi nộp báo cáo thành công')
                await fetchReportDetail()
                return
            }

            if (action === 'acceptRejection') {
                await apiMethods.reports.acceptRejection(id)
                toast.success('Tiếp nhận thành công')
                await fetchReportDetail()
                return
            }
        } catch (error) {
            console.error('Execute action error:', error)
            toast.error(error.response?.data?.message || 'Thao tác thất bại')
        }
    }

    const handleAction = (action) => {
        if (!action) return

        if (action === 'delete') {
            setConfirmState({
                open: true,
                action,
                title: 'Xác nhận xóa',
                message: 'Bạn có chắc chắn muốn xóa báo cáo này?',
                confirmText: 'Xóa',
                danger: true,
            })
            return
        }

        executeAction(action)
    }

    const handleRunCriteriaAiEvaluate = async () => {
        const id = String(reportId || '').trim()
        if (!id) return

        const critRef = report?.criteriaId
        const criteriaId = typeof critRef === 'object' ? (critRef?._id || critRef?.id) : critRef

        const reportContentText = String(report?.contentText || report?.content || '').trim()
        const programRef = report?.programId || report?.program
        const programId = typeof programRef === 'object' ? (programRef?._id || programRef?.id) : programRef
        const standardRef = report?.standardId || report?.standard
        const standardId = typeof standardRef === 'object' ? (standardRef?._id || standardRef?.id) : standardRef

        if (!criteriaId || !reportContentText) {
            toast.error('Thiếu tiêu chí hoặc nội dung báo cáo để kiểm tra')
            return
        }

        const requirementAnswers = Array.isArray(report?.requirementAnswers)
            ? report.requirementAnswers
            : []
        try {
            setCriteriaAiLoading(true)
            setCriteriaAiResult(null)
            const res = await apiMethods.criteriaAi.evaluate({
                criteriaId,
                reportContentText,
                requirementAnswers,
                programId,
                standardId,
                evidenceLimit: 12,
            })
            const data = res?.data?.data || res?.data || null
            setCriteriaAiResult(data)
        } catch (error) {
            console.error('Criteria AI evaluate error:', error)
            toast.error(error.response?.data?.message || 'AI kiểm tra thất bại')
        } finally {
            setCriteriaAiLoading(false)
        }
    }

    if (!show) return null

    if (loading) {
        return (
            <div className="w-full max-w-7xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/20 overflow-hidden">
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-10 h-10 animate-spin text-sky-600 dark:text-sky-400" />
                </div>
            </div>
        )
    }

    if (loadError || !report) {
        return (
            <div className="w-full max-w-7xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/20 overflow-hidden">
                <div className="p-8">
                    <div className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Không thể tải báo cáo</div>
                    <div className="text-sm text-gray-700 dark:text-slate-300 mb-6">{String(loadError?.message || 'Báo cáo không tồn tại hoặc đã bị xóa.')}</div>
                    <div className="flex gap-3 flex-wrap">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700 font-bold"
                        >
                            Đóng
                        </button>
                        <button
                            type="button"
                            onClick={fetchReportDetail}
                            className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                            Thử lại
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full max-w-7xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/20 overflow-hidden flex flex-col max-h-[calc(100vh-2rem)]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/10">
                <div className="min-w-0">
                    <div className="text-lg font-bold text-gray-900 dark:text-slate-100 truncate">Chi tiết báo cáo</div>
                    <div className="text-xs text-gray-500 dark:text-slate-400 truncate">{report.code}</div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg text-gray-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-white/10"
                        title="Đóng"
                    >
                        <XCircle size={18} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('info')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">Thông tin báo cáo</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.info ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.info && (
                        <div className="p-4">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
                                <div className="space-y-2.5 lg:col-span-2">
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Tiêu đề</div><div className="font-semibold text-gray-900 dark:text-slate-100 flex-1 break-words">{report.title || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Trạng thái</div><div className="font-semibold flex-1 break-words">{getStatusLabel(report.status)}</div></div>
                                    <div className="flex gap-2 items-start"><div className="w-32 text-gray-500 pt-0.5">Chuyên đề</div><div className="font-semibold flex-1 break-words">{programName || report.programId?.name || report.program?.name || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Chu kỳ đánh giá</div><div className="font-semibold flex-1 break-words">{[report.academicYearId?.name, report.academicYearId?.code].filter(Boolean).join(' - ') || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Giai đoạn</div><div className="font-semibold flex-1 break-words">{report.taskId?.programSubCycleId?.name || report.programSubCycleId?.name || report.programSubCycle?.name || '---'}</div></div>
                                    <div className="flex gap-2 items-start"><div className="w-32 text-gray-500 pt-0.5">Tiêu chuẩn</div><div className="font-semibold flex-1 break-words">{[report.standardId?.code, report.standardId?.name].filter(Boolean).join(' - ') || '---'}</div></div>
                                    <div className="flex gap-2 items-start"><div className="w-32 text-gray-500 pt-0.5">Tiêu chí</div><div className="font-semibold flex-1 break-words">{[report.criteriaId?.code, report.criteriaId?.name].filter(Boolean).join(' - ') || '---'}</div></div>
                                </div>
                                <div className="space-y-2.5 lg:col-span-1">
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Mã báo cáo</div><div className="font-semibold flex-1 break-words">{report.code || report._id}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Loại báo cáo</div><div className="font-semibold flex-1 break-words">{report.typeText || report.type || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Ngày tạo</div><div className="font-semibold flex-1 break-words">{formatDateTimeFull(report.createdAt) || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Ngày nộp</div><div className="font-semibold flex-1 break-words">{formatDateTimeFull(report.publicAt || report.submittedAt || report.taskId?.submittedAt) || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Ngày duyệt</div><div className="font-semibold flex-1 break-words">{formatDateTimeFull(report.approvedAt || report.evaluatedAt || report.publishedAt || report.metadata?.approvedAt) || '---'}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Lượt xem</div><div className="font-semibold flex-1 break-words">{report.metadata?.viewCount || 0}</div></div>
                                    <div className="flex gap-2"><div className="w-32 text-gray-500">Lượt tải</div><div className="font-semibold flex-1 break-words">{report.metadata?.downloadCount || 0}</div></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('file')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">File đính kèm</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.file ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.file && (
                        <div className="px-4 py-3">
                            {report.attachedFile ? (
                                <div className="border border-gray-200 dark:border-white/10 rounded-xl p-4 bg-gray-50 dark:bg-slate-800/50">
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                                                <FileText className="w-5 h-5 text-red-600 dark:text-red-400" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 truncate" title={report.attachedFile.originalName}>
                                                    {report.attachedFile.originalName}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <button
                                                type="button"
                                                onClick={handleViewAttachedFile}
                                                disabled={previewLoading}
                                                className="px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-white/10 text-sky-700 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-white/5 rounded-xl font-bold transition-all text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Xem file đính kèm"
                                            >
                                                {previewLoading ? (
                                                    <Loader2 size={16} className="animate-spin" />
                                                ) : (
                                                    <Eye size={16} />
                                                )}
                                                <span className="whitespace-nowrap">{previewLoading ? 'Đang tải...' : 'Xem'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDownloadAttachedFile}
                                                className="px-3 py-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl font-bold transition-all text-sm flex items-center gap-2"
                                                title="Tải xuống file đính kèm"
                                            >
                                                <Download size={16} />
                                                <span className="whitespace-nowrap">Tải xuống</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="border border-dashed border-gray-300 dark:border-white/20 rounded-xl p-6 text-center">
                                    <FileText className="w-10 h-10 text-gray-400 dark:text-slate-500 mx-auto mb-2" />
                                    <div className="text-sm text-gray-500 dark:text-slate-400">Không có file đính kèm</div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('content')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">Nội dung báo cáo</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.content ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.content && (
                        <div
                            className="p-6 sm:p-10 !bg-white !text-black border-t border-gray-100 dark:border-white/10"
                            style={{ backgroundColor: '#ffffff', color: '#000000' }}
                        >
                            <div
                                className="report-typography-content w-full !bg-white !text-black"
                                style={{ backgroundColor: '#ffffff', color: '#000000' }}
                                onClick={handleContentClick}
                                dangerouslySetInnerHTML={{
                                    __html: getDisplayReportContentHtml(previewContent || report?.content || ''),
                                }}
                            />
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('evidences')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">Minh chứng ({Array.isArray(evidences) ? evidences.length : 0})</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.evidences ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.evidences && (
                        <div className="p-4 space-y-3">
                            {Array.isArray(evidences) && evidences.length > 0 ? (
                                evidences.map((item, index) => {
                                    const ev = item?.evidenceId || item || {}
                                    const files = Array.isArray(ev?.files) ? ev.files : []
                                    return (
                                        <div
                                            key={item?._id || ev?._id || index}
                                            className="p-4 border border-gray-200 dark:border-white/10 rounded-xl bg-white dark:bg-slate-900"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-white/5 px-2 py-0.5 rounded border border-sky-200 dark:border-white/10">
                                                            {ev?.code || 'N/A'}
                                                        </span>
                                                        <span className="text-xs text-gray-400">•</span>
                                                        <span className="text-xs text-gray-500 dark:text-slate-400 truncate">
                                                            {files.length} file
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-slate-100 break-words">
                                                        {ev?.name || 'Không có tên minh chứng'}
                                                    </div>
                                                    {item?.contextText && (
                                                        <div className="mt-2 text-sm text-gray-600 dark:text-slate-300 italic break-words border-l-2 border-gray-200 dark:border-white/10 pl-2">
                                                            "{String(item.contextText)}"
                                                        </div>
                                                    )}
                                                </div>
                                                {ev?._id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(`/public/evidences/id-${encodeURIComponent(ev._id)}`, '_blank')}
                                                        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500 flex-shrink-0"
                                                        title="Xem minh chứng"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                )}
                                            </div>

                                            {files.length > 0 ? (
                                                <div className="mt-3 space-y-2">
                                                    {files.map((file, fIdx) => {
                                                        const fileKey = `${ev._id}-${file?._id || file?.path || fIdx}`
                                                        const isLoading = evidenceFileLoading[fileKey] || false

                                                        const handleViewFile = async () => {
                                                            if (!file?._id) return
                                                            try {
                                                                setEvidenceFileLoading(prev => ({ ...prev, [fileKey]: true }))
                                                                const response = await apiMethods.files.download(file._id)
                                                                const blob = new Blob([response.data], { type: file.mimeType || 'application/octet-stream' })
                                                                const url = window.URL.createObjectURL(blob)
                                                                setPreviewEvidenceUrl(url)
                                                                setPreviewEvidenceName(file?.originalName || file?.name || file?.path)
                                                                setPreviewEvidenceOpen(true)
                                                            } catch (error) {
                                                                console.error('View evidence file error:', error)
                                                                toast.error('Không thể xem file này')
                                                            } finally {
                                                                setEvidenceFileLoading(prev => ({ ...prev, [fileKey]: false }))
                                                            }
                                                        }
                                                        return (
                                                            <div
                                                                key={file?._id || file?.path || fIdx}
                                                                className="border border-gray-200 dark:border-white/10 rounded-xl p-3 bg-gray-50 dark:bg-slate-800/50"
                                                            >
                                                                <div className="flex items-center justify-between gap-3">
                                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-500/20 flex items-center justify-center">
                                                                            <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate" title={file?.originalName || file?.name || file?.path}>
                                                                                {file?.originalName || file?.name || file?.path}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={handleViewFile}
                                                                        disabled={isLoading}
                                                                        className="flex-shrink-0 px-3 py-1.5 text-xs rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 font-semibold"
                                                                    >
                                                                        {isLoading ? (
                                                                            <>
                                                                                <Loader2 size={12} className="animate-spin" />
                                                                                <span>Đang tải...</span>
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <Eye size={12} />
                                                                                <span>Xem</span>
                                                                            </>
                                                                        )}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="mt-3 border border-dashed border-gray-300 dark:border-white/20 rounded-xl p-4 text-center">
                                                    <FileText className="w-8 h-8 text-gray-400 dark:text-slate-500 mx-auto mb-2" />
                                                    <div className="text-sm text-gray-500 dark:text-slate-400">Không có file đính kèm</div>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="text-sm text-gray-500 italic">Chưa có minh chứng.</div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('comments')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">Thảo luận ({Array.isArray(comments) ? comments.length : 0})</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.comments ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.comments && (
                        <div className="p-4 space-y-4">
                            <div className="bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
                                <textarea
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    placeholder="Viết nhận xét, góp ý cho báo cáo này..."
                                    className="w-full px-4 py-3 rounded-xl focus:outline-none resize-none text-gray-700 dark:text-slate-200 bg-transparent min-h-[90px]"
                                />
                                <div className="px-2 pb-2 flex justify-end items-center bg-gray-50/50 dark:bg-white/5 rounded-b-xl border-t border-gray-100 dark:border-white/10 pt-2">
                                    <button
                                        type="button"
                                        onClick={handleAddComment}
                                        disabled={addingComment || !newComment.trim()}
                                        className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-sky-400 to-sky-600 hover:from-sky-500 hover:to-sky-700 text-white rounded-lg font-bold transition-all text-sm disabled:opacity-60 shadow-md shadow-sky-500/20"
                                    >
                                        {addingComment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                                        Gửi nhận xét
                                    </button>
                                </div>
                            </div>

                            {Array.isArray(comments) && comments.length > 0 ? (
                                <div className="space-y-3">
                                    {comments.map((c, idx) => (
                                        <div
                                            key={c?._id || idx}
                                            className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                                        {c?.reviewerId?.fullName || c?.reviewerId?.name || 'Người dùng'}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-slate-400">
                                                        {formatDate(c?.commentedAt)}
                                                    </div>
                                                </div>
                                                {c?.isResolved && (
                                                    <span className="text-xs font-bold text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-full">Đã xử lý</span>
                                                )}
                                            </div>
                                            <div className="mt-3 text-sm text-gray-700 dark:text-slate-200 whitespace-pre-wrap break-words">
                                                {String(c?.comment || '')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-sm text-gray-500 italic">Chưa có thảo luận.</div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => togglePopupSection('versions')}
                        className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-sky-50/70 dark:bg-slate-900"
                    >
                        <div className="font-bold text-gray-800 dark:text-slate-100">Lịch sử phiên bản ({Array.isArray(versions) ? versions.length : 0})</div>
                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${popupSections.versions ? 'rotate-180' : ''}`} />
                    </button>
                    {popupSections.versions && (
                        <div className="p-4">
                            {versionsLoading ? (
                                <div className="text-center py-6">
                                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" />
                                </div>
                            ) : !Array.isArray(versions) || versions.length === 0 ? (
                                <div className="text-sm text-gray-500 italic">Chưa có lịch sử.</div>
                            ) : (
                                <div className="space-y-3">
                                    {versions.map((v, idx) => (
                                        <div
                                            key={idx}
                                            className="p-4 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 flex items-start justify-between gap-3"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => handlePreviewVersion(v, idx + 1)}
                                                className="text-left min-w-0"
                                            >
                                                <div className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                                    Phiên bản {idx + 1}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-slate-400">
                                                    {formatDateTimeFull(v?.changedAt)}
                                                </div>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleApplyVersion(idx + 1)}
                                                disabled={applyingVersionIndex === idx + 1}
                                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-sky-200 dark:border-white/10 text-sky-700 dark:text-sky-200 hover:bg-sky-600 hover:text-white transition-colors disabled:opacity-60"
                                            >
                                                {applyingVersionIndex === idx + 1 ? 'Đang khôi phục...' : 'Khôi phục'}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="border-t border-gray-100 dark:border-white/10 px-4 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur w-full">
                <div className="flex flex-wrap items-center gap-2 justify-center">
                {permissions.canShowWorkflow && (
                    <button
                        type="button"
                        onClick={() => setShowWorkflowModal(true)}
                        className={actionButtonClass}
                    >
                        <Activity size={14} /> Luồng xử lý
                    </button>
                )}
                {permissions.canRequestEditPermission && (
                    <button
                        type="button"
                        onClick={() => handleAction('requestEdit')}
                        className={actionButtonClass}
                    >
                        <Users size={14} /> Yêu cầu
                    </button>
                )}
                {permissions.canViewEditRequests && (
                    <button
                        type="button"
                        onClick={() => setShowEditRequestsModal(true)}
                        className={actionButtonClass}
                    >
                        <Clock size={14} /> Duyệt yêu cầu
                    </button>
                )}
                {permissions.canShowEditButton && (
                    <button
                        type="button"
                        onClick={() => handleAction('edit')}
                        className={actionButtonClass}
                    >
                        <Edit size={14} /> Sửa
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => handleDownloadReport('docx')}
                    className={actionButtonClass}
                >
                    <Download size={14} /> Tải báo cáo
                </button>
                {Boolean(report?.criteriaId) && (
                    <button
                        type="button"
                        onClick={() => {
                            setCriteriaAiResult(null)
                            setShowCriteriaAiModal(true)
                        }}
                        className={actionButtonClass}
                    >
                        <Sparkles size={14} className="text-amber-500" /> AI kiểm tra
                    </button>
                )}
                {permissions.canMakePublic && (
                    <button
                        type="button"
                        onClick={() => handleAction('makePublic')}
                        className={actionButtonClass}
                    >
                        <Send size={14} /> Công khai báo cáo
                    </button>
                )}
                {permissions.canRetractPublic && (
                    <button
                        type="button"
                        onClick={() => handleAction('retractPublic')}
                        className={actionButtonClass}
                    >
                        <RotateCcw size={14} /> Thu hồi công khai
                    </button>
                )}
                {permissions.canApproveOrRejectReport && (
                    <>
                        <button
                            type="button"
                            onClick={() => handleAction('approve')}
                            className={actionButtonClass}
                        >
                            <CheckCircle size={14} /> Duyệt
                        </button>
                        <button
                            type="button"
                            onClick={() => handleAction('reject')}
                            className={actionButtonClass}
                        >
                            <XCircle size={14} /> Từ chối
                        </button>
                    </>
                )}
                {permissions.canPublish && (
                    <button
                        type="button"
                        onClick={() => handleAction('publish')}
                        className={actionButtonClass}
                    >
                        <Send size={14} /> Phát hành
                    </button>
                )}
                {permissions.canUnpublish && (
                    <button
                        type="button"
                        onClick={() => handleAction('unpublish')}
                        className={actionButtonClass}
                    >
                        <RotateCcw size={14} /> Thu hồi phát hành
                    </button>
                )}
                {permissions.canDelete && (
                    <button
                        type="button"
                        onClick={() => handleAction('delete')}
                        className={dangerButtonClass}
                    >
                        <Trash2 size={14} /> Xóa
                    </button>
                )}
                <button
                    type="button"
                    onClick={onClose}
                    className={actionButtonClass}
                >
                    <XCircle size={14} /> Đóng
                </button>
                </div>
            </div>

            <EditRequestsPopup
                isOpen={showEditRequestsModal}
                onClose={() => setShowEditRequestsModal(false)}
                report={report}
                user={user}
                onActionComplete={() => {
                    fetchReportDetail()
                }}
            />

            {showWorkflowModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-[10030] p-4">
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={() => setShowWorkflowModal(false)}
                        className="absolute inset-0"
                    />
                    <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-[0_24px_90px_rgba(0,0,0,0.35)] w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-2 border-gray-300 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/10">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between bg-gradient-to-r from-sky-50 to-white dark:from-white/5 dark:to-slate-900">
                            <div className="flex items-center gap-2">
                                <Activity className="w-5 h-5 text-sky-600" />
                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">Luồng xử lý</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowWorkflowModal(false)}
                                className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-white/10 text-gray-600 dark:text-slate-300"
                                title="Đóng"
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 bg-white dark:bg-slate-900">
                            <div className="mb-6 flex items-center justify-between px-2">
                                <span className="text-sm text-gray-500 dark:text-slate-400 font-medium">Trạng thái hiện tại</span>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(report?.status)}`}>
                                    {getStatusLabel(report?.status)}
                                </span>
                            </div>

                            <div className="relative px-2">
                                {/* Đường kẻ dọc nối các bước */}
                                <div className="absolute left-[21px] top-2 bottom-2 w-0.5 bg-gray-100 dark:bg-white/10" />

                                <div className="space-y-8">
                                    {[
                                        {
                                            id: '01',
                                            title: 'Ngày tạo',
                                            date: report?.createdAt,
                                            icon: <FileText size={18} />,
                                            color: 'sky',
                                            isActive: true
                                        },
                                        {
                                            id: '02',
                                            title: 'Ngày nộp',
                                            date: report?.submittedAt || report?.publicAt || report?.taskId?.submittedAt,
                                            icon: <Clock size={18} />,
                                            color: 'indigo',
                                            isActive: !!(report?.submittedAt || report?.publicAt || report?.taskId?.submittedAt)
                                        },
                                        {
                                            id: '03',
                                            title: 'Ngày duyệt',
                                            date: report?.approvedAt || report?.evaluatedAt || report?.metadata?.approvedAt,
                                            icon: <CheckCircle size={18} />,
                                            color: 'green',
                                            isActive: !!(report?.approvedAt || report?.evaluatedAt || report?.metadata?.approvedAt)
                                        },
                                        {
                                            id: '04',
                                            title: 'Ngày phát hành',
                                            date: report?.publishedAt,
                                            icon: <Activity size={18} />,
                                            color: 'purple',
                                            isActive: !!(report?.publishedAt)
                                        }
                                    ].map((step, index) => (
                                        <div key={step.id} className="relative flex items-start gap-4 group">
                                            {/* Điểm nút Timeline */}
                                            <div className={`relative z-10 w-[42px] h-[42px] rounded-full flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm
                                                ${step.isActive 
                                                    ? `bg-${step.color}-600 text-white ring-4 ring-${step.color}-100 dark:ring-${step.color}-900/30 scale-110` 
                                                    : 'bg-white dark:bg-slate-800 text-gray-400 border-2 border-gray-100 dark:border-white/10'}`}>
                                                {step.icon}
                                            </div>

                                            {/* Nội dung bước */}
                                            <div className={`flex-1 p-4 rounded-2xl border transition-all duration-300 
                                                ${step.isActive 
                                                    ? `bg-${step.color}-50/50 dark:bg-${step.color}-500/10 border-${step.color}-100 dark:border-${step.color}-500/20 shadow-sm` 
                                                    : 'bg-white dark:bg-transparent border-gray-100 dark:border-white/5 opacity-60'}`}>
                                                <div className="flex items-center justify-between mb-1">
                                                    <h4 className={`text-sm font-bold ${step.isActive ? `text-${step.color}-700 dark:text-${step.color}-300` : 'text-gray-500'}`}>
                                                        {step.title}
                                                    </h4>
                                                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border 
                                                        ${step.isActive 
                                                            ? `bg-${step.color}-100/50 dark:bg-${step.color}-500/20 text-${step.color}-600 border-${step.color}-200/50` 
                                                            : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                        {step.id}
                                                    </span>
                                                </div>
                                                <p className={`text-sm font-semibold ${step.isActive ? 'text-gray-900 dark:text-slate-100' : 'text-gray-400'}`}>
                                                    {step.date ? formatDateTimeFull(step.date) : 'Chưa cập nhật'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-end">
                            <button
                                type="button"
                                onClick={() => setShowWorkflowModal(false)}
                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-white/5 font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                            >
                                <XCircle size={16} /> Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {previewContent && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[10040] p-4">
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={() => {
                            setPreviewContent(null)
                            setPreviewVersionIndex(null)
                        }}
                        className="absolute inset-0"
                    />
                    <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-white/10">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
                            <div className="text-base font-bold text-gray-900 dark:text-slate-100">
                                Xem phiên bản {previewVersionIndex}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewContent(null)
                                    setPreviewVersionIndex(null)
                                }}
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-600 dark:text-slate-200"
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        </div>
                        <div
                            className="p-6 sm:p-8 overflow-y-auto flex-1 !bg-white !text-black"
                            style={{ backgroundColor: '#ffffff', color: '#000000' }}
                        >
                            <div
                                className="report-typography-content w-full !bg-white !text-black"
                                style={{ backgroundColor: '#ffffff', color: '#000000' }}
                                onClick={handleContentClick}
                                dangerouslySetInnerHTML={{ __html: getDisplayReportContentHtml(previewContent) }}
                            />
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewContent(null)
                                    setPreviewVersionIndex(null)
                                }}
                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-white/5"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {previewAttachedOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[10041] p-4">
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={() => {
                            setPreviewAttachedOpen(false)
                            setPreviewAttachedUrl(null)
                        }}
                        className="absolute inset-0"
                    />
                    <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-white/10">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
                            <div className="text-base font-bold text-gray-900 dark:text-slate-100 truncate">
                                Xem file đính kèm
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewAttachedOpen(false)
                                    setPreviewAttachedUrl(null)
                                }}
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-600 dark:text-slate-200"
                                title="Đóng"
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1">
                            {renderAttachedPreview()}
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewAttachedOpen(false)
                                    setPreviewAttachedUrl(null)
                                }}
                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-white/5"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {previewEvidenceOpen && previewEvidenceUrl && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[10042] p-4">
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={() => {
                            setPreviewEvidenceOpen(false)
                            setPreviewEvidenceUrl(null)
                            setPreviewEvidenceName(null)
                        }}
                        className="absolute inset-0"
                    />
                    <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-white/10">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
                            <div className="text-base font-bold text-gray-900 dark:text-slate-100 truncate">
                                Xem file minh chứng: {previewEvidenceName}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewEvidenceOpen(false)
                                    setPreviewEvidenceUrl(null)
                                    setPreviewEvidenceName(null)
                                }}
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-600 dark:text-slate-200"
                                title="Đóng"
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1">
                            <iframe
                                src={previewEvidenceUrl}
                                title={previewEvidenceName}
                                className="w-full h-[70vh] border-0"
                            />
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewEvidenceOpen(false)
                                    setPreviewEvidenceUrl(null)
                                    setPreviewEvidenceName(null)
                                }}
                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-white/5"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}
