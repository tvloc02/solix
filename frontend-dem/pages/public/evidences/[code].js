import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../../contexts/AuthContext'
import {
    ChevronRight,
    FileText,
    Download,
    Eye,
    X,
    Loader2,
    AlertCircle,
    Home,
    FolderOpen,
    BookOpen,
    ArrowLeft,
    Target,
    CheckSquare,
    Layers
} from 'lucide-react'
import publicEvidenceAPI from '../../../services/publicEvidenceService'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

const InfoButton = ({ icon: Icon, label, value }) => {
    const style = { bg: 'bg-blue-50', text: 'text-blue-700' };

    return (
        <div className={`p-4 rounded-xl border border-gray-200 ${style.bg}`}>
            <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${style.text}`} />
                <span className={`text-xs font-semibold ${style.text}`}>{label}</span>
            </div>
            <p className="font-bold text-slate-800 mt-1.5 text-sm">{value}</p>
        </div>
    )
}

export default function PublicEvidenceBrowser() {
    const router = useRouter()
    const { code } = router.query

    const { user, token, isLoading: authLoading } = useAuth()
    const isAuthenticated = Boolean(user) || Boolean(token)

    const [data, setData] = useState(null)
    const [evidence, setEvidence] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    // Trạng thái lựa chọn
    const [selectedAcademicYear, setSelectedAcademicYear] = useState(null)
    const [selectedProgram, setSelectedProgram] = useState(null)
    const [selectedStandard, setSelectedStandard] = useState(null)
    const [selectedCriteria, setSelectedCriteria] = useState(null)
    const [selectedEvidence, setSelectedEvidence] = useState(null)

    // Modal xem file
    const [viewingFile, setViewingFile] = useState(null)
    const [fileContent, setFileContent] = useState(null)
    const [fileLoading, setFileLoading] = useState(false)

    useEffect(() => {
        if (authLoading) return
        if (!isAuthenticated) {
            const returnUrl = router.asPath
            if (typeof window !== 'undefined') {
                localStorage.setItem('postLoginRedirect', returnUrl)
            }
            router.replace(`/login?returnUrl=${encodeURIComponent(returnUrl)}`)
            return
        }

        if (code) {
            fetchEvidenceByIdentifier(code)
        } else {
            fetchHierarchyData()
        }
    }, [code, authLoading, isAuthenticated, router.asPath])

    if (authLoading || !isAuthenticated) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50 flex items-center justify-center relative">
                {/* Nút Trang chủ khi đang loading */}
                <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="fixed top-4 left-4 z-50 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-slate-700 shadow-md hover:shadow-lg border border-blue-100 text-sm font-semibold hover:bg-blue-50 transition-all"
                >
                    <Home className="w-4 h-4" />
                    <span>Trang chủ</span>
                </button>

                <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                    </div>
                    <p className="text-slate-700 font-semibold text-lg">Đang chuyển đến trang đăng nhập...</p>
                </div>
            </div>
        )
    }

    const isLikelyObjectId = (value) => {
        return typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value.trim())
    }

    const resolveScopeFilters = () => {
        const fromQuery = {
            academicYearId: typeof router.query?.academicYearId === 'string' ? router.query.academicYearId : '',
            programId: typeof router.query?.programId === 'string' ? router.query.programId : '',
            programSubCycleId: typeof router.query?.programSubCycleId === 'string' ? router.query.programSubCycleId : '',
            standardId: typeof router.query?.standardId === 'string' ? router.query.standardId : '',
            criteriaId: typeof router.query?.criteriaId === 'string' ? router.query.criteriaId : ''
        }

        const filters = {
            academicYearId: fromQuery.academicYearId,
            programId: fromQuery.programId,
            programSubCycleId: fromQuery.programSubCycleId,
            standardId: fromQuery.standardId,
            criteriaId: fromQuery.criteriaId
        }

        if (typeof window !== 'undefined') {
            try {
                if (!filters.academicYearId) {
                    const selectedYearRaw = window.localStorage.getItem('selected_academic_year')
                    if (selectedYearRaw) {
                        const parsed = JSON.parse(selectedYearRaw)
                        const extracted = String(parsed?._id || parsed?.id || '')
                        if (isLikelyObjectId(extracted)) {
                            filters.academicYearId = extracted
                        }
                    }
                }
            } catch {
            }

            try {
                if (!filters.programId) {
                    const storedProg = window.localStorage.getItem('selectedProgramId') || ''
                    if (isLikelyObjectId(storedProg)) {
                        filters.programId = storedProg
                    }
                }
            } catch {
            }

            try {
                if (!filters.programSubCycleId && filters.programId && filters.academicYearId) {
                    const stored = window.localStorage.getItem(`selectedProgramSubCycleId_${filters.programId}_${filters.academicYearId}`)
                    if (stored && isLikelyObjectId(stored)) {
                        filters.programSubCycleId = stored
                    }
                }
            } catch {
            }
        }

        return {
            academicYearId: isLikelyObjectId(filters.academicYearId) ? filters.academicYearId.trim() : undefined,
            programId: isLikelyObjectId(filters.programId) ? filters.programId.trim() : undefined,
            programSubCycleId: isLikelyObjectId(filters.programSubCycleId) ? filters.programSubCycleId.trim() : undefined,
            standardId: isLikelyObjectId(filters.standardId) ? filters.standardId.trim() : undefined,
            criteriaId: isLikelyObjectId(filters.criteriaId) ? filters.criteriaId.trim() : undefined
        }
    }

    const fetchEvidenceByIdentifier = async (identifier) => {
        try {
            setLoading(true)
            setError(null)

            let result
            const scopeFilters = resolveScopeFilters()

            const cleanIdentifier = String(identifier || '').trim()
            const idMatch = cleanIdentifier.match(/^id[\s%20_.-]*([a-fA-F0-9]{24})$/i)
            const extractedId = idMatch ? idMatch[1] : (cleanIdentifier.toLowerCase().startsWith('id-') ? cleanIdentifier.slice(3).trim() : cleanIdentifier)

            if (isLikelyObjectId(extractedId)) {
                try {
                    result = await publicEvidenceAPI.getById(extractedId, scopeFilters)
                } catch (err) {
                    if (err.response?.status === 404) {
                        // Thử lại theo code trong trường hợp link cũ hoặc code trùng với ID
                        result = await publicEvidenceAPI.getByCode(cleanIdentifier, scopeFilters)
                    } else {
                        throw err
                    }
                }
            } else {
                // Không phải ObjectId: coi là mã minh chứng (code)
                try {
                    result = await publicEvidenceAPI.getByCode(cleanIdentifier, scopeFilters)
                } catch (err) {
                    if (err.response?.status === 404 && isLikelyObjectId(extractedId)) {
                        result = await publicEvidenceAPI.getById(extractedId, scopeFilters)
                    } else {
                        throw err
                    }
                }
            }

            if (result?.success) {
                setEvidence(result.data)
            } else {
                setError(result?.message || 'Không tìm thấy minh chứng')
            }
        } catch (err) {
            console.error('Fetch evidence error:', err)
            setError('Không thể tải minh chứng: ' + (err.response?.data?.message || err.message || 'Lỗi hệ thống'))
        } finally {
            setLoading(false)
        }
    }

    const fetchHierarchyData = async () => {
        try {
            setLoading(true)
            setError(null)

            const result = await publicEvidenceAPI.getHierarchy()

            if (result.success) {
                setData(result.data)
            } else {
                setError(result.message || 'Lỗi khi tải dữ liệu')
            }
        } catch (err) {
            console.error('Fetch error:', err)
            setError('Không thể tải dữ liệu: ' + (err.response?.data?.message || err.message || 'Lỗi hệ thống'))
        } finally {
            setLoading(false)
        }
    }

    const getFilteredPrograms = () => selectedAcademicYear
        ? (data?.programs || []).filter(p => p.academicYearId === selectedAcademicYear)
        : []

    const getFilteredStandards = () => selectedAcademicYear && selectedProgram
        ? (data?.standards || []).filter(s =>
            s.academicYearId === selectedAcademicYear &&
            s.programId === selectedProgram
        )
        : []

    const getFilteredCriterias = () => selectedStandard
        ? (data?.criterias || []).filter(c => c.standardId === selectedStandard)
        : []

    const getFilteredEvidences = () => selectedCriteria
        ? (data?.evidences || []).filter(e => e.criteriaId === selectedCriteria)
        : []

    const viewFile = async (file) => {
        setViewingFile(file)
        setFileLoading(true)
        try {
            const response = await fetch(`${API_BASE_URL}/api/files/stream/${file.id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : undefined
            })

            // Nếu API stream lỗi (404/500...), không ném exception mà hiển thị thông báo + cho phép tải xuống
            if (!response.ok) {
                const msg = `Không thể stream file (mã ${response.status}). Vui lòng sử dụng chức năng Tải xuống.`
                console.error('Stream file error:', msg)
                setFileContent({ type: 'error', name: file.originalName, error: msg })
                return
            }

            const mimeType = file.mimeType || 'application/octet-stream'

            // Image
            if (mimeType.startsWith('image/')) {
                const blob = await response.blob()
                const url = URL.createObjectURL(blob)
                setFileContent({ type: 'image', url, name: file.originalName })
                return
            }

            // PDF
            if (mimeType === 'application/pdf') {
                const blob = await response.blob()
                const url = URL.createObjectURL(blob)
                setFileContent({ type: 'pdf', url, name: file.originalName })
                return
            }

            // Office formats (Word, Excel, PowerPoint...) - hiển thị qua Office Online Viewer
            const officeTypes = [
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-powerpoint',
                'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            ]

            if (officeTypes.includes(mimeType)) {
                // Office Online Viewer yêu cầu URL public. Endpoint download hiện cần đăng nhập nên không thể embed.
                // Fallback: không xem trực tiếp, cho phép tải xuống.
                setFileContent({ type: 'unknown', name: file.originalName })
                return
            }

            // Text / JSON
            if (mimeType.startsWith('text/') || mimeType === 'application/json') {
                const text = await response.text()
                setFileContent({ type: 'text', content: text, name: file.originalName })
                return
            }

            // Không hỗ trợ: hiển thị thông báo, vẫn cho phép tải xuống
            setFileContent({ type: 'unknown', name: file.originalName })
        } catch (err) {
            console.error('Error loading file:', err)
            setFileContent({ type: 'error', name: file.originalName, error: err.message })
        } finally {
            setFileLoading(false)
        }
    }

    const downloadFile = (file) => {
        const doDownload = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/files/download/${file.id}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined
                })
                if (!res.ok) {
                    throw new Error(`Download failed (${res.status})`)
                }
                const blob = await res.blob()
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = file.originalName || 'download'
                document.body.appendChild(link)
                link.click()
                link.remove()
                URL.revokeObjectURL(url)
            } catch (e) {
                console.error('Download file error:', e)
            }
        }
        doDownload()
    }

    const formatFileSize = (bytes) => {
        if (!bytes) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })
    }

    const getStatusColor = (status) => {
        const colors = {
            new: 'from-blue-400 to-blue-600',
            in_progress: 'from-blue-700 to-blue-600',
            completed: 'from-indigo-400 to-indigo-600',
            approved: 'from-green-400 to-emerald-600',
            rejected: 'from-red-400 to-rose-600'
        }
        return colors[status] || 'from-blue-400 to-blue-500'
    }

    const resetDependentSelections = (level) => {
        if (level < 1) {
            setSelectedAcademicYear(null)
            setSelectedProgram(null)
            setSelectedStandard(null)
            setSelectedCriteria(null)
            setSelectedEvidence(null)
        }
        if (level < 2) {
            setSelectedProgram(null)
            setSelectedStandard(null)
            setSelectedCriteria(null)
            setSelectedEvidence(null)
        }
        if (level < 3) {
            setSelectedStandard(null)
            setSelectedCriteria(null)
            setSelectedEvidence(null)
        }
        if (level < 4) {
            setSelectedCriteria(null)
            setSelectedEvidence(null)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50 flex items-center justify-center relative">
                {/* Nút Trang chủ khi đang loading */}
                <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="fixed top-4 left-4 z-50 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-slate-700 shadow-md hover:shadow-lg border border-blue-100 text-sm font-semibold hover:bg-blue-50 transition-all"
                >
                    <Home className="w-4 h-4" />
                    <span>Trang chủ</span>
                </button>

                <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                    </div>
                    <p className="text-slate-700 font-semibold text-lg">Đang tải dữ liệu...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full border border-blue-200">
                    <div className="flex items-center justify-center w-14 h-14 bg-gradient-to-br from-red-100 to-rose-100 rounded-full mx-auto mb-4">
                        <AlertCircle className="w-7 h-7 text-red-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 text-center mb-2">Lỗi</h1>
                    <p className="text-center text-slate-600 mb-6">{error}</p>
                    <button
                        onClick={() => code ? fetchEvidenceByIdentifier(code) : fetchHierarchyData()}
                        className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
                    >
                        Thử lại
                    </button>
                </div>
            </div>
        )
    }

    if (code && evidence) {
        return (
            <div className="min-h-screen relative overflow-hidden">
                {/* Nút Trang chủ góc trái trên cùng */}
                <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="fixed top-4 left-4 z-50 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-slate-700 shadow-md hover:shadow-lg border border-blue-100 text-sm font-semibold hover:bg-blue-50 transition-all"
                >
                    <Home className="w-4 h-4" />
                    <span>Trang chủ</span>
                </button>

                {/* Background Image - ĐÃ BỎ LỚP MỜ VÀ BLUR */}
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: "url('/images/LoginVer3.png')" }}
                />

                {viewingFile && (
                    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                        <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-blue-200">
                            <div className="flex items-center justify-between p-5 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg text-white">
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <span className="font-semibold text-slate-900 truncate">{viewingFile.originalName}</span>
                                </div>
                                <button
                                    onClick={() => {
                                        setViewingFile(null)
                                        setFileContent(null)
                                    }}
                                    className="p-2 hover:bg-blue-100 rounded-lg transition-all text-slate-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="overflow-auto bg-white" style={{ height: 'calc(90vh - 80px)' }}>
                                {fileLoading ? (
                                    <div className="h-full flex items-center justify-center">
                                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                    </div>
                                ) : fileContent ? (
                                    <>
                                        {fileContent.type === 'image' && (
                                            <div className="h-full flex items-center justify-center p-4 bg-slate-50">
                                                <img
                                                    src={fileContent.url}
                                                    alt={fileContent.name}
                                                    className="max-h-full max-w-full rounded-xl shadow-lg"
                                                />
                                            </div>
                                        )}
                                        {fileContent.type === 'pdf' && (
                                            <iframe
                                                src={fileContent.url}
                                                className="w-full h-full"
                                                title="PDF Viewer"
                                            />
                                        )}
                                        {fileContent.type === 'text' && (
                                            <pre className="p-8 text-slate-700 font-mono text-sm overflow-auto whitespace-pre-wrap bg-slate-50">
                                                {fileContent.content}
                                            </pre>
                                        )}
                                        {fileContent.type === 'unknown' && (
                                            <div className="h-full flex items-center justify-center flex-col gap-4">
                                                <div className="p-4 bg-blue-100 rounded-full">
                                                    <FileText className="w-12 h-12 text-blue-600" />
                                                </div>
                                                <p className="text-slate-600 text-center font-medium">Loại file này không hỗ trợ xem trực tiếp</p>
                                                <button
                                                    onClick={() => downloadFile(viewingFile)}
                                                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2 font-semibold"
                                                >
                                                    <Download className="w-4 h-4" />
                                                    Tải xuống
                                                </button>
                                            </div>
                                        )}
                                        {fileContent.type === 'error' && (
                                            <div className="h-full flex items-center justify-center">
                                                <div className="text-center">
                                                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                                                    <p className="text-red-600 font-semibold">Lỗi khi tải file</p>
                                                    <p className="text-sm text-slate-500 mt-1">{fileContent.error}</p>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : null}
                            </div>
                        </div>
                    </div>
                )}

                <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                    <div className="grid grid-cols-1 lg:grid-cols-3 bg-white/95 rounded-2xl shadow-2xl border border-blue-200 overflow-hidden max-h-[85vh] lg:h-[85vh] min-h-0">

                        <div className="lg:col-span-1 border-r border-blue-100 overflow-y-auto min-h-0">

                            <div className={`bg-gradient-to-r ${getStatusColor(evidence.status)} px-6 py-6 text-white`}>
                                <p className="text-sm font-semibold opacity-90 mb-2">Mã minh chứng</p>
                                <h3 className="text-3xl font-bold mb-3">{evidence.code}</h3>
                                <p className="text-lg font-semibold">{evidence.name}</p>
                                {evidence.description && (
                                    <p className="opacity-90 mt-2 text-sm">{evidence.description}</p>
                                )}
                            </div>

                            <div className="p-6 space-y-3">
                                <InfoButton
                                    icon={FolderOpen}
                                    label="Chuyên đề:"
                                    value={evidence.programId?.name || 'N/A'}
                                />
                                <InfoButton
                                    icon={BookOpen}
                                    label="Chu kỳ:"
                                    value={evidence.academicYearId?.name || 'N/A'}
                                />
                                {(evidence.programSubCycleId || evidence.criteriaId?.programSubCycleId || evidence.standardId?.programSubCycleId) && (
                                    <InfoButton
                                        icon={FolderOpen}
                                        label="Giai đoạn:"
                                        value={(evidence.programSubCycleId?.name || evidence.criteriaId?.programSubCycleId?.name || evidence.standardId?.programSubCycleId?.name) || 'N/A'}
                                    />
                                )}
                                {evidence.standardId && (
                                    <InfoButton
                                        icon={Target}
                                        label="Tiêu chuẩn:"
                                        value={`${evidence.standardId.code} - ${evidence.standardId.name}`}
                                    />
                                )}
                                {evidence.criteriaId && (
                                    <InfoButton
                                        icon={CheckSquare}
                                        label="Tiêu chí:"
                                        value={`${evidence.criteriaId.code} - ${evidence.criteriaId.name}`}
                                    />
                                )}
                            </div>
                        </div>

                        <div className="lg:col-span-2 flex flex-col overflow-hidden min-h-0">
                            {/* Header file */}
                            <div className="p-6 border-b border-blue-100 flex-shrink-0">
                                <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                                    <div className="p-3 bg-blue-100 rounded-lg">
                                        <FileText className="w-6 h-6 text-blue-600" />
                                    </div>
                                    Tệp minh chứng
                                    <span className="ml-auto text-lg text-blue-600 font-semibold bg-blue-50 px-4 py-1 rounded-full">
                                        {evidence.files?.length || 0}
                                    </span>
                                </h3>
                            </div>

                            {/* Danh sách file (có thanh cuộn) */}
                            <div className="overflow-y-auto p-6 space-y-3 flex-1 min-h-0">
                                {evidence.files && evidence.files.length > 0 ? (
                                    evidence.files.map((file, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-5 hover:bg-blue-50 rounded-xl border border-blue-100 transition-all group shadow-sm">
                                            <div className="flex-1 flex items-center gap-4 min-w-0">
                                                <div className="p-3 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg text-blue-600 group-hover:text-blue-700">
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-slate-900 group-hover:text-blue-600 truncate">{file.originalName}</p>
                                                    <p className="text-xs text-slate-500 mt-1">
                                                        {formatFileSize(file.size)} • {formatDate(file.uploadedAt)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                                                <button
                                                    onClick={() => viewFile(file)}
                                                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg text-white rounded-xl font-semibold transition-all text-sm"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    Xem
                                                </button>
                                                <button
                                                    onClick={() => downloadFile(file)}
                                                    className="p-3 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-xl font-semibold transition-all"
                                                >
                                                    <Download className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="flex items-center justify-center h-full min-h-[200px]">
                                        <p className="text-slate-400 text-sm italic text-center py-8">Không có tệp nào</p>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        )
    }

    // Chế độ Duyệt (Browser Mode) - GIỮ NGUYÊN
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50">
            {/* Modal xem file */}
            {viewingFile && (
                <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-blue-200">
                        <div className="flex items-center justify-between p-5 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg text-white">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <span className="font-semibold text-slate-900 truncate">{viewingFile.originalName}</span>
                            </div>
                            <button
                                onClick={() => {
                                    setViewingFile(null)
                                    setFileContent(null)
                                }}
                                className="p-2 hover:bg-blue-100 rounded-lg transition-all text-slate-600"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="overflow-auto bg-white" style={{ height: 'calc(90vh - 80px)' }}>
                            {fileLoading ? (
                                <div className="h-full flex items-center justify-center">
                                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                </div>
                            ) : fileContent ? (
                                <>
                                    {fileContent.type === 'image' && (
                                        <div className="h-full flex items-center justify-center p-4 bg-slate-50">
                                            <img
                                                src={fileContent.url}
                                                alt={fileContent.name}
                                                className="max-h-full max-w-full rounded-xl shadow-lg"
                                            />
                                        </div>
                                    )}
                                    {fileContent.type === 'pdf' && (
                                        <iframe
                                            src={fileContent.url}
                                            className="w-full h-full"
                                            title="PDF Viewer"
                                        />
                                    )}
                                    {fileContent.type === 'text' && (
                                        <pre className="p-8 text-slate-700 font-mono text-sm overflow-auto whitespace-pre-wrap bg-slate-50">
                                            {fileContent.content}
                                        </pre>
                                    )}
                                    {fileContent.type === 'unknown' && (
                                        <div className="h-full flex items-center justify-center flex-col gap-4">
                                            <div className="p-4 bg-blue-100 rounded-full">
                                                <FileText className="w-12 h-12 text-blue-600" />
                                            </div>
                                            <p className="text-slate-600 text-center font-medium">Loại file này không hỗ trợ xem trực tiếp</p>
                                            <button
                                                onClick={() => downloadFile(viewingFile)}
                                                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2 font-semibold"
                                            >
                                                <Download className="w-4 h-4" />
                                                Tải xuống
                                            </button>
                                        </div>
                                    )}
                                    {fileContent.type === 'error' && (
                                        <div className="h-full flex items-center justify-center">
                                            <div className="text-center">
                                                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                                                <p className="text-red-600 font-semibold">Lỗi khi tải file</p>
                                                <p className="text-sm text-slate-500 mt-1">{fileContent.error}</p>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}

            {/* Header MỚI - Chỉ là khoảng trắng để căn chỉnh nội dung */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white px-6 py-5 shadow-xl mb-10">
                <div className="max-w-7xl mx-auto">
                    <h1 className="text-3xl font-bold">Thư viện Minh Chứng</h1>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-6 pb-10">
                {/* Breadcrumb - Vẫn giữ lại làm thanh điều hướng chính */}
                <div className="mb-10">
                    <div className="flex items-center gap-2 text-sm text-slate-600 bg-white p-5 rounded-2xl border border-blue-200 shadow-xl overflow-x-auto">
                        <span className="font-semibold text-slate-700 shrink-0">Trình tự:</span>
                        {selectedAcademicYear ? (
                            <button
                                onClick={() => resetDependentSelections(1)}
                                className='flex items-center gap-2 text-blue-700 font-bold hover:text-blue-900 transition-colors shrink-0'
                            >
                                <BookOpen className='w-4 h-4' />
                                {data?.academicYears?.find(a => a.id === selectedAcademicYear)?.name}
                            </button>
                        ) : (
                            <span className='text-gray-500 italic'>Chọn chu kỳ</span>
                        )}

                        {selectedProgram && (
                            <>
                                <ChevronRight className="w-4 h-4 text-blue-400 shrink-0" />
                                <button
                                    onClick={() => resetDependentSelections(2)}
                                    className='flex items-center gap-2 text-indigo-700 font-bold hover:text-indigo-900 transition-colors shrink-0'
                                >
                                    <FolderOpen className='w-4 h-4' />
                                    {data?.programs?.find(p => p.id === selectedProgram)?.code || 'N/A'}
                                </button>
                            </>
                        )}
                        {selectedStandard && (
                            <>
                                <ChevronRight className="w-4 h-4 text-blue-400 shrink-0" />
                                <button
                                    onClick={() => resetDependentSelections(3)}
                                    className='flex items-center gap-2 text-purple-700 font-bold hover:text-purple-900 transition-colors shrink-0'
                                >
                                    <Target className='w-4 h-4' />
                                    {data?.standards?.find(s => s.id === selectedStandard)?.code}
                                </button>
                            </>
                        )}
                        {selectedCriteria && (
                            <>
                                <ChevronRight className="w-4 h-4 text-blue-400 shrink-0" />
                                <span className="flex items-center gap-2 text-rose-700 font-bold shrink-0">
                                    <CheckSquare className='w-4 h-4' />
                                    {data?.criterias?.find(c => c.id === selectedCriteria)?.code}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                <div className="space-y-8">
                    {/* Chu kỳ */}
                    <CardSelector
                        title="Chu kỳ"
                        icon={BookOpen}
                        items={data?.academicYears}
                        selectedId={selectedAcademicYear}
                        color="blue"
                        onSelect={(id) => {
                            setSelectedAcademicYear(id)
                            resetDependentSelections(1)
                        }}
                        disabled={!selectedAcademicYear}
                        placeholder="Chọn chu kỳ"
                        itemKey="name"
                    />

                    {/* Chuyên đề */}
                    <CardSelector
                        title="Chuyên đề"
                        icon={FolderOpen}
                        items={getFilteredPrograms()}
                        selectedId={selectedProgram}
                        color="indigo"
                        onSelect={(id) => {
                            setSelectedProgram(id)
                            resetDependentSelections(2)
                        }}
                        disabled={!selectedAcademicYear}
                        placeholder="Chọn Chuyên đề"
                        itemKey="name"
                    />

                    {/* Tiêu chuẩn */}
                    <CardSelector
                        title="Tiêu chuẩn"
                        icon={Target}
                        items={getFilteredStandards()}
                        selectedId={selectedStandard}
                        color="purple"
                        onSelect={(id) => {
                            setSelectedStandard(id)
                            resetDependentSelections(3)
                        }}
                        disabled={!selectedProgram}
                        placeholder="Chọn tiêu chuẩn"
                        itemKey="code"
                    />

                    {/* Tiêu chí */}
                    <CardSelector
                        title="Tiêu chí"
                        icon={CheckSquare}
                        items={getFilteredCriterias()}
                        selectedId={selectedCriteria}
                        color="pink"
                        onSelect={(id) => {
                            setSelectedCriteria(id)
                            resetDependentSelections(4)
                        }}
                        disabled={!selectedStandard}
                        placeholder="Chọn tiêu chí"
                        itemKey="code"
                    />

                    {/* Minh chứng */}
                    <CardSelector
                        title="Minh chứng"
                        icon={FileText}
                        items={getFilteredEvidences()}
                        selectedId={selectedEvidence}
                        color="amber"
                        onSelect={(id) => {
                            setSelectedEvidence(id)
                            const evidence = getFilteredEvidences().find(e => e.id === id)
                            if (evidence && evidence.files && evidence.files.length > 0) {
                                // Tự động mở file đầu tiên trong chế độ browser khi chọn
                                viewFile(evidence.files[0])
                            }
                        }}
                        disabled={!selectedCriteria}
                        placeholder="Chọn minh chứng"
                        itemKey="code"
                    />
                </div>
            </div>
        </div>
    )
}

// Sub-Component CardSelector đã được sửa để hiển thị horizontal scrolling
const CardSelector = ({ title, icon: Icon, items, selectedId, color, onSelect, disabled, placeholder, itemKey = 'name' }) => {
    const colorMap = {
        blue: { from: 'from-blue-500', to: 'to-blue-600', hover: 'hover:bg-blue-50', text: 'text-blue-700' },
        indigo: { from: 'from-indigo-500', to: 'to-indigo-600', hover: 'hover:bg-indigo-50', text: 'text-indigo-700' },
        cyan: { from: 'from-cyan-500', to: 'to-cyan-600', hover: 'hover:bg-cyan-50', text: 'text-cyan-700' },
        purple: { from: 'from-purple-500', to: 'to-purple-600', hover: 'hover:bg-purple-50', text: 'text-purple-700' },
        pink: { from: 'from-pink-500', to: 'to-rose-600', hover: 'hover:bg-pink-50', text: 'text-pink-700' },
        amber: { from: 'from-amber-500', to: 'to-orange-600', hover: 'hover:bg-amber-50', text: 'text-amber-700' },
    };

    const style = colorMap[color];
    const isDisabled = disabled || items?.length === 0;

    return (
        <div
            className={`bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden transition-all ${isDisabled ? 'opacity-70 cursor-not-allowed' : 'hover:shadow-2xl'}`}
        >
            <div className={`bg-gradient-to-r ${style.from} ${style.to} px-5 py-4`}>
                <h2 className="font-bold text-white flex items-center gap-2">
                    <Icon className="w-5 h-5" />
                    {title}
                </h2>
            </div>
            <div className="p-4 min-h-[100px]"> {/* Bỏ overflow-y-auto và max-height */}
                {isDisabled ? (
                    <p className="text-slate-400 text-sm italic text-center py-4">{placeholder || 'Không có dữ liệu'}</p>
                ) : (
                    <div className="flex space-x-3 overflow-x-auto pb-2"> {/* Thêm horizontal scrolling container */}
                        {items.map(item => {
                            const isSelected = selectedId === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => onSelect(item.id)}
                                    className={`flex-shrink-0 w-60 text-left px-4 py-3 rounded-xl transition-all text-sm shadow-md border border-gray-300 ${
                                        isSelected
                                            ? `bg-gradient-to-r ${style.from} ${style.to} text-white font-semibold shadow-lg border-white/30`
                                            : `bg-white ${style.hover} ${style.text} hover:shadow-lg hover:border-gray-400`
                                    }`}
                                >
                                    <div className={`font-bold ${isSelected ? 'text-white' : style.text}`}>
                                        {item[itemKey]}
                                    </div>
                                    {(itemKey === 'code' && item.name) && (
                                        <div className={`text-xs mt-1 ${isSelected ? 'text-white opacity-80' : 'text-slate-700'}`}> - {item.name}</div>
                                    )}
                                    {(itemKey === 'name' && item.code) && (
                                        <div className={`text-xs mt-1 font-mono ${isSelected ? 'text-white opacity-80' : 'text-slate-500'}`}>{item.code}</div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};