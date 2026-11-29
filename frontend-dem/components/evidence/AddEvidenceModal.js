import React, { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { apiMethods } from '../../services/api'
import toast from 'react-hot-toast'
import {
    X,
    FileText,
    Upload,
    Sparkles,
    Trash2,
    ChevronDown,
    Save,
    Info
} from 'lucide-react'

export default function AddEvidenceModal({
    isOpen,
    onClose,
    onSuccess,
    initialProgramId = '',
    initialAcademicYearId = '',
    initialProgramSubCycleId = '',
    initialStandardId = '',
    initialCriteriaId = ''
}) {
    const [formData, setFormData] = useState({
        programId: '',
        academicYearId: '',
        programSubCycleId: '',
        standardId: '',
        criteriaId: '',
        name: '',
        documentNumber: '',
        description: '',
        code: '',
    })

    const [programs, setPrograms] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])

    const [autoGenerateCode, setAutoGenerateCode] = useState(true)
    const [prefixLetter, setPrefixLetter] = useState('H')
    const [previewCode, setPreviewCode] = useState('')
    const [selectedFiles, setSelectedFiles] = useState([])

    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [mounted, setMounted] = useState(false)

    const prefixLetters = useMemo(() => Array.from({ length: 25 }, (_, i) => String.fromCharCode(65 + i)), [])

    useEffect(() => {
        setMounted(true)
    }, [])

    // Khởi tạo form khi modal mở
    useEffect(() => {
        if (!isOpen) return

        setFormData({
            programId: initialProgramId || '',
            academicYearId: initialAcademicYearId || '',
            programSubCycleId: initialProgramSubCycleId || '',
            standardId: initialStandardId || '',
            criteriaId: initialCriteriaId || '',
            name: '',
            documentNumber: '',
            description: '',
            code: '',
        })
        setSelectedFiles([])
        setAutoGenerateCode(true)
        setPrefixLetter('H')
        setPreviewCode('')

        fetchPrograms()
    }, [isOpen, initialProgramId, initialAcademicYearId, initialProgramSubCycleId, initialStandardId, initialCriteriaId])

    const fetchPrograms = async () => {
        try {
            const response = await apiMethods.programs.getAll()
            const list = response?.data?.data?.programs || response?.data?.data || []
            const activePrograms = Array.isArray(list) ? list : []
            setPrograms(activePrograms)

            // Nếu chưa có programId thì ưu tiên chương trình active hoặc phần tử đầu
            if (!formData.programId && activePrograms.length > 0) {
                const preferred = activePrograms.find(p => p.status === 'active') || activePrograms[0]
                const pid = String(preferred._id || preferred.id || '')
                if (pid) {
                    setFormData(prev => ({ ...prev, programId: pid }))
                }
            }
        } catch (error) {
            console.error('Fetch programs error:', error)
            toast.error('Lỗi khi tải danh sách chuyên đề')
        }
    }

    const fetchAcademicYears = async (programId) => {
        try {
            if (!programId) {
                setAcademicYears([])
                return
            }
            const response = await apiMethods.academicYears.getByProgram(programId)
            const list = response?.data?.success
                ? (Array.isArray(response?.data?.data) ? response.data.data : [])
                : (response?.data?.data?.academicYears || response?.data?.data || [])
            const years = Array.isArray(list) ? list : []
            setAcademicYears(years)

            // Tự chọn chu kỳ nếu chưa có
            if (!formData.academicYearId && years.length > 0) {
                const currentYear = years.find(y => y.isCurrent) || years[0]
                const yid = String(currentYear?._id || currentYear?.id || '')
                if (yid) {
                    setFormData(prev => ({ ...prev, academicYearId: yid }))
                }
            }
        } catch (error) {
            console.error('Fetch academic years error:', error)
            setAcademicYears([])
        }
    }

    const fetchProgramSubCycles = async (programId, academicYearId) => {
        try {
            if (!programId || !academicYearId) {
                setProgramSubCycles([])
                return
            }
            const response = await apiMethods.programSubCycles.getAll({ programId, academicYearId })
            const list = response?.data?.data?.subCycles || response?.data?.data || []
            const subCycles = Array.isArray(list) ? list : []
            setProgramSubCycles(subCycles)

            // Tự chọn giai đoạn nếu chưa có
            if (!formData.programSubCycleId && subCycles.length > 0) {
                const curSub = subCycles.find(s => s.isCurrent) || subCycles[0]
                const sid = String(curSub?._id || curSub?.id || '')
                if (sid) {
                    setFormData(prev => ({ ...prev, programSubCycleId: sid }))
                }
            }
        } catch (error) {
            console.error('Fetch program sub cycles error:', error)
            setProgramSubCycles([])
        }
    }

    const fetchStandards = async (progId, yearId, subCycleId) => {
        try {
            if (!progId) {
                setStandards([])
                return
            }
            const params = { programId: progId, status: 'active' }
            if (yearId) params.academicYearId = yearId
            if (subCycleId) params.programSubCycleId = subCycleId

            const response = await apiMethods.standards.getAll(params)
            const list = response?.data?.data?.standards || response?.data?.data || []
            setStandards(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch standards error:', error)
            setStandards([])
        }
    }

    const fetchCriteria = async (standardId, yearId, subCycleId) => {
        try {
            if (!standardId) {
                setCriteria([])
                return
            }
            const params = { standardId, status: 'active' }
            if (yearId) params.academicYearId = yearId
            if (subCycleId) params.programSubCycleId = subCycleId

            const response = await apiMethods.criteria.getAll(params)
            const list = response?.data?.data?.criterias || response?.data?.data?.criteria || response?.data?.data || []
            setCriteria(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch criteria error:', error)
            setCriteria([])
        }
    }

    // Cascade: Khi programId thay đổi
    useEffect(() => {
        if (formData.programId) {
            fetchAcademicYears(formData.programId)
        } else {
            setAcademicYears([])
            setProgramSubCycles([])
            setStandards([])
            setCriteria([])
        }
    }, [formData.programId])

    // Cascade: Khi academicYearId thay đổi
    useEffect(() => {
        if (formData.programId && formData.academicYearId) {
            fetchProgramSubCycles(formData.programId, formData.academicYearId)
        } else {
            setProgramSubCycles([])
            setStandards([])
            setCriteria([])
        }
    }, [formData.programId, formData.academicYearId])

    // Cascade: Khi subCycleId thay đổi
    useEffect(() => {
        if (formData.programId) {
            fetchStandards(formData.programId, formData.academicYearId, formData.programSubCycleId)
        }
    }, [formData.programId, formData.academicYearId, formData.programSubCycleId])

    // Cascade: Khi standardId thay đổi
    useEffect(() => {
        if (formData.standardId) {
            fetchCriteria(formData.standardId, formData.academicYearId, formData.programSubCycleId)
        } else {
            setCriteria([])
        }
    }, [formData.standardId, formData.academicYearId, formData.programSubCycleId])

    // Preview code tự động
    useEffect(() => {
        if (autoGenerateCode && formData.standardId && formData.criteriaId && prefixLetter) {
            const standard = standards.find((item) => String(item._id) === String(formData.standardId))
            const criterion = criteria.find((item) => String(item._id) === String(formData.criteriaId))
            if (!standard || !criterion) {
                setPreviewCode('')
                return
            }
            setPreviewCode(
                `${prefixLetter}1.${String(standard.code).padStart(2, '0')}.${String(criterion.code).padStart(2, '0')}.XX`
            )
        } else {
            setPreviewCode('')
        }
    }, [autoGenerateCode, prefixLetter, formData.standardId, formData.criteriaId, standards, criteria])

    const handleSelectChange = (name, value) => {
        setFormData((prev) => {
            if (name === 'programId') {
                return { ...prev, programId: value, academicYearId: '', programSubCycleId: '', standardId: '', criteriaId: '' }
            }
            if (name === 'academicYearId') {
                return { ...prev, academicYearId: value, programSubCycleId: '', standardId: '', criteriaId: '' }
            }
            if (name === 'programSubCycleId') {
                return { ...prev, programSubCycleId: value, standardId: '', criteriaId: '' }
            }
            if (name === 'standardId') {
                return { ...prev, standardId: value, criteriaId: '' }
            }
            return { ...prev, [name]: value }
        })
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files || [])
        const maxFiles = 10
        const maxSize = 50 * 1024 * 1024

        if (selectedFiles.length + files.length > maxFiles) {
            toast.error(`Chỉ được upload tối đa ${maxFiles} files`)
            return
        }

        const oversizedFiles = files.filter((file) => file.size > maxSize)
        if (oversizedFiles.length > 0) {
            toast.error('Một số files vượt quá 50MB')
            return
        }

        setSelectedFiles((prev) => [...prev, ...files])
    }

    const removeFile = (index) => {
        setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!formData.name?.trim()) {
            toast.error('Vui lòng nhập tên minh chứng')
            return
        }
        if (!formData.programId || !formData.academicYearId || !formData.standardId || !formData.criteriaId) {
            toast.error('Vui lòng chọn đầy đủ Chuyên đề, Chu kỳ, Tiêu chuẩn và Tiêu chí')
            return
        }

        const codePattern = /^[A-Y]\d+\.\d{2}\.\d{2}\.\d{2}$/
        if (!autoGenerateCode && formData.code && !codePattern.test(formData.code.trim())) {
            toast.error('Mã minh chứng không đúng định dạng (Ví dụ: H1.01.01.01)')
            return
        }

        try {
            setLoading(true)

            const evidenceData = {
                name: formData.name.trim(),
                documentNumber: formData.documentNumber?.trim() || undefined,
                description: formData.description?.trim() || undefined,
                programId: formData.programId,
                academicYearId: formData.academicYearId,
                programSubCycleId: formData.programSubCycleId || undefined,
                standardId: formData.standardId,
                criteriaId: formData.criteriaId,
            }

            if (!autoGenerateCode && formData.code?.trim()) {
                evidenceData.code = formData.code.trim()
            }

            if (autoGenerateCode && prefixLetter) {
                evidenceData.prefixLetter = prefixLetter
            }

            const response = await apiMethods.evidences.create(evidenceData)

            if (response.data.success) {
                const evidenceId = response.data.data._id
                if (selectedFiles.length > 0) {
                    setUploading(true)
                    try {
                        await apiMethods.files.upload(evidenceId, selectedFiles)
                        toast.success('Tạo minh chứng và tải tệp lên thành công!')
                    } catch (uploadError) {
                        console.error('Upload files error:', uploadError)
                        toast.warning('Minh chứng đã tạo nhưng có lỗi khi tải tệp lên')
                    }
                    setUploading(false)
                } else {
                    toast.success('Tạo minh chứng mới thành công!')
                }

                onSuccess?.()
                onClose?.()
            }
        } catch (error) {
            console.error('Create evidence error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tạo minh chứng')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen || !mounted) return null

    return createPortal(
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div
                className="fixed inset-0 bg-black bg-opacity-20 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                style={{ zIndex: 9999 }}
            >
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-transparent dark:border-white/40">
                    {/* Header với gradient - Xanh Lam */}
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0 border-b border-transparent dark:border-white/40">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                    <FileText className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white">
                                        Thêm minh chứng mới
                                    </h2>
                                    <p className="text-blue-100 text-sm">
                                        Điền thông tin và đính kèm các tệp văn bản liên quan
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-10 h-10 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl hover:bg-opacity-30 transition-all flex items-center justify-center text-white"
                            >
                                <X size={24} />
                            </button>
                        </div>
                    </div>

                    {/* Form Body (Scrollable) */}
                    <form id="create-evidence-form" onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                        {/* 1. Phân loại cấu trúc đánh giá */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5 space-y-4">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center mr-2 shrink-0">
                                    <span className="text-white text-xs font-bold">1</span>
                                </div>
                                Phân loại cấu trúc đánh giá <span className="text-red-500 ml-1">*</span>
                            </label>

                            {/* Hàng 1: Chuyên đề, Chu kỳ, Giai đoạn */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Chuyên đề <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={formData.programId}
                                            onChange={(e) => handleSelectChange('programId', e.target.value)}
                                            className="w-full px-4 py-3 border-2 border-blue-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate text-sm dark:text-slate-100"
                                        >
                                            <option value="">Chọn chuyên đề</option>
                                            {programs.map((p) => (
                                                <option key={p._id} value={p._id}>
                                                    {p.code ? `${p.code} - ${p.name}` : p.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Chu kỳ <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={formData.academicYearId}
                                            onChange={(e) => handleSelectChange('academicYearId', e.target.value)}
                                            disabled={!formData.programId}
                                            className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate text-sm dark:text-slate-100 ${
                                                !formData.programId
                                                    ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed border-gray-200 text-gray-400 dark:border-white/20'
                                                    : 'border-blue-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            }`}
                                        >
                                            <option value="">Chọn chu kỳ</option>
                                            {academicYears.map((y) => (
                                                <option key={y._id} value={y._id}>
                                                    {y.code ? `${y.code} - ${y.name}` : y.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Giai đoạn
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={formData.programSubCycleId}
                                            onChange={(e) => handleSelectChange('programSubCycleId', e.target.value)}
                                            disabled={!formData.programId || !formData.academicYearId}
                                            className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate text-sm dark:text-slate-100 ${
                                                !formData.programId || !formData.academicYearId
                                                    ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed border-gray-200 text-gray-400 dark:border-white/20'
                                                    : 'border-blue-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            }`}
                                        >
                                            <option value="">Tất cả giai đoạn</option>
                                            {programSubCycles.map((s) => (
                                                <option key={s._id} value={s._id}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Hàng 2: Tiêu chuẩn, Tiêu chí */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Tiêu chuẩn <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={formData.standardId}
                                            onChange={(e) => handleSelectChange('standardId', e.target.value)}
                                            disabled={!formData.programId}
                                            className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate text-sm dark:text-slate-100 ${
                                                !formData.programId
                                                    ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed border-gray-200 text-gray-400 dark:border-white/20'
                                                    : 'border-blue-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            }`}
                                        >
                                            <option value="">Chọn tiêu chuẩn</option>
                                            {standards.map((s) => (
                                                <option key={s._id} value={s._id}>
                                                    {s.code} - {s.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Tiêu chí <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={formData.criteriaId}
                                            onChange={(e) => handleSelectChange('criteriaId', e.target.value)}
                                            disabled={!formData.standardId}
                                            className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate text-sm dark:text-slate-100 ${
                                                !formData.standardId
                                                    ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed border-gray-200 text-gray-400 dark:border-white/20'
                                                    : 'border-blue-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            }`}
                                        >
                                            <option value="">Chọn tiêu chí</option>
                                            {criteria.map((c) => (
                                                <option key={c._id} value={c._id}>
                                                    {c.code} - {c.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Mã minh chứng */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5 space-y-4">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                <div className="w-6 h-6 bg-indigo-500 rounded-lg flex items-center justify-center mr-2 shrink-0">
                                    <span className="text-white text-xs font-bold">2</span>
                                </div>
                                Mã minh chứng {!autoGenerateCode && <span className="text-red-500 ml-1">*</span>}
                            </label>

                            {/* Checkbox tự động tạo mã */}
                            <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-950 rounded-lg border border-indigo-200 dark:border-white/40">
                                <input
                                    type="checkbox"
                                    id="autoGenerateEvidenceCode"
                                    checked={autoGenerateCode}
                                    onChange={(e) => setAutoGenerateCode(e.target.checked)}
                                    className="w-5 h-5 text-indigo-600 border-indigo-300 rounded focus:ring-indigo-500 dark:bg-slate-900 dark:border-white/40 cursor-pointer"
                                />
                                <label htmlFor="autoGenerateEvidenceCode" className="text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer flex items-center">
                                    <Sparkles size={16} className="mr-2 text-indigo-500" />
                                    Tự động tạo mã minh chứng
                                </label>
                            </div>

                            {autoGenerateCode ? (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                    <div className="md:col-span-1">
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Ký tự tiền tố
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={prefixLetter}
                                                onChange={(e) => setPrefixLetter(e.target.value)}
                                                className="w-full px-4 py-3 border-2 border-indigo-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all pr-10 text-sm dark:text-slate-100 font-semibold"
                                            >
                                                {prefixLetters.map((l) => (
                                                    <option key={l} value={l}>
                                                        {l}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                                                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="md:col-span-3">
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Mã dự kiến
                                        </label>
                                        <div className="flex items-center gap-2 rounded-xl border-2 border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-950 px-4 py-3 text-sm">
                                            <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                                            {previewCode ? (
                                                <span className="text-indigo-900 dark:text-indigo-200">
                                                    Mã sẽ tạo: <strong className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">{previewCode}</strong> (XX là số thứ tự tự tăng)
                                                </span>
                                            ) : (
                                                <span className="text-gray-400 dark:text-slate-500 italic">Chọn đủ Tiêu chuẩn và Tiêu chí để xem trước mã</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Mã minh chứng tùy chỉnh <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="code"
                                        value={formData.code}
                                        onChange={handleInputChange}
                                        placeholder="VD: H1.01.01.01"
                                        className="w-full px-4 py-3 border-2 border-indigo-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm dark:text-slate-100"
                                    />
                                    <p className="mt-1.5 text-xs text-indigo-600 dark:text-indigo-300 flex items-center bg-indigo-100 dark:bg-indigo-500/10 p-2 rounded-lg">
                                        <Info size={14} className="mr-1.5 shrink-0" />
                                        Định dạng chuẩn: [Ký tự A-Y][Số hộp].[Mã tiêu chuẩn].[Mã tiêu chí].[Số thứ tự] (VD: H1.01.01.01)
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* 3. Thông tin chi tiết minh chứng */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5 space-y-4">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center mr-2 shrink-0">
                                    <span className="text-white text-xs font-bold">3</span>
                                </div>
                                Thông tin chi tiết minh chứng <span className="text-red-500 ml-1">*</span>
                            </label>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Tên minh chứng <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        required
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Nhập tên minh chứng..."
                                        className="w-full px-4 py-3 border-2 border-blue-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm dark:text-slate-100"
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                        Số hiệu văn bản
                                    </label>
                                    <input
                                        type="text"
                                        name="documentNumber"
                                        value={formData.documentNumber}
                                        onChange={handleInputChange}
                                        placeholder="VD: 123/QĐ-ĐH..."
                                        className="w-full px-4 py-3 border-2 border-blue-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm dark:text-slate-100"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                    Mô tả / Ghi chú
                                </label>
                                <textarea
                                    name="description"
                                    rows={2}
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Ghi chú chi tiết về minh chứng..."
                                    className="w-full px-4 py-3 border-2 border-blue-200 dark:border-white/40 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm dark:text-slate-100 resize-none"
                                />
                            </div>
                        </div>

                        {/* 4. Tệp đính kèm */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                    <div className="w-6 h-6 bg-teal-500 rounded-lg flex items-center justify-center mr-2 shrink-0">
                                        <span className="text-white text-xs font-bold">4</span>
                                    </div>
                                    Tệp đính kèm ({selectedFiles.length}/10)
                                </label>
                                <span className="text-xs text-gray-500 dark:text-slate-400">PDF, Word, Excel, Ảnh (Tối đa 50MB/file)</span>
                            </div>

                            <label className="border-2 border-dashed border-teal-300 dark:border-white/20 hover:border-teal-500 dark:hover:border-teal-400 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all bg-white dark:bg-slate-950 group">
                                <Upload className="w-8 h-8 text-teal-500 group-hover:scale-110 transition-transform mb-2" />
                                <p className="text-sm text-gray-700 dark:text-slate-300 font-medium">
                                    <span className="text-blue-600 dark:text-blue-400 font-bold underline">Bấm để chọn file</span> hoặc kéo thả vào đây
                                </p>
                                <span className="text-xs text-gray-400 mt-1">Hỗ trợ các định dạng PDF, Word, Excel, PowerPoint, Ảnh</span>
                                <input
                                    type="file"
                                    multiple
                                    onChange={handleFileSelect}
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                    className="hidden"
                                />
                            </label>

                            {selectedFiles.length > 0 && (
                                <div className="space-y-2 max-h-48 overflow-y-auto pt-2">
                                    {selectedFiles.map((file, idx) => (
                                        <div
                                            key={`${file.name}-${idx}`}
                                            className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-teal-200 dark:border-white/20 bg-white dark:bg-slate-950 text-sm shadow-sm"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                                <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                                                <span className="truncate font-medium text-gray-800 dark:text-slate-200">{file.name}</span>
                                                <span className="text-xs text-gray-400 shrink-0">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(idx)}
                                                className="w-8 h-8 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center transition-colors shrink-0"
                                                title="Xóa tệp"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </form>

                    {/* Footer */}
                    <div className="flex items-center justify-end gap-4 p-6 border-t-2 border-gray-100 dark:border-white/40 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading || uploading}
                            className="px-6 py-3 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50 font-medium text-sm"
                        >
                            Hủy
                        </button>
                        <button
                            form="create-evidence-form"
                            type="submit"
                            disabled={loading || uploading}
                            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all font-medium text-sm"
                        >
                            {loading || uploading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{uploading ? 'Đang tải tệp...' : 'Đang lưu minh chứng...'}</span>
                                </>
                            ) : (
                                <>
                                    <Save size={20} />
                                    <span>Lưu minh chứng</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    )
}
