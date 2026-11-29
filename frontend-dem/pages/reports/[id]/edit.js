import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'
import { useAuth } from '../../../contexts/AuthContext'
import Layout from '../../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../../components/common/PageHeader'
import ReportEvidencePicker from '../../../components/reports/ReportEvidencePicker'
import EvidenceViewer from '../../../components/reports/EvidenceViewer'
import TinyMCEEditor from '../../../components/reports/TinyMCE'
import toast from 'react-hot-toast'
import { confirmModal } from '../../../components/common/ConfirmModal'
import {
    FileText, Save, ArrowLeft, Upload, BookOpen, Eye,
    Layers, Hash, FileType, AlignLeft, Tag, X, File, AlertCircle,
    RefreshCw, Plus, FilePlus, Lock, Check, Edit2, Zap, Maximize2, Minimize2, Download, ChevronDown, Sparkles
} from 'lucide-react'
import reportService from '../../../services/reportService'
import { apiMethods } from '../../../services/api'
import { default as BaseLayout } from '../../../components/common/Layout'
import NewEvidenceModal from '../../../components/reports/NewEvidenceModal'
import { getLocalStorage } from '../../../utils/helpers'

function RoundedSelect({ value, onChange, options, error, placeholder, getLabel, disabled, onOpen }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const buttonRef = useRef(null)
    const dropdownRef = useRef(null)
    const [dropdownRect, setDropdownRect] = useState(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            const target = event.target
            if (containerRef.current && containerRef.current.contains(target)) return
            if (dropdownRef.current && dropdownRef.current.contains(target)) return
            setOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    useEffect(() => {
        if (!open) return
        const updateRect = () => {
            const el = buttonRef.current
            if (!el || typeof el.getBoundingClientRect !== 'function') return
            const r = el.getBoundingClientRect()
            setDropdownRect({ left: r.left, top: r.bottom, width: r.width })
        }
        updateRect()
        window.addEventListener('scroll', updateRect, true)
        window.addEventListener('resize', updateRect)
        return () => {
            window.removeEventListener('scroll', updateRect, true)
            window.removeEventListener('resize', updateRect)
        }
    }, [open])

    const labelFn = getLabel || ((o) => o.name)
    const selected = options.find(o => o._id === value)

    const handleSelect = (id) => {
        if (disabled) return
        onChange(id)
        setOpen(false)
    }

    return (
        <div className="relative" ref={containerRef}>
            <button
                ref={buttonRef}
                type="button"
                onClick={() => {
                    if (disabled) return
                    setOpen((prev) => {
                        const next = !prev
                        if (next && typeof onOpen === 'function') {
                            onOpen()
                        }
                        return next
                    })
                }}
                disabled={disabled}
                className={`w-full px-4 py-3 border rounded-xl text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white ${
                    disabled
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : error
                            ? 'border-red-300 bg-red-50'
                            : 'border-gray-200'
                }`}
            >
                <span className={`flex-1 min-w-0 pr-2 truncate ${selected ? 'text-gray-900' : 'text-gray-400'}`}>
                    {selected ? labelFn(selected) : (placeholder || 'Chọn')}
                </span>
                <ChevronDown className="ml-2 w-4 h-4 text-gray-400 flex-shrink-0" />
            </button>
            {open && !disabled && (
                typeof document !== 'undefined' && dropdownRect
                    ? createPortal(
                        <div
                            ref={dropdownRef}
                            className="fixed z-[10050] bg-white rounded-xl shadow-xl border border-gray-200 max-h-60 overflow-auto"
                            style={{ left: dropdownRect.left, top: dropdownRect.top + 8, width: dropdownRect.width }}
                        >
                            {options.map(option => (
                                <div
                                    key={option._id}
                                    onClick={() => handleSelect(option._id)}
                                    className={`px-4 py-3 cursor-pointer hover:bg-blue-50 transition-all text-sm ${
                                        option._id === value ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                                    }`}
                                >
                                    {labelFn(option)}
                                </div>
                            ))}
                        </div>,
                        document.body
                    )
                    : (
                        <div className="absolute z-[10003] mt-2 w-full bg-white rounded-xl shadow-xl border border-gray-200 max-h-60 overflow-auto">
                            {options.map(option => (
                                <div
                                    key={option._id}
                                    onClick={() => handleSelect(option._id)}
                                    className={`px-4 py-3 cursor-pointer hover:bg-blue-50 transition-all text-sm ${
                                        option._id === value ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                                    }`}
                                >
                                    {labelFn(option)}
                                </div>
                            ))}
                        </div>
                    )
            )}
        </div>
    )
}

function CriteriaReportPickerModal({ isOpen, reportType, standardId, programId, programSubCycleId, initialReports, onClose, onSelectReports }) {
    const [reports, setReports] = useState([]);
    const [loadingReports, setLoadingReports] = useState(false);
    const [selectedReports, setSelectedReports] = useState(initialReports || []);
    const isOverallTdg = reportType === 'overall_tdg';
    const isStandard = reportType === 'standard';

    const getReportTypeLabel = (type) => {
        const typeMap = {
            'criteria': 'Báo cáo tiêu chí',
            'standard': 'Báo cáo tiêu chuẩn',
            'overall_tdg': 'Báo cáo tổng hợp TĐG'
        }
        return typeMap[type] || type
    }

    const fetchReports = async () => {
        if (!programId || (isStandard && !standardId)) {
            setReports([]);
            return;
        }

        try {
            setLoadingReports(true);
            const params = { reportType, standardId, programId };
            if (programSubCycleId) {
                params.programSubCycleId = programSubCycleId;
            }
            const response = await apiMethods.reports.getInsertable(params);

            const fetchedReports = response.data?.reports || response.data?.data?.reports || []; // Sửa lỗi cấu trúc response

            const initialIds = initialReports.map(ir => ir._id);
            const availableReports = fetchedReports.filter(fr => !initialIds.some(id => id === fr._id));

            setReports(availableReports);
        } catch (error) {
            console.error('Fetch reports error:', error);
            toast.error("Lỗi khi tải danh sách báo cáo có thể chèn.");
            setReports([]);
        } finally {
            setLoadingReports(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchReports();
        }
    }, [isOpen, reportType, standardId, programId, programSubCycleId]);

    const handleToggleSelect = (report) => {
        setSelectedReports(prev => {
            if (prev.some(r => r._id === report._id)) {
                return prev.filter(r => r._id !== report._id);
            } else {
                // Đảm bảo cấu trúc data giống với linkedCriteriaReports
                return [...prev, { ...report, name: report.title, code: report.code, _id: report._id }];
            }
        });
    };

    if (!isOpen) return null;

    const contextReady = isOverallTdg ? !!programId : (isStandard && standardId);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <BookOpen className="w-6 h-6 text-blue-600" />
                        Chọn Báo Cáo Công Khai để Chèn (Cấp thấp hơn)
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto flex-1">
                    {!contextReady ? (
                        <div className="bg-red-50 text-red-800 p-3 rounded-lg">Vui lòng chọn đầy đủ Chuyên đề và Tiêu chuẩn (nếu cần) để tải danh sách báo cáo phù hợp.</div>
                    ) : loadingReports ? (
                        <div className="text-center py-8">Đang tải báo cáo...</div>
                    ) : reports.length === 0 ? (
                        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg">Không tìm thấy báo cáo đã công khai/phát hành phù hợp để chèn.</div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {reports.map(report => (
                                <div
                                    key={report._id}
                                    className={`p-4 border rounded-xl transition-all cursor-pointer flex justify-between items-center ${selectedReports.some(r => r._id === report._id)
                                            ? 'bg-blue-50 border-blue-500 ring-2 ring-200'
                                            : 'bg-white border-gray-200 hover:border-gray-400'
                                        }`}
                                    onClick={() => handleToggleSelect(report)}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-mono text-sm font-semibold text-gray-600">{report.code}</span>
                                            <span className={`text-xs px-2 py-0.5 rounded ${report.type === 'standard' ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'
                                                }`}>
                                                {getReportTypeLabel(report.type)}
                                            </span>
                                        </div>
                                        <p className="font-medium text-gray-900 truncate">{report.title}</p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {report.standard?.code && `Tiêu chuẩn ${report.standard.code}`}
                                            {report.criteria?.code && report.type === 'criteria' && ` | Tiêu chí ${report.criteria.code}`}
                                            {report.createdBy?.fullName && ` | Tác giả: ${report.createdBy.fullName}`}
                                        </p>
                                    </div>
                                    <div className="ml-4">
                                        {selectedReports.some(r => r._id === report._id) ? (
                                            <Check className="w-5 h-5 text-blue-600" />
                                        ) : (
                                            <Plus className="w-5 h-5 text-gray-400 hover:text-blue-600" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-6 border-t flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={() => onSelectReports(selectedReports)}
                        disabled={selectedReports.length === 0}
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-all font-medium"
                    >
                        Chèn {selectedReports.length} Báo Cáo
                    </button>
                </div>
            </div>
        </div>
    );
}

// --- LOGIC UPLOAD FILE MINH CHỨNG TỪ VIEWER (GIẢ ĐỊNH) ---
function EvidenceUploadFile({ evidenceCode, onUploadSuccess }) {
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [evidence, setEvidence] = useState(null);
    const [loadingEvidence, setLoadingEvidence] = useState(true);

    const fetchEvidenceId = useCallback(async () => {
        try {
            setLoadingEvidence(true);
            const response = await apiMethods.evidences.getEvidenceByCode(evidenceCode);
            setEvidence(response.data.data);
        } catch (error) {
            toast.error("Không tìm thấy ID minh chứng.");
        } finally {
            setLoadingEvidence(false);
        }
    }, [evidenceCode]);

    useEffect(() => {
        fetchEvidenceId();
    }, [fetchEvidenceId]);

    const handleFileChange = (e) => {
        setSelectedFiles(Array.from(e.target.files));
    };

    const handleUpload = async () => {
        if (selectedFiles.length === 0 || !evidence) return;

        try {
            setUploading(true);
            await apiMethods.files.uploadMultiple(selectedFiles, evidence._id);
            toast.success("Tải file minh chứng lên thành công!");
            setSelectedFiles([]);
            onUploadSuccess(evidence.code); // Cập nhật trạng thái cha
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi tải file lên.");
        } finally {
            setUploading(false);
        }
    };

    if (loadingEvidence) {
        return <div className="text-center py-4 text-sm text-gray-600">Đang tải chi tiết minh chứng...</div>;
    }

    if (!evidence) return null;

    // Kiểm tra quyền (Giả định: quyền upload đã được backend kiểm tra)
    const canUpload = true;

    return (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
            <h4 className="text-md font-bold text-gray-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" />
                Thêm Files vào Minh chứng ({evidence.code})
            </h4>

            {canUpload ? (
                <>
                    <input
                        type="file"
                        multiple
                        onChange={handleFileChange}
                        accept="*"
                        className="w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-white focus:outline-none"
                    />
                    {selectedFiles.length > 0 && (
                        <p className="text-sm text-gray-600">Đã chọn {selectedFiles.length} file(s).</p>
                    )}
                    <button
                        onClick={handleUpload}
                        disabled={selectedFiles.length === 0 || uploading}
                        className="w-full inline-flex justify-center items-center px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all font-medium text-sm gap-2"
                    >
                        {uploading ? (
                            <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                Đang tải lên...
                            </>
                        ) : (
                            <>
                                <Zap className="w-4 h-4" />
                                Tải {selectedFiles.length} File lên Minh chứng
                            </>
                        )}
                    </button>
                </>
            ) : (
                <div className="text-red-600 text-sm">Bạn không có quyền upload file cho minh chứng này.</div>
            )}
        </div>
    );
}

// --- END SUB COMPONENTS ---

const getReportTypeLabel = (type) => {
    const typeMap = {
        'criteria': 'Báo cáo tiêu chí',
        'standard': 'Báo cáo tiêu chuẩn',
        'overall_tdg': 'Báo cáo tổng hợp TĐG'
    }
    return typeMap[type] || type
}

export default function EditReportPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()
    const { id } = router.query // ID báo cáo để sửa
    const editorRef = useRef(null)
    const isAutoUpdatingContentRef = useRef(false)

    const isEditMode = id && id !== 'new'

    const [originalReport, setOriginalReport] = useState(null); // Báo cáo gốc khi ở chế độ Edit
    const [programs, setPrograms] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [loadingProgramSubCycles, setLoadingProgramSubCycles] = useState(false)

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [isDataLoaded, setIsDataLoaded] = useState(false)

    // State để theo dõi việc cần khóa các trường (sau khi tải dữ liệu)
    const [isLocked, setIsLocked] = useState({
        programId: true,
        programSubCycleId: true,
        standardId: true,
        criteriaId: true,
        reportType: true,
        taskId: false
    });

    const [formData, setFormData] = useState({
        title: '',
        type: 'criteria',
        programId: '',
        programSubCycleId: '',
        standardId: '',
        criteriaId: '',
        content: '',
        contentMethod: 'online_editor',
        summary: '',
        keywords: [],
        taskId: null
    })

    const [formErrors, setFormErrors] = useState({})
    const [keywordInput, setKeywordInput] = useState('')
    const [selectedFile, setSelectedFile] = useState(null)
    const [selectedEvidenceId, setSelectedEvidenceId] = useState(null)
    const [showEvidenceViewer, setShowEvidenceViewer] = useState(false)
    const [showNewEvidenceModal, setShowNewEvidenceModal] = useState(false)
    const [showCriteriaReportPicker, setShowCriteriaReportPicker] = useState(false)
    const [linkedCriteriaReports, setLinkedCriteriaReports] = useState([])
    const [assignedTasks, setAssignedTasks] = useState([])
    const [loadingAssignedTasks, setLoadingAssignedTasks] = useState(false)
    const [isContentDirty, setIsContentDirty] = useState(false)

    const [showTemplatePicker, setShowTemplatePicker] = useState(false)
    const [templates, setTemplates] = useState([])
    const [loadingTemplates, setLoadingTemplates] = useState(false)

    const [isFullscreen, setIsFullscreen] = useState(false)
    const [hideCriteriaEval, setHideCriteriaEval] = useState(false)

    const [textPreviewModal, setTextPreviewModal] = useState({ open: false, title: '', content: '' })

    const openTextPreview = (title, content) => {
        const t = String(title || '').trim()
        const c = String(content || '').trim()
        if (!c) return
        setTextPreviewModal({ open: true, title: t || 'Xem chi tiết', content: c })
    }

    const programLabel = useMemo(() => {
        const pid = String(formData.programId || '')
        const fromList = (Array.isArray(programs) ? programs : []).find((p) => String(p?._id || p?.id) === pid)
        return fromList?.name || originalReport?.programId?.name || ''
    }, [formData.programId, programs, originalReport?.programId])

    const programSubCycleLabel = useMemo(() => {
        const sid = String(formData.programSubCycleId || '')
        const fromList = (Array.isArray(programSubCycles) ? programSubCycles : []).find((s) => String(s?._id || s?.id) === sid)
        return fromList?.name || originalReport?.programSubCycleId?.name || originalReport?.taskId?.programSubCycleId?.name || ''
    }, [formData.programSubCycleId, programSubCycles, originalReport?.programSubCycleId, originalReport?.taskId])

    const standardLabel = useMemo(() => {
        const sid = String(formData.standardId || '')
        const fromList = (Array.isArray(standards) ? standards : []).find((s) => String(s?._id || s?.id) === sid)
        const code = fromList?.code || originalReport?.standardId?.code || ''
        const name = fromList?.name || originalReport?.standardId?.name || ''
        return [code, name].filter(Boolean).join(' - ')
    }, [formData.standardId, standards, originalReport?.standardId])

    const criteriaLabel = useMemo(() => {
        const cid = String(formData.criteriaId || '')
        const fromList = (Array.isArray(criteria) ? criteria : []).find((c) => String(c?._id || c?.id) === cid)
        const code = fromList?.code || originalReport?.criteriaId?.code || ''
        const name = fromList?.name || originalReport?.criteriaId?.name || ''
        return [code, name].filter(Boolean).join(' - ')
    }, [formData.criteriaId, criteria, originalReport?.criteriaId])

    const getLockedProgramLabel = () => {
        const pid = String(formData.programId || '')
        const fromList = (Array.isArray(programs) ? programs : []).find((p) => String(p?._id || p?.id) === pid)
        return fromList?.name || originalReport?.programId?.name || '---'
    }

    const getLockedStandardLabel = () => {
        const sid = String(formData.standardId || '')
        const fromList = (Array.isArray(standards) ? standards : []).find((s) => String(s?._id || s?.id) === sid)
        const code = fromList?.code || originalReport?.standardId?.code || ''
        const name = fromList?.name || originalReport?.standardId?.name || ''
        return [code, name].filter(Boolean).join(' - ') || '---'
    }

    const getLockedCriteriaLabel = () => {
        const cid = String(formData.criteriaId || '')
        const fromList = (Array.isArray(criteria) ? criteria : []).find((c) => String(c?._id || c?.id) === cid)
        const code = fromList?.code || originalReport?.criteriaId?.code || ''
        const name = fromList?.name || originalReport?.criteriaId?.name || ''
        return [code, name].filter(Boolean).join(' - ') || '---'
    }

    const fetchAssignedTasks = async (ensureTaskId) => {
        try {
            setLoadingAssignedTasks(true)
            const params = {
                limit: 200,
                sortBy: 'createdAt',
                sortOrder: 'desc',
            }
            if (formData.type) {
                params.reportType = formData.type
            }
            if (formData.programId) {
                params.programId = formData.programId
            }
            if (formData.programSubCycleId) {
                params.programSubCycleId = formData.programSubCycleId
            }
            if ((formData.type === 'standard' || formData.type === 'criteria') && formData.standardId) {
                params.standardId = formData.standardId
            }
            if (formData.type === 'criteria' && formData.criteriaId) {
                params.criteriaId = formData.criteriaId
            }
            const response = await apiMethods.tasks.getAssignedTasks(params)
            const payload = response?.data
            let list = Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload) ? payload : [])
            list = Array.isArray(list) ? list : []

            console.log('Fetched assigned tasks:', list.length, 'tasks')
            console.log('Ensure taskId:', ensureTaskId)
            console.log('Current formData.taskId:', formData.taskId)

            setAssignedTasks(list)
            console.log('Final assigned tasks list:', list.length)
        } catch (error) {
            console.error('Fetch assigned tasks error:', error)
            setAssignedTasks([])
        } finally {
            setLoadingAssignedTasks(false)
        }
    }

    const handleBackToList = useCallback(() => {
        const type = formData.type || 'criteria'
        const programId = formData.programId || ''
        const url = `/reports/reports?type=${type}${programId ? `&programId=${programId}` : ''}`
        router.push(url)
    }, [formData.type, formData.programId, router])

    const getNhanBaoCaoTheoNhiemVu = (task) => {
        const maNhiemVu = task?.taskCode || task?._id || ''
        const report = task?.reportId
        if (!report) return maNhiemVu || 'Chưa có dữ liệu'
        if (!report) {
            return maNhiemVu ? `${maNhiemVu} (Chưa có báo cáo)` : 'Chưa có dữ liệu'
        }
        const maBaoCao = typeof report === 'object' ? (report?.code || '') : ''
        const trangThaiBaoCao = typeof report === 'object' ? getBaoCaoTrangThai(report?.status) : ''
        const suffix = maBaoCao
            ? `Báo cáo ${maBaoCao}${trangThaiBaoCao ? ` - ${trangThaiBaoCao}` : ''}`
            : (trangThaiBaoCao ? `Đã có báo cáo - ${trangThaiBaoCao}` : 'Đã có báo cáo')
        return maNhiemVu ? `${maNhiemVu} - ${suffix}` : suffix
    }

    const getSelectedTaskForDisplay = useCallback(() => {
        const taskIdValue = typeof formData.taskId === 'object' ? formData.taskId?._id : formData.taskId
        const fromAssignedList = assignedTasks.find(t => String(t._id) === String(taskIdValue))
        if (fromAssignedList) return fromAssignedList
        return originalReport?.taskId || null
    }, [assignedTasks, formData.taskId, originalReport])

    const getBaoCaoTrangThai = (status) => {
        const statusMap = {
            'draft': 'Nháp',
            'submitted': 'Đã nộp',
            'approved': 'Đã duyệt',
            'rejected': 'Đã từ chối',
            'returned': 'Đã trả về'
        }
        return statusMap[status] || status
    }

    const breadcrumbItems = [
        { name: 'Báo cáo', icon: FileText, path: '/reports/reports' },
        { name: isEditMode ? (originalReport?.code || 'Chỉnh sửa báo cáo') : 'Tạo báo cáo mới', icon: isEditMode ? Edit2 : Plus }
    ]

    const selectedAcademicYear = useMemo(() => {
        if (typeof window === 'undefined') return null
        return getLocalStorage('selected_academic_year')
    }, [])

    const effectiveAcademicYearId = useMemo(() => {
        return (
            originalReport?.academicYearId?._id
            || originalReport?.academicYearId
            || selectedAcademicYear?._id
            || selectedAcademicYear?.id
            || null
        )
    }, [originalReport?.academicYearId, selectedAcademicYear])

    const academicYearLabel = useMemo(() => {
        const ay = originalReport?.academicYearId || selectedAcademicYear
        if (!ay || typeof ay !== 'object') return ''
        const name = String(ay?.name || '').trim()
        const code = String(ay?.code || '').trim()
        if (name && code) return `${name} - ${code}`
        return name || code || ''
    }, [originalReport?.academicYearId, selectedAcademicYear])

    const sortedProgramSubCycles = useMemo(() => {
        const list = Array.isArray(programSubCycles) ? [...programSubCycles] : []
        return list.sort((a, b) => (Number(a?.order || 0) - Number(b?.order || 0)))
    }, [programSubCycles])

    const fetchTemplates = async () => {
        try {
            setLoadingTemplates(true)
            const res = await apiMethods.reportTemplates.getAll()
            const data = res.data?.data || res.data
            setTemplates(Array.isArray(data) ? data : [])
        } catch (error) {
            console.error('Fetch report templates error (edit):', error)
            toast.error('Không thể tải danh sách mẫu báo cáo')
            setTemplates([])
        } finally {
            setLoadingTemplates(false)
        }
    }

    const handleOpenTemplatePicker = async () => {
        await fetchTemplates()
        setShowTemplatePicker(true)
    }

    const applyTemplateContent = (template) => {
        if (!template || !template.content) return

        if (!editorRef.current || typeof editorRef.current.insertHTML !== 'function') {
            toast.error('Không thể chèn nội dung mẫu vào trình soạn thảo.')
            return
        }

        try {
            const success = editorRef.current.insertHTML(template.content)
            if (!success) {
                toast.error('Không thể chèn nội dung mẫu. Vui lòng thử lại.')
                return
            }

            const newContent = editorRef.current.getContent?.() || formData.content
            setFormData(prev => ({ ...prev, content: newContent }))
            toast.success('Đã chèn nội dung mẫu vào báo cáo')
        } catch (e) {
            console.error('applyTemplateContent (edit) insert error:', e)
            toast.error('Lỗi khi chèn nội dung mẫu báo cáo')
        }
    }

    const mapReportToForm = (reportData) => {
        return {
            title: reportData.title || '',
            type: reportData.type || 'criteria',
            programId: reportData.programId?._id || reportData.programId || '',
            programSubCycleId: reportData.programSubCycleId?._id || reportData.programSubCycleId || reportData.taskId?.programSubCycleId?._id || reportData.taskId?.programSubCycleId || '',
            standardId: reportData.standardId?._id || reportData.standardId || '',
            criteriaId: reportData.criteriaId?._id || reportData.criteriaId || '',
            content: reportData.content || '',
            contentMethod: reportData.contentMethod || 'online_editor',
            summary: reportData.summary || '',
            keywords: reportData.keywords || [],
            taskId: reportData.taskId?._id || reportData.taskId || null
        }
    }

    const fetchInitialData = async () => {
        if (!isEditMode) return;

        try {
            const [programsRes, reportRes] = await Promise.all([
                apiMethods.programs.getAll(),
                apiMethods.reports.getById(id)
            ]);

            const reportData = reportRes?.data?.data;

            // Kiểm tra quyền chỉnh sửa
            // Giả định quyền đã được kiểm tra ở trang [id].js trước khi chuyển hướng đến đây.
            // Nếu API getById trả về 403, nó sẽ bị intercept và toast error.

            setPrograms(programsRes?.data?.data?.programs || []);

            // Load initial linked reports
            const initialLinkedReports = reportData.linkedCriteriaReports?.map(reportId => {
                // Tạm thởi chỉ lấy ID và code/name nếu có trong reportData (chủ yếu là ID)
                // Cần một endpoint để lấy chi tiết linked reports nếu muốn hiển thị tên
                // Tạm thởi đặt placeholder
                return { _id: reportId, name: 'Đã liên kết', code: 'N/A' };
            }) || [];

            setLinkedCriteriaReports(initialLinkedReports);

            setOriginalReport(reportData);
            setFormData(mapReportToForm(reportData));

            // Luôn fetch assigned tasks để user có thể chọn nhiệm vụ nếu báo cáo chưa có
            // Truyền taskId để đảm bảo task đó có trong danh sách
            fetchAssignedTasks(reportData.taskId);

            // Thiết lập khóa cố định cho edit mode
            // Chỉ khóa taskId nếu báo cáo đã có nhiệm vụ được giao
            setIsLocked({
                programId: true,
                programSubCycleId: true,
                standardId: true,
                criteriaId: true,
                reportType: true,
                taskId: !!reportData.taskId
            });

        } catch (error) {
            console.error('Fetch initial data error:', error);
            setMessage({ type: 'error', text: 'Lỗi tải báo cáo gốc. Quay lại trang danh sách.' });
            handleBackToList();
        }
        setIsDataLoaded(true);
    }

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        } else if (user && router.isReady && !isDataLoaded) {
            setLoading(true);
            fetchInitialData().finally(() => setLoading(false));
        }
    }, [user, isLoading, router.isReady, isDataLoaded])

    useEffect(() => {
        if (formData.programId) {
            fetchStandards()
            fetchProgramSubCycles()
        } else {
            setStandards([]);
            setCriteria([]);
            setProgramSubCycles([])
        }
    }, [formData.programId])

    useEffect(() => {
        if (!formData.programId) return
        fetchStandards()
    }, [formData.programId, formData.programSubCycleId, effectiveAcademicYearId])

    useEffect(() => {
        if (!formData.programId) return
        fetchProgramSubCycles()
    }, [formData.programId, effectiveAcademicYearId])

    useEffect(() => {
        if (formData.standardId) {
            fetchCriteria()
        } else {
            setCriteria([]);
        }
    }, [formData.standardId])

    useEffect(() => {
        // Handle evidence link click in editor
        const handleEvidenceClick = (e) => {
            const target = e.target.closest('.evidence-link')
            if (target) {
                e.preventDefault()
                const evidenceId = target.getAttribute('data-id')
                if (evidenceId) {
                    router.push(`/public/evidences/id-${encodeURIComponent(evidenceId)}`)
                }
            }
        }
        document.addEventListener('click', handleEvidenceClick)
        return () => document.removeEventListener('click', handleEvidenceClick)
    }, [])

    const fetchStandards = async () => {
        if (!formData.programId) return
        try {
            const params = {
                programId: formData.programId,
                status: 'active'
            }
            if (effectiveAcademicYearId) {
                params.academicYearId = effectiveAcademicYearId
            }
            if (formData.programSubCycleId) {
                params.programSubCycleId = formData.programSubCycleId
            }

            const response = await apiMethods.standards.getAll(params)
            const data = response?.data?.data
            const standardsList = Array.isArray(data?.standards)
                ? data.standards
                : (Array.isArray(data) ? data : [])

            setStandards(standardsList)
        } catch (error) {
            console.error('Fetch standards error:', error)
            setMessage({ type: 'error', text: 'Lỗi khi tải danh sách tiêu chuẩn' })
        }
    }

    const fetchCriteria = async () => {
        if (!formData.standardId) return
        try {
            const response = await apiMethods.criteria.getAll({
                standardId: formData.standardId,
                status: 'active',
                ...(effectiveAcademicYearId ? { academicYearId: effectiveAcademicYearId } : {}),
                ...(formData.programId ? { programId: formData.programId } : {}),
                ...(formData.programSubCycleId ? { programSubCycleId: formData.programSubCycleId } : {})
            })

            let criteriaData = []
            if (response?.data?.data) {
                if (Array.isArray(response.data.data.criterias)) {
                    criteriaData = response.data.data.criterias
                } else if (Array.isArray(response.data.data.criteria)) {
                    criteriaData = response.data.data.criteria
                } else if (Array.isArray(response.data.data)) {
                    criteriaData = response.data.data
                }
            }
            setCriteria(criteriaData)
        } catch (error) {
            console.error('Fetch criteria error:', error)
            setMessage({ type: 'error', text: 'Lỗi khi tải danh sách tiêu chí' })
            setCriteria([])
        }
    }

    const fetchProgramSubCycles = async () => {
        if (!formData.programId) {
            setProgramSubCycles([])
            return
        }
        try {
            setLoadingProgramSubCycles(true)
            const academicYearId = effectiveAcademicYearId

            const res = await apiMethods.programSubCycles.getAll({
                programId: formData.programId,
                ...(academicYearId ? { academicYearId } : {}),
                status: 'active'
            })

            const list = res?.data?.data || res?.data || []
            setProgramSubCycles(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch program sub cycles error:', error)
            setProgramSubCycles([])
        } finally {
            setLoadingProgramSubCycles(false)
        }
    }

    const validateForm = () => {
        const errors = {}

        if (!formData.title.trim()) {
            errors.title = 'Tiêu đề báo cáo là bắt buộc'
        }

        if (formData.contentMethod === 'online_editor') {
            const rawContent = editorRef.current?.getContent?.() || ''
            const plainText = formData.type === 'criteria'
                ? stripCriteriaEvalHintsFromContent(rawContent)
                : rawContent
            const tempDiv = document.createElement('div')
            tempDiv.innerHTML = plainText
            const textContent = tempDiv.textContent || ''

            if (!textContent.trim()) {
                errors.content = 'Nội dung báo cáo là bắt buộc (tối thiểu một số ký tự)'
            }
        }

        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleSubmit = async (e, shouldCreateNew = false) => {
        e.preventDefault()

        if (!validateForm()) {
            setMessage({ type: 'error', text: 'Vui lòng điền đầy đủ thông tin' })
            return
        }

        try {
            setSubmitting(true)

            const submitData = {
                title: formData.title,
                type: formData.type,
                programId: formData.programId,
                programSubCycleId: formData.programSubCycleId || null,
                contentMethod: formData.contentMethod,
                summary: formData.summary,
                keywords: formData.keywords,
                taskId: formData.taskId || null,
                linkedCriteriaReports: linkedCriteriaReports.map(r => r._id)
            }

            if (formData.type !== 'overall_tdg') {
                submitData.standardId = formData.standardId
                if (formData.type === 'criteria') {
                    submitData.criteriaId = formData.criteriaId
                }
            }

            if (formData.contentMethod === 'online_editor') {
                const latestEditorContent = editorRef.current?.getContent?.()
                submitData.content = (typeof latestEditorContent === 'string' && latestEditorContent.length > 0)
                    ? latestEditorContent
                    : (formData.content || '')
            } else {
                submitData.content = ''
            }

            let response
            let reportId
            let successMessage

            if (isEditMode && !shouldCreateNew) {
                response = await apiMethods.reports.update(id, submitData)
                reportId = id
                successMessage = 'Cập nhật báo cáo thành công'
            } else {
                response = await reportService.createReport(submitData)
                reportId = response.data._id
                successMessage = 'Tạo bản sao báo cáo thành công'
            }

            if (selectedFile) {
                try {
                    await apiMethods.reports.uploadFile(reportId, selectedFile)
                    successMessage += ' và upload file đính kèm thành công'
                } catch (uploadError) {
                    console.error('Upload error:', uploadError)
                    successMessage += '. Tuy nhiên, có lỗi khi upload file đính kèm'
                }
            }

            toast.success(successMessage)
            handleBackToList()
        } catch (error) {
            console.error('Submit error:', error)
            const errorMessage = error.response?.data?.message || error.message || 'Lỗi tạo/cập nhật báo cáo'
            toast.error(errorMessage)
            setMessage({ type: 'error', text: errorMessage })
        } finally {
            setSubmitting(false)
        }
    }

    const handleAddKeyword = () => {
        if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {
            setFormData({
                ...formData,
                keywords: [...formData.keywords, keywordInput.trim()]
            })
            setKeywordInput('')
        }
    }

    const handleRemoveKeyword = (keyword) => {
        setFormData({
            ...formData,
            keywords: formData.keywords.filter(k => k !== keyword)
        })
    }

    const handleFileSelect = (e) => {
        const file = e.target.files[0]

        if (file) {
            const maxSize = 50 * 1024 * 1024
            if (file.size > maxSize) {
                setMessage({ type: 'error', text: 'File không được vượt quá 50MB' })
                return
            }

            const allowedTypes = [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ]

            if (!allowedTypes.includes(file.type)) {
                setMessage({ type: 'error', text: 'Chỉ chấp nhận file PDF hoặc Word' })
                return
            }

            setSelectedFile(file)
            setFormErrors(prev => ({ ...prev, file: '' }))
        }
    }

    const handleInsertEvidence = ({ id, code }) => {
        if (editorRef.current?.insertEvidenceLink) {
            const ok = editorRef.current.insertEvidenceLink({ id, code })
            if (ok) {
                toast.success(`Đã chèn minh chứng ${code}`)
            } else {
                toast.error('Không thể chèn minh chứng vào báo cáo')
            }
        }
    }

    const handleContentChange = useCallback((content) => {
        setFormData(prev => ({ ...prev, content }))

        if (isAutoUpdatingContentRef.current) {
            isAutoUpdatingContentRef.current = false
            return
        }

        const contentForDirty = formData.type === 'criteria'
            ? stripCriteriaEvalHintsFromContent(content)
            : content

        if (contentForDirty.trim() && !isContentDirty) {
            setIsContentDirty(true)
        } else if (!contentForDirty.trim() && isContentDirty) {
            setIsContentDirty(false)
        }

        if (formErrors.content) {
            setFormErrors(prev => ({ ...prev, content: '' }))
        }
    }, [isContentDirty, formErrors, formData.type])

    function escapeHtml(unsafe) {
        if (unsafe === null || unsafe === undefined) return ''
        return String(unsafe)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;')
    }

    function stripCriteriaEvalHintsFromContent(html) {
        if (typeof document === 'undefined') return String(html || '')
        const wrapper = document.createElement('div')
        wrapper.innerHTML = String(html || '')

        wrapper.querySelectorAll('[data-criteria-hint="true"]').forEach((el) => el.remove())
        return wrapper.innerHTML
    }

    function normalizeCriteriaAnswerIndent(html) {
        if (typeof document === 'undefined') return String(html || '')
        const wrapper = document.createElement('div')
        wrapper.innerHTML = String(html || '')

        wrapper.querySelectorAll('[data-criteria-answer="true"]').forEach((el) => {
            if (!el || !el.style) return
            el.style.marginLeft = '0px'
            el.style.paddingLeft = '0px'
            el.style.textIndent = '0px'

            const margin = el.style.margin || ''
            if (margin && /18pt/i.test(margin)) {
                el.style.margin = '0 0 12px 0'
            }
        })

        return wrapper.innerHTML
    }

    function formatMultilineTextAsHtml(text) {
        const raw = String(text || '')
        const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        const isNumberedList = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))

        if (isNumberedList) {
            const items = lines
                .map(l => l.replace(/^\d+\s*[\.|\)]\s+/, ''))
                .map(l => `<li>${escapeHtml(l)}</li>`)
                .join('')
            return `<ol style="margin:0 0 10px 18pt; padding-left:0;">${items}</ol>`
        }

        const paragraphs = raw
            .split(/\r?\n\s*\r?\n/)
            .map(p => p.trim())
            .filter(Boolean)

        const blocks = paragraphs
            .map(p => {
                const hint = `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">${escapeHtml(p).replace(/\r?\n/g, '<br />')}</div>`
                const answer = `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`
                return `${hint}${answer}`
            })
            .join('')

        return blocks
    }

    function buildCriteriaEvalBlockHtml(detail) {
        const parts = []

        parts.push(`<p data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="margin:0 0 10px 0; color:#6b7280; font-style:italic;">Tiêu chí đánh giá</p>`)

        if (detail?.requirements) {
            const raw = String(detail.requirements || '')
            const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
            const isNumberedList = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))

            if (isNumberedList) {
                const blocks = lines
                    .map((l, idx) => {
                        const item = l.replace(/^\d+\s*[\.|\)]\s+/, '')
                        const hint = (
                            `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" ` +
                            `style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">` +
                            `<span style=\"display:inline-block; width:16pt;\">${idx + 1}.</span>` +
                            `${escapeHtml(item)}` +
                            `</div>`
                        )
                        const answer = (
                            `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`
                        )
                        return `${hint}${answer}`
                    })
                    .join('')

                parts.push(blocks)
            } else {
                const paragraphs = raw
                    .split(/\r?\n\s*\r?\n/)
                    .map(p => p.trim())
                    .filter(Boolean)

                const blocks = paragraphs
                    .map(p => {
                        const hint = `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">${escapeHtml(p).replace(/\r?\n/g, '<br />')}</div>`
                        const answer = `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`
                        return `${hint}${answer}`
                    })
                    .join('')

                parts.push(blocks)
            }
        }

        if (detail?.guidelines) {
            parts.push(`<p data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="margin:10px 0 6px 0; color:#6b7280; font-style:italic;">Hướng dẫn</p>`)
            parts.push(`<div data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="color:#6b7280; font-style:italic;">${formatMultilineTextAsHtml(detail.guidelines)}</div>`)
        }

        if (Array.isArray(detail?.indicators) && detail.indicators.length > 0) {
            const items = detail.indicators
                .map(ind => {
                    const name = escapeHtml(ind?.name || '')
                    const desc = ind?.description ? `<br /><span>${escapeHtml(ind.description)}</span>` : ''
                    return `<li>${name}${desc}</li>`
                })
                .join('')

            parts.push(`<p style="margin:10px 0 6px 0; color:#6b7280; font-style:italic;">Chỉ số</p>`)
            parts.push(`<ul style="margin:0 0 10px 18pt; padding-left:0;">${items}</ul>`)
        }

        if (!detail?.requirements && !detail?.guidelines && (!Array.isArray(detail?.indicators) || detail.indicators.length === 0)) {
            parts.push('<p><em>Chưa có tiêu chí đánh giá cho tiêu chí này.</em></p>')
        }

        return (
            `<div data-criteria-eval="true" data-criteria-id="${escapeHtml(detail?._id || '')}" style="margin:0 0 12px 0;">` +
            parts.join('') +
            `</div>`
        )
    }

    function removeCriteriaEvalBlockFromContent(html) {
        const current = String(html || '')
        const markerRe = /<div[^>]*data-criteria-eval=\"true\"[^>]*>[\s\S]*?<\/div>(<p><br\s*\/?><\/p>)?/ig
        return current.replace(markerRe, '')
    }

    function upsertCriteriaEvalBlockIntoContent(html, detail) {
        const current = String(html || '')
        const block = buildCriteriaEvalBlockHtml(detail)
        const markerRe = /<div[^>]*data-criteria-eval=\"true\"[^>]*>[\s\S]*?<\/div>/i
        const openTagRe = /<div[^>]*data-criteria-eval=\"true\"[^>]*>/i

        if (markerRe.test(current)) {
            const openTag = current.match(openTagRe)?.[0] || ''
            const existingId = openTag.match(/data-criteria-id=\"([^\"]*)\"/i)?.[1] || ''
            const nextId = String(detail?._id || '')

            if (existingId && nextId && existingId === nextId) {
                const hasAnswerPlaceholders = /data-criteria-answer=\"true\"/i.test(current)
                if (hasAnswerPlaceholders) {
                    const hasLockedWrapper = /contenteditable=\"false\"/i.test(openTag) || /data-mce-contenteditable=\"false\"/i.test(openTag)
                    const normalized = normalizeCriteriaAnswerIndent(current)
                    if (!hasLockedWrapper) return normalized

                    const unlockedOpenTag = `<div data-criteria-eval="true" data-criteria-id="${escapeHtml(nextId)}" style="margin:0 0 12px 0;">`
                    return normalized.replace(openTagRe, unlockedOpenTag)
                }

                return current.replace(markerRe, block)
            }
            return current.replace(markerRe, block)
        }

        if (!current.trim() || current.trim() === '<p><br></p>' || current.trim() === '<p><br /></p>') {
            return `${block}<p><br></p>${current}`
        }

        return `${block}<p><br></p>${current}`
    }

    const [criteriaDetail, setCriteriaDetail] = useState(null)
    const [loadingCriteriaDetail, setLoadingCriteriaDetail] = useState(false)
    const [showCriteriaAiModal, setShowCriteriaAiModal] = useState(false)
    const [criteriaAiMode, setCriteriaAiMode] = useState('suggest')
    const [criteriaAiLoading, setCriteriaAiLoading] = useState(false)
    const [criteriaAiResult, setCriteriaAiResult] = useState(null)
    const [selectedRequirementIndex, setSelectedRequirementIndex] = useState(0)

    const requirementItems = useMemo(() => {
        const raw = String(criteriaDetail?.requirements || '').trim()
        if (!raw) return []

        const lines = raw
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean)
        const isNumbered = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))
        if (isNumbered) {
            return lines.map(l => l.replace(/^\d+\s*[\.|\)]\s+/, '').trim()).filter(Boolean)
        }

        const paragraphs = raw
            .split(/\r?\n\s*\r?\n/)
            .map(p => p.trim())
            .filter(Boolean)
        return paragraphs.length ? paragraphs : lines
    }, [criteriaDetail?.requirements])

    useEffect(() => {
        setCriteriaAiResult(null)
        setSelectedRequirementIndex(0)
    }, [formData.criteriaId])

    useEffect(() => {
        if (selectedRequirementIndex < 0) return
        if (selectedRequirementIndex >= requirementItems.length) {
            setSelectedRequirementIndex(0)
        }
    }, [selectedRequirementIndex, requirementItems.length])

    const normalizeRequirementText = (s) => {
        const raw = String(s || '').replace(/\s+/g, ' ').trim()
        return raw.replace(/^\d+\s*[\.|\)]\s+/, '').trim()
    }

    const extractRequirementAnswersFromHtml = (html) => {
        if (typeof document === 'undefined') return []
        const raw = String(html || '')
        if (!raw.trim()) return []

        const wrapper = document.createElement('div')
        wrapper.innerHTML = raw

        const container = wrapper.querySelector('[data-criteria-eval="true"]')
        if (!container) return []

        const targets = new Set((Array.isArray(requirementItems) ? requirementItems : []).map(normalizeRequirementText))
        const results = []

        const hints = Array.from(container.querySelectorAll('[data-criteria-hint="true"]'))
        for (const hintEl of hints) {
            const next = hintEl.nextElementSibling
            if (!next || next.getAttribute('data-criteria-answer') !== 'true') continue

            const requirementText = normalizeRequirementText(hintEl.textContent || '')
            if (!requirementText || !targets.has(requirementText)) continue

            const answerText = String(next.textContent || '').replace(/\s+/g, ' ').trim()
            const evidenceCodes = Array.from(next.querySelectorAll('a.evidence-link'))
                .map(a => (a.getAttribute('data-code') || '').trim())
                .filter(Boolean)

            results.push({ requirementText, answerText, evidenceCodes })
        }

        return results
    }

    const getPlainTextFromHtml = (html) => {
        if (typeof document === 'undefined') return String(html || '')
        const tempDiv = document.createElement('div')
        tempDiv.innerHTML = String(html || '')
        return String(tempDiv.textContent || '')
    }

    const handleOpenCriteriaAiSuggest = () => {
        setCriteriaAiMode('suggest')
        setCriteriaAiResult(null)
        setShowCriteriaAiModal(true)
    }

    const handleOpenCriteriaAiEvaluate = () => {
        setCriteriaAiMode('evaluate')
        setCriteriaAiResult(null)
        setShowCriteriaAiModal(true)
    }

    const handleRunCriteriaAiSuggest = async () => {
        if (!formData.criteriaId) {
            toast.error('Vui lòng chọn Tiêu chí')
            return
        }

        const requirementText = requirementItems[selectedRequirementIndex] || ''
        if (!String(requirementText).trim()) {
            toast.error('Không tìm thấy mục tiêu chí đánh giá để gợi ý')
            return
        }

        const rawContent = editorRef.current?.getContent?.() || formData.content || ''
        const existingAnswers = extractRequirementAnswersFromHtml(rawContent)
        const normalizedReq = normalizeRequirementText(requirementText)
        const currentAnswer = String(
            existingAnswers.find(a => normalizeRequirementText(a?.requirementText) === normalizedReq)?.answerText || ''
        ).trim()

        try {
            setCriteriaAiLoading(true)
            setCriteriaAiResult(null)
            const res = await apiMethods.criteriaAi.suggest({
                criteriaId: formData.criteriaId,
                requirementText,
                currentAnswer,
                programId: formData.programId,
                standardId: formData.standardId,
                evidenceLimit: 12,
            })
            const data = res.data?.data || res.data
            setCriteriaAiResult(data?.result || null)
        } catch (error) {
            console.error('criteria-ai suggest error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi AI gợi ý theo tiêu chí')
            setCriteriaAiResult(null)
        } finally {
            setCriteriaAiLoading(false)
        }
    }

    const handleRunCriteriaAiEvaluate = async () => {
        if (!formData.criteriaId) {
            toast.error('Vui lòng chọn Tiêu chí')
            return
        }

        try {
            setCriteriaAiLoading(true)
            setCriteriaAiResult(null)
            const rawContent = editorRef.current?.getContent?.() || formData.content || ''
            const requirementAnswers = extractRequirementAnswersFromHtml(rawContent)
            const cleaned = stripCriteriaEvalHintsFromContent(rawContent)
            const reportContentText = getPlainTextFromHtml(cleaned)

            const res = await apiMethods.criteriaAi.evaluate({
                criteriaId: formData.criteriaId,
                reportContentText,
                requirementAnswers,
                programId: formData.programId,
                standardId: formData.standardId,
                evidenceLimit: 12,
            })
            const data = res.data?.data || res.data
            setCriteriaAiResult(data?.result || null)
        } catch (error) {
            console.error('criteria-ai evaluate error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi AI kiểm tra theo tiêu chí')
            setCriteriaAiResult(null)
        } finally {
            setCriteriaAiLoading(false)
        }
    }

    const handleInsertCriteriaAiSuggestion = () => {
        const html = String(criteriaAiResult?.answerDraftHtml || '').trim()
        if (!html) {
            toast.error('Không có nội dung để chèn')
            return
        }
        if (!editorRef.current || typeof editorRef.current.insertHTML !== 'function') {
            toast.error('Không thể chèn nội dung vào trình soạn thảo')
            return
        }
        const ok = editorRef.current.insertHTML(html)
        if (ok) {
            const newContent = editorRef.current.getContent?.() || formData.content
            setFormData(prev => ({ ...prev, content: newContent }))
            toast.success('Đã chèn gợi ý AI vào báo cáo')
        } else {
            toast.error('Không thể chèn nội dung. Vui lòng thử lại.')
        }
    }

    useEffect(() => {
        const fetchCriteriaDetail = async () => {
            if (formData.type !== 'criteria' || !formData.criteriaId) {
                setCriteriaDetail(null)
                setLoadingCriteriaDetail(false)
                return
            }

            try {
                setCriteriaDetail(null)
                setLoadingCriteriaDetail(true)
                const res = await apiMethods.criteria.getById(formData.criteriaId)
                const data = res.data?.data || res.data
                setCriteriaDetail(data || null)
            } catch (error) {
                console.error('Fetch criteria detail error (edit):', error)
                setCriteriaDetail(null)
            } finally {
                setLoadingCriteriaDetail(false)
            }
        }

        fetchCriteriaDetail()
    }, [formData.type, formData.criteriaId])

    useEffect(() => {
        if (loadingCriteriaDetail) return
        if (formData.contentMethod !== 'online_editor') return

        if (formData.type !== 'criteria') {
            const next = removeCriteriaEvalBlockFromContent(formData.content)
            if (next !== formData.content) {
                isAutoUpdatingContentRef.current = true
                setFormData(prev => ({ ...prev, content: next }))
                if (editorRef.current && editorRef.current.setContent) {
                    editorRef.current.setContent(next)
                }
            }
            return
        }

        if (formData.criteriaId && criteriaDetail) {
            const hasEvalBlock = /data-criteria-eval="true"/i.test(String(formData.content || ''))
            if (!hasEvalBlock) {
                const next = upsertCriteriaEvalBlockIntoContent(formData.content, criteriaDetail)
                if (next !== formData.content) {
                    isAutoUpdatingContentRef.current = true
                    setFormData(prev => ({ ...prev, content: next }))
                    if (editorRef.current && editorRef.current.setContent) {
                        editorRef.current.setContent(next)
                    }
                }
            }
        }
    }, [formData.type, formData.criteriaId, criteriaDetail, loadingCriteriaDetail, formData.contentMethod, formData.content])

    const handleChange = async (field, value) => {
        // Áp dụng khóa cho edit mode
        if (isEditMode && isLocked[field]) {
            // Hiển thị thông báo khóa thay vì bỏ qua
            toast.error(`Trường "${field}" đã bị khóa khi chỉnh sửa báo cáo (ID: ${originalReport?.code})`);
            return;
        }

        if (isContentDirty && ['programId', 'programSubCycleId', 'standardId', 'criteriaId'].includes(field)) {
            const confirmChange = await confirmModal({
                title: 'Cảnh báo thay đổi cấu trúc',
                message: 'Nội dung báo cáo đã thay đổi. Thay đổi Tiêu chuẩn/Tiêu chí/Chuyên đề sẽ xóa nội dung hiện tại. Bạn có chắc chắn muốn tiếp tục?',
                confirmText: 'Tiếp tục',
                type: 'warning'
            })
            if (!confirmChange) return

            setFormData(prev => ({ ...prev, content: '' }))
            setIsContentDirty(false)
            if (editorRef.current) {
                editorRef.current.getContent = () => ''
            }
        }

        setFormData(prev => ({ ...prev, [field]: value }))
        if (formErrors[field]) {
            setFormErrors(prev => ({ ...prev, [field]: '' }))
        }
    }

    const handleOpenNewEvidenceModal = () => {
        // SỬA: Chỉ cần standardId (vì modal sẽ hỏi criteriaId nếu thiếu)
        if (!formData.standardId) {
            toast.error('Vui lòng chọn Tiêu chuẩn trước khi tạo minh chứng mới.')
            return
        }
        setShowNewEvidenceModal(true)
    }

    const handleEvidenceUploadSuccess = (evidenceId) => {
        // Tải lại EvidencePicker để người dùng có thể chèn minh chứng mới
        // Và đóng EvidenceViewer nếu nó đang mở
        setShowEvidenceViewer(false);
        setSelectedEvidenceId(null);
        toast.success(`Minh chứng ${evidenceId} đã được cập nhật/tải file thành công.`)
        // Logic tải lại picker có thể được thực hiện bằng cách thêm state key vào ReportEvidencePicker hoặc force refresh

        // Tạm thởi chỉ thông báo, ReportEvidencePicker sẽ tự tải lại khi context thay đổi
        // hoặc khi user tương tác lại.
    }

    const sanitizeInsertedReportContent = (html) => {

        const raw = String(html || '')

        if (typeof document === 'undefined') return raw



        try {

            const wrapper = document.createElement('div')

            wrapper.innerHTML = raw



            // Loại bỏ hint elements nhưng giữ lại nội dung bên trong
            wrapper.querySelectorAll('[data-criteria-hint="true"]').forEach((el) => {
                const parent = el.parentNode
                if (parent) {
                    while (el.firstChild) {
                        parent.insertBefore(el.firstChild, el)
                    }
                    parent.removeChild(el)
                }
            })



            // Giữ lại eval blocks nhưng loại bỏ data attributes
            wrapper.querySelectorAll('[data-criteria-eval="true"]').forEach((block) => {
                block.removeAttribute('data-criteria-eval')
                block.removeAttribute('data-criteria-hint')
            })



            // Loại bỏ answer elements nếu trống
            wrapper.querySelectorAll('[data-criteria-answer="true"]').forEach((el) => {

                const text = String(el.textContent || '').trim()

                const hasRich = Boolean(el.querySelector('a, img, table, ul, ol'))

                const htmlInner = String(el.innerHTML || '').trim()

                const isOnlyBr = /^<br\s*\/?>(\s*)$/i.test(htmlInner)

                if (!hasRich && !text && isOnlyBr) {

                    el.remove()

                } else {
                    // Loại bỏ data attribute nhưng giữ lại nội dung
                    el.removeAttribute('data-criteria-answer')
                }

            })



            return wrapper.innerHTML

        } catch (e) {

            return raw

        }

    }

    const handleInsertCriteriaReports = (selectedReports) => {
        if (!editorRef.current || typeof editorRef.current.insertHTML !== 'function') {
            toast.error('Lỗi: Không thể truy cập trình soạn thảo.');
            return;
        }

        let htmlToInsert = '';

        selectedReports.forEach((report, index) => {
            htmlToInsert += sanitizeInsertedReportContent(report?.content)

            if (report?.attachedFile && report?._id) {
                const fileName = String(report.attachedFile.originalName || 'File đính kèm')
                htmlToInsert += `\n<p><strong>File đính kèm:</strong> <a href="/reports/${report._id}" target="_blank" rel="noopener noreferrer">${fileName}</a></p>`
            }

            if (index < selectedReports.length - 1) {
                htmlToInsert += '<p><br></p>'
            }
        });

        try {
            const success = editorRef.current.insertHTML(htmlToInsert);

            if (success) {
                setLinkedCriteriaReports(prev => [
                    ...prev,
                    ...selectedReports.filter(sr =>
                        !prev.some(p => p._id === sr._id)
                    ).map(sr => ({ ...sr, _id: sr._id, name: sr.title, code: sr.code }))
                ]);

                toast.success(`Đã chèn ${selectedReports.length} báo cáo`);
            } else {
                toast.error('Không thể chèn nội dung. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Insert reports error:', error);
            toast.error(`Lỗi khi chèn: ${error.message}`);
        }
    };


    if (isLoading || loading || (isEditMode && !originalReport)) {
        return (
            <BaseLayout title="Đang tải..." breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-4" />
                        <p className="text-gray-600">Đang tải dữ liệu...</p>
                    </div>
                </div>
            </BaseLayout>
        )
    }

    // === SỬA LOGIC HIỂN THỊ PICKER (ISSUE 2) ===
    // Thêm điều kiện cho 'standard' type
    const isEvidencePickerContextReady =
        formData.criteriaId ||
        (formData.type === 'standard' && formData.standardId) ||
        (formData.type === 'overall_tdg' && formData.programId);
    // ===========================================

    // SỬA: Tách biến showEvidencePicker
    const showEvidencePicker = formData.contentMethod === 'online_editor' && (
        formData.programId
    );


    const renderFileUploadSection = () => (
        <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 hover:border-blue-400 transition-all">
            <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-8 h-8" />
                </div>
                <p className="text-base font-medium text-gray-900 mb-2">
                    Kéo thả file hoặc click để chọn
                </p>
                <p className="text-sm text-gray-500 mb-4">
                    Hỗ trợ: PDF, DOC, DOCX (tối đa 50MB)
                </p>
                <input
                    type="file"
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    id="file-upload"
                />
                <label
                    htmlFor="file-upload"
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg cursor-pointer transition-all font-medium"
                >
                    <File className="w-5 h-5 mr-2" />
                    Chọn file
                </label>
            </div>

            {selectedFile && (
                <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200">
                    <div className="flex items-center justify-between">
                        <div className="flex-shrink-0">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                                <File className="w-6 h-6 text-blue-600" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                    {selectedFile.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedFile(null)}
                            className="ml-3 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {isEditMode && originalReport?.attachedFile?.originalName && !selectedFile && (
                <div className="mt-4 p-3 bg-gray-100 rounded-lg text-sm text-gray-700 flex items-center justify-between">
                    <div>
                        File hiện tại: <span className="font-semibold">{originalReport.attachedFile.originalName}</span>
                        {' '}- {(originalReport.attachedFile.size / 1024 / 1024).toFixed(2)} MB
                    </div>
                    <button
                        type="button"
                        onClick={async () => {
                            try {
                                await reportService.downloadFile(id, originalReport.attachedFile.originalName)
                            } catch (error) {
                                console.error('Download attached file error:', error)
                                toast.error(error.response?.data?.message || 'Lỗi tải file đính kèm')
                            }
                        }}
                        className="ml-4 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg border border-blue-200 flex items-center gap-1"
                    >
                        <Download className="w-4 h-4" />
                        <span>Tải file</span>
                    </button>
                </div>
            )}
        </div>
    )


    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title={isEditMode ? `Sửa báo cáo: ${originalReport?.code || ''}` : 'Tạo báo cáo mới'}
                icon={FileText}
                actions={
                    <PageHeaderButton
                        variant="secondary"
                        icon={ArrowLeft}
                        label="Quay lại"
                        onClick={handleBackToList}
                    />
                }
            />

            {showCriteriaReportPicker && (
                <CriteriaReportPickerModal
                    isOpen={showCriteriaReportPicker}
                    reportType={formData.type}
                    standardId={formData.standardId}
                    programId={formData.programId}
                    programSubCycleId={formData.programSubCycleId}
                    initialReports={linkedCriteriaReports}
                    onClose={() => setShowCriteriaReportPicker(false)}
                    onSelectReports={(selected) => {
                        handleInsertCriteriaReports(selected);
                        setShowCriteriaReportPicker(false);
                    }}
                />
            )}

{textPreviewModal.open && (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[9999] p-4">
        <button
            type="button"
            aria-label="Đóng"
            className="absolute inset-0"
            onClick={() => setTextPreviewModal({ open: false, title: '', content: '' })}
        />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b flex items-center justify-between">
                <div className="text-lg font-bold text-gray-900">{textPreviewModal.title}</div>
                <button
                    type="button"
                    onClick={() => setTextPreviewModal({ open: false, title: '', content: '' })}
                    className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-gray-800 whitespace-pre-wrap break-words">
                {textPreviewModal.content}
            </div>
            <div className="px-6 py-4 border-t flex items-center justify-end">
                <button
                    type="button"
                    onClick={() => setTextPreviewModal({ open: false, title: '', content: '' })}
                    className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold"
                >
                    Đóng
                </button>
            </div>
        </div>
    </div>
)}

            <div className="flex gap-6 relative">
                {showEvidencePicker && (
                    <div className="w-96 flex-shrink-0 md:order-2 md:block hidden">
                        <div className="sticky top-6">
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                                {isEvidencePickerContextReady ? (
                                    <ReportEvidencePicker
                                        standardId={formData.standardId}
                                        criteriaId={formData.criteriaId}
                                        programId={formData.programId}
                                        onSelect={handleInsertEvidence}
                                        onViewEvidence={({ id }) => {
                                            setSelectedEvidenceId(id)
                                            setShowEvidenceViewer(true)
                                        }}
                                        onOpenNewEvidenceModal={handleOpenNewEvidenceModal}
                                        canCreateEvidence={!!formData.standardId}
                                    />
                                ) : (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                                        Vui lòng chọn Chuyên đề (và Tiêu chuẩn/Tiêu chí nếu cần) để tải danh sách minh chứng.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex-1 md:order-1">
                    {showEvidencePicker && (
                        <div className="block md:hidden mb-6">
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                    <Eye className="w-5 h-5 text-cyan-600" />
                                    Công cụ Minh chứng
                                </h3>
                                {isEvidencePickerContextReady ? (
                                    <ReportEvidencePicker
                                        standardId={formData.standardId}
                                        criteriaId={formData.criteriaId}
                                        programId={formData.programId}
                                        onSelect={handleInsertEvidence}
                                        onViewEvidence={({ id }) => {
                                            setSelectedEvidenceId(id)
                                            setShowEvidenceViewer(true)
                                        }}
                                        onOpenNewEvidenceModal={handleOpenNewEvidenceModal}
                                        canCreateEvidence={!!formData.standardId}
                                    />
                                ) : (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                                        Vui lòng chọn Chuyên đề (và Tiêu chuẩn/Tiêu chí nếu cần) để tải danh sách minh chứng.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                                <FileText className="w-6 h-6 text-blue-600" />
                                Thông tin cơ bản
                            </h2>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Tiêu đề báo cáo <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => handleChange('title', e.target.value)}
                                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white ${
                                            formErrors.title ? 'border-red-300 bg-red-50' : 'border-gray-200'
                                        }`}
                                        placeholder="Nhập tiêu đề báo cáo"
                                        maxLength={500}
                                    />
                                    {formErrors.title && (
                                        <p className="mt-1 text-sm text-red-600">{formErrors.title}</p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            <FileType className="w-4 h-4 inline mr-1" />
                                            Loại báo cáo <span className="text-red-500">*</span>
                                            {isLocked.reportType && <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa khi sửa báo cáo" />}
                                        </label>
                                        {isLocked.reportType ? (
                                            <div className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-100 text-gray-800">
                                                {getReportTypeLabel(formData.type)}
                                            </div>
                                        ) : (
                                            <RoundedSelect
                                                value={formData.type}
                                                options={[
                                                    { _id: 'criteria', name: 'Báo cáo tiêu chí' },
                                                    { _id: 'standard', name: 'Báo cáo tiêu chuẩn' },
                                                    { _id: 'overall_tdg', name: 'Báo cáo tổng hợp TĐG' },
                                                    { _id: 'survey', name: 'Báo cáo khảo sát' },
                                                ]}
                                                placeholder="Chọn loại báo cáo"
                                                onChange={(newType) => {
                                                    handleChange('type', newType)
                                                    if (newType === 'overall_tdg' || newType === 'survey') {
                                                        setFormData(prev => ({ ...prev, standardId: '', criteriaId: '' }))
                                                    }
                                                }}
                                            />
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Nhiệm vụ được giao
                                            {isLocked.taskId && <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa khi sửa báo cáo" />}
                                        </label>
                                        {isLocked.taskId ? (
                                            <div className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"
                                                role="button"
                                                tabIndex={0}
                                                title="Bấm để xem đầy đủ"
                                                onClick={() => {
                                                    const task = getSelectedTaskForDisplay()
                                                    const label = task ? getNhanBaoCaoTheoNhiemVu(task) : '---'
                                                    openTextPreview('Nhiệm vụ được giao', label)
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault()
                                                        const task = getSelectedTaskForDisplay()
                                                        const label = task ? getNhanBaoCaoTheoNhiemVu(task) : '---'
                                                        openTextPreview('Nhiệm vụ được giao', label)
                                                    }
                                                }}
                                            >
                                                {(() => {
                                                    const task = getSelectedTaskForDisplay()
                                                    return task ? getNhanBaoCaoTheoNhiemVu(task) : '---'
                                                })()}
                                            </div>
                                        ) : (
                                            <RoundedSelect
                                                value={formData.taskId || ''}
                                                options={assignedTasks}
                                                placeholder={loadingAssignedTasks ? 'Đang tải...' : 'Chọn mã nhiệm vụ'}
                                                disabled={loadingAssignedTasks}
                                                getLabel={getNhanBaoCaoTheoNhiemVu}
                                                onOpen={() => {
                                                    fetchAssignedTasks(formData.taskId)
                                                }}
                                                onChange={(id) => {
                                                    setFormData(prev => ({ ...prev, taskId: id }))
                                                }}
                                            />
                                        )}
                                    </div>

                                    {isLocked.programId ? (
                                        <div className="col-span-1">
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                <BookOpen className="w-4 h-4 inline mr-1" />
                                                Chuyên đề
                                                <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa khi sửa báo cáo" />
                                            </label>
                                            <div
                                                className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"
                                                role="button"
                                                tabIndex={0}
                                                title="Bấm để xem đầy đủ"
                                                onClick={() => openTextPreview('Chuyên đề', getLockedProgramLabel())}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault()
                                                        openTextPreview('Chuyên đề', getLockedProgramLabel())
                                                    }
                                                }}
                                            >
                                                {getLockedProgramLabel()}
                                            </div>
                                        </div>
                                    ) : (
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                <BookOpen className="w-4 h-4 inline mr-1" />
                                                Chuyên đề <span className="text-red-500">*</span>
                                            </label>
                                            <RoundedSelect
                                                value={formData.programId}
                                                options={programs}
                                                error={formErrors.programId}
                                                placeholder="Chọn Chuyên đề"
                                                onChange={(id) => handleChange('programId', id)}
                                            />
                                            {formErrors.programId && (
                                                <p className="mt-1 text-sm text-red-600">{formErrors.programId}</p>
                                            )}
                                        </div>
                                    )}

                                    {formData.programId && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Chu kỳ
                                                </label>
                                                <div className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 cursor-not-allowed">
                                                    {academicYearLabel || '---'}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Giai đoạn{(formData.type === 'standard' || formData.type === 'criteria') && Array.isArray(programSubCycles) && programSubCycles.length > 0 ? (
                                                        <span className="text-red-500"> *</span>
                                                    ) : null}
                                                </label>
                                                {isLocked.programSubCycleId ? (
                                                    <div
                                                        className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"
                                                        role="button"
                                                        tabIndex={0}
                                                        title="Bấm để xem đầy đủ"
                                                        onClick={() => openTextPreview('Giai đoạn', String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...'))}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' || e.key === ' ') {
                                                                e.preventDefault()
                                                                openTextPreview('Giai đoạn', String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...'))
                                                            }
                                                        }}
                                                    >
                                                        {String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...')}
                                                    </div>
                                                ) : (
                                                    <RoundedSelect
                                                        value={formData.programSubCycleId}
                                                        options={sortedProgramSubCycles}
                                                        error={formErrors.programSubCycleId}
                                                        placeholder={loadingProgramSubCycles ? 'Đang tải...' : 'Chọn Giai đoạn'}
                                                        disabled={!formData.programId || loadingProgramSubCycles}
                                                        getLabel={(sc) => sc?.name || ''}
                                                        onChange={(id) => handleChange('programSubCycleId', id)}
                                                    />
                                                )}
                                                {formErrors.programSubCycleId && (
                                                    <p className="mt-1 text-sm text-red-600">{formErrors.programSubCycleId}</p>
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {(formData.type === 'standard' || formData.type === 'criteria') && (
                                        isLocked.standardId ? (
                                            <div className="col-span-1">
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    <Layers className="w-4 h-4 inline mr-1" />
                                                    Tiêu chuẩn
                                                    <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa khi sửa báo cáo" />
                                                </label>
                                                <div
                                                    className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 whitespace-normal break-words max-h-24 overflow-auto cursor-pointer"
                                                    role="button"
                                                    tabIndex={0}
                                                    title="Bấm để xem đầy đủ"
                                                    onClick={() => openTextPreview('Tiêu chuẩn', getLockedStandardLabel())}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault()
                                                            openTextPreview('Tiêu chuẩn', getLockedStandardLabel())
                                                        }
                                                    }}
                                                >
                                                    {getLockedStandardLabel()}
                                                </div>
                                            </div>
                                        ) : (
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    <Layers className="w-4 h-4 inline mr-1" />
                                                    Tiêu chuẩn <span className="text-red-500">*</span>
                                                </label>
                                                <RoundedSelect
                                                    value={formData.standardId}
                                                    options={standards}
                                                    error={formErrors.standardId}
                                                    placeholder="Chọn tiêu chuẩn"
                                                    disabled={!formData.programId}
                                                    getLabel={(s) => `${s.code} - ${s.name}`}
                                                    onChange={(id) => handleChange('standardId', id)}
                                                />
                                                {formErrors.standardId && (
                                                    <p className="mt-1 text-sm text-red-600">{formErrors.standardId}</p>
                                                )}
                                            </div>
                                        )
                                    )}

                                    {formData.type === 'criteria' && (
                                        isLocked.criteriaId ? (
                                            <div className="md:col-span-2">
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    <Hash className="w-4 h-4 inline mr-1" />
                                                    Tiêu chí
                                                    <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa khi sửa báo cáo" />
                                                </label>
                                                <div
                                                    className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 whitespace-normal break-words max-h-24 overflow-auto cursor-pointer"
                                                    role="button"
                                                    tabIndex={0}
                                                    title="Bấm để xem đầy đủ"
                                                    onClick={() => openTextPreview('Tiêu chí', getLockedCriteriaLabel())}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault()
                                                            openTextPreview('Tiêu chí', getLockedCriteriaLabel())
                                                        }
                                                    }}
                                                >
                                                    {getLockedCriteriaLabel()}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="md:col-span-2">
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    <Hash className="w-4 h-4 inline mr-1" />
                                                    Tiêu chí <span className="text-red-500">*</span>
                                                </label>
                                                <RoundedSelect
                                                    value={formData.criteriaId}
                                                    options={criteria}
                                                    error={formErrors.criteriaId}
                                                    placeholder="Chọn tiêu chí"
                                                    disabled={!formData.standardId}
                                                    getLabel={(c) => `${c.code} - ${c.name}`}
                                                    onChange={(id) => handleChange('criteriaId', id)}
                                                />
                                                {formErrors.criteriaId && (
                                                    <p className="mt-1 text-sm text-red-600">{formErrors.criteriaId}</p>
                                                )}
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Nội dung */}
                        <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-8 ${isFullscreen ? 'fixed inset-0 z-[60] m-0 rounded-none overflow-auto bg-gray-50' : ''}`}>
                            <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
                                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <AlignLeft className="w-6 h-6 text-blue-600" />
                                    Nội dung báo cáo
                                </h2>
                                <div className="flex items-center gap-2">
                                    {formData.type === 'criteria' && formData.criteriaId && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={handleOpenCriteriaAiSuggest}
                                                className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"
                                            >
                                                <Sparkles className="w-4 h-4 mr-2" />
                                                AI gợi ý
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleOpenCriteriaAiEvaluate}
                                                className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"
                                            >
                                                <Sparkles className="w-4 h-4 mr-2" />
                                                AI kiểm tra
                                            </button>
                                        </>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleOpenTemplatePicker}
                                        className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"
                                    >
                                        <FileText className="w-4 h-4 mr-2" />
                                        Áp dụng mẫu
                                    </button>
                                    {formData.type === 'criteria' && (
                                        <button
                                            type="button"
                                            onClick={() => setHideCriteriaEval((prev) => !prev)}
                                            className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"
                                        >
                                            <Eye className="w-4 h-4 mr-2" />
                                            {hideCriteriaEval ? 'Hiện tiêu chí đánh giá' : 'Ẩn tiêu chí đánh giá'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setIsFullscreen(prev => !prev)}
                                        className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-all"
                                    >
                                        {isFullscreen ? (
                                            <Minimize2 className="w-4 h-4" />
                                        ) : (
                                            <Maximize2 className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {formData.contentMethod === 'online_editor' ? (
                                <div>
                                    <TinyMCEEditor
                                        ref={editorRef}
                                        value={formData.content}
                                        onChange={handleContentChange}
                                        placeholder="Nhập nội dung báo cáo..."
                                        height={isFullscreen ? 'calc(100vh - 200px)' : 1000}
                                        hideCriteriaEval={hideCriteriaEval}
                                    />
                                    {formErrors.content && (
                                        <p className="text-red-500 text-sm mt-2">{formErrors.content}</p>
                                    )}
                                    <div className="mt-6">
                                        <h3 className="text-md font-semibold text-gray-900 mb-3">
                                            Đính kèm file
                                        </h3>
                                        {renderFileUploadSection()}
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    {renderFileUploadSection()}
                                    {formErrors.file && (
                                        <p className="text-red-500 text-sm mt-2">{formErrors.file}</p>
                                    )}
                                </div>
                            )}
                            {/* Gắn Báo cáo Cấp Thấp Hơn */}
                            {formData.type !== 'criteria' && (
                                <div className="mt-6 p-4 border border-gray-200 rounded-xl bg-gray-50">
                                    <h4 className="text-md font-bold text-gray-900 mb-3 flex items-center gap-2">
                                        <BookOpen className="w-5 h-5 text-blue-600" />
                                        Chèn Nội Dung Báo Cáo Cấp Thấp Hơn
                                    </h4>

                                    {/* Danh sách các báo cáo đã chọn */}
                                    <div className="space-y-2">
                                        {linkedCriteriaReports.map(report => (
                                            <div key={report._id} className="flex items-center justify-between p-3 border border-blue-200 bg-white rounded-lg shadow-sm">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-blue-800 truncate">
                                                        {report.name} ({report.code})
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setLinkedCriteriaReports(prev => prev.filter(r => r._id !== report._id))}
                                                    className="p-2 text-red-500 hover:text-red-700 ml-4 rounded-lg hover:bg-red-50 transition-all"
                                                    title="Bỏ chèn"
                                                >
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        ))}
                                        {!linkedCriteriaReports.length && (
                                            <p className="text-sm text-gray-500 italic py-2">Chưa có báo cáo cấp thấp hơn nào được chèn.</p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (formData.type === 'overall_tdg') {
                                                if (!formData.programId) {
                                                    toast.error('Vui lòng chọn Chuyên đề trước khi chèn báo cáo.')
                                                    return
                                                }
                                            } else if (formData.type === 'standard') {
                                                if (!formData.standardId) {
                                                    toast.error('Vui lòng chọn Tiêu chuẩn trước khi chèn báo cáo.')
                                                    return
                                                }
                                            }
                                            setShowCriteriaReportPicker(true)
                                        }}
                                        className="flex items-center mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-xl hover:shadow-lg transition-colors"
                                        disabled={
                                            formData.type === 'criteria' ||
                                            (formData.type === 'standard' && !formData.standardId) ||
                                            (formData.type === 'overall_tdg' && !formData.programId)
                                        }
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Chọn & Chèn Nội Dung
                                    </button>
                                </div>
                            )}

                        </div>

                        {/* Thông tin bổ sung */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                                <Tag className="w-6 h-6 text-blue-600" />
                                Thông tin bổ sung
                            </h2>

                            <div className="space-y-6">
                                {/* Tóm tắt */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Tóm tắt
                                    </label>
                                    <textarea
                                        value={formData.summary}
                                        onChange={(e) => handleChange('summary', e.target.value)}
                                        rows={4}
                                        maxLength={1000}
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                                        placeholder="Tóm tắt ngắn gọn về nội dung báo cáo"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        {formData.summary.length}/1000 ký tự
                                    </p>
                                </div>

                                {/* Từ khóa */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Từ khóa
                                    </label>
                                    <div className="flex gap-3 mb-3">
                                        <input
                                            type="text"
                                            value={keywordInput}
                                            onChange={(e) => setKeywordInput(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                                            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                            placeholder="Nhập từ khóa và nhấn Enter"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddKeyword}
                                            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"
                                        >
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {formData.keywords.map((keyword, index) => (
                                            <span
                                                key={index}
                                                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 rounded-full text-sm font-medium border border-blue-200"
                                            >
                                                {keyword}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveKeyword(keyword)}
                                                    className="ml-2 text-blue-500 hover:text-blue-700"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-4 pt-6">
                            <button
                                type="button"
                                onClick={handleBackToList}
                                className="px-8 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"
                            >
                                Hủy
                            </button>
                            {isEditMode && (
                                <button
                                    type="button"
                                    onClick={(e) => handleSubmit(e, true)}
                                    disabled={submitting}
                                    className="flex items-center space-x-2 px-8 py-3 bg-orange-600 text-white rounded-xl hover:shadow-xl disabled:opacity-50 transition-all font-medium"
                                >
                                    <FilePlus className="w-5 h-5" />
                                    <span>Tạo bản sao mới</span>
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-xl disabled:opacity-50 transition-all font-medium"
                            >
                                {submitting ? (
                                    <>
                                        <RefreshCw className="w-5 h-5 animate-spin" />
                                        <span>Đang lưu...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-5 h-5" />
                                        <span>{isEditMode ? 'Cập nhật báo cáo' : 'Tạo báo cáo'}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {showCriteriaAiModal && formData.type === 'criteria' && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10001] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-blue-600" />
                                <h3 className="text-lg font-bold text-gray-900">
                                    {criteriaAiMode === 'suggest' ? 'AI gợi ý theo tiêu chí' : 'AI kiểm tra theo tiêu chí'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowCriteriaAiModal(false)
                                    setCriteriaAiResult(null)
                                }}
                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 overflow-y-auto flex-1">
                            {criteriaAiMode === 'suggest' && (
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Chọn mục tiêu chí đánh giá
                                        </label>
                                        <RoundedSelect
                                            value={String(selectedRequirementIndex)}
                                            onChange={(id) => setSelectedRequirementIndex(Number(id))}
                                            options={(requirementItems.length ? requirementItems : ['(Không có dữ liệu yêu cầu)']).map((item, idx) => ({
                                                _id: String(idx),
                                                name: String(item)
                                            }))}
                                            getLabel={(o) => String(o?.name || '').slice(0, 120)}
                                            placeholder="Chọn mục tiêu chí đánh giá"
                                            disabled={criteriaAiLoading}
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleRunCriteriaAiSuggest}
                                        disabled={criteriaAiLoading || requirementItems.length === 0}
                                        className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {criteriaAiLoading ? (
                                            <>
                                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                                Đang tạo gợi ý...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-4 h-4 mr-2" />
                                                Tạo gợi ý
                                            </>
                                        )}
                                    </button>

                                    {criteriaAiResult && (
                                        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-3">
                                            {criteriaAiResult?.answerDraftHtml && (
                                                <div
                                                    className="prose max-w-none text-sm"
                                                    dangerouslySetInnerHTML={{ __html: String(criteriaAiResult.answerDraftHtml) }}
                                                />
                                            )}

                                            <div className="flex items-center justify-end gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCriteriaAiModal(false)}
                                                    className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"
                                                >
                                                    Đóng
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleInsertCriteriaAiSuggestion}
                                                    className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                                                >
                                                    Chèn vào báo cáo
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {criteriaAiMode === 'evaluate' && (
                                <div className="space-y-3">
                                    <button
                                        type="button"
                                        onClick={handleRunCriteriaAiEvaluate}
                                        disabled={criteriaAiLoading}
                                        className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {criteriaAiLoading ? (
                                            <>
                                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                                Đang kiểm tra...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-4 h-4 mr-2" />
                                                Kiểm tra theo tiêu chí
                                            </>
                                        )}
                                    </button>

                                    {criteriaAiResult?.overall && (
                                        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-2">
                                            <div className="text-sm font-semibold text-gray-900">
                                                Kết quả: {String(criteriaAiResult.overall.verdict || '')} ({Number(criteriaAiResult.overall.score || 0)}/100)
                                            </div>
                                            {criteriaAiResult.overall.summary && (
                                                <div className="text-sm text-gray-700">{String(criteriaAiResult.overall.summary)}</div>
                                            )}
                                        </div>
                                    )}

                                    {Array.isArray(criteriaAiResult?.requirements) && criteriaAiResult.requirements.length > 0 && (
                                        <div className="space-y-2">
                                            {criteriaAiResult.requirements.map((r, idx) => (
                                                <div key={idx} className="border border-gray-200 rounded-xl p-4 bg-white">
                                                    <div className="text-sm font-semibold text-gray-900 mb-1">
                                                        {String(r.coverage || '').toUpperCase()} - {String(r.requirementText || '').slice(0, 180)}
                                                    </div>
                                                    {Array.isArray(r.issues) && r.issues.length > 0 && (
                                                        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
                                                            {r.issues.slice(0, 5).map((it, i) => (
                                                                <li key={i}>{String(it)}</li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex items-center justify-end">
                                        <button
                                            type="button"
                                            onClick={() => setShowCriteriaAiModal(false)}
                                            className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showTemplatePicker && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Chọn mẫu báo cáo</h3>
                            <button
                                type="button"
                                onClick={() => setShowTemplatePicker(false)}
                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {loadingTemplates ? (
                                <div className="flex items-center justify-center py-8 text-gray-500 text-sm">
                                    Đang tải danh sách mẫu báo cáo...
                                </div>
                            ) : templates.length === 0 ? (
                                <div className="text-center py-10 text-gray-500 text-sm">
                                    Chưa có mẫu báo cáo nào phù hợp.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {templates.map((tpl) => (
                                        <button
                                            key={tpl._id}
                                            type="button"
                                            onClick={() => {
                                                applyTemplateContent(tpl)
                                                setShowTemplatePicker(false)
                                            }}
                                            className="w-full text-left p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50/60 transition-all flex justify-between items-start gap-3"
                                        >
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 truncate mb-1">
                                                    {tpl.name}
                                                </p>
                                                {tpl.description && (
                                                    <p className="text-xs text-gray-500 line-clamp-2">
                                                        {tpl.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex flex-col items-end gap-1 ml-3">
                                                <span className="inline-flex items-center px-2 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                                    {getReportTypeLabel(tpl.type)}
                                                </span>
                                                {tpl.programId && (
                                                    <span className="text-[11px] text-gray-500 text-right max-w-[160px] truncate">
                                                        {tpl.programId?.name || tpl.programId?.code || ''}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="px-6 py-4 border-t flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowTemplatePicker(false)}
                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showEvidenceViewer && selectedEvidenceId && (
                <EvidenceViewer
                    evidenceId={selectedEvidenceId}
                    onClose={() => {
                        setShowEvidenceViewer(false)
                        setSelectedEvidenceId(null)
                    }}
                    onInsert={handleInsertEvidence}
                />
            )}
        </Layout>
    )
}
