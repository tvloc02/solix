import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'
import { apiMethods } from '../../services/api'
import toast from 'react-hot-toast'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import {
    RefreshCw,
    FileText,
    Upload,
    X,
    Sparkles,
    ArrowLeft,
    Zap,
    ChevronDown
} from 'lucide-react'

function StyledSelect({
    label,
    required = false,
    value,
    onChange,
    options,
    placeholder,
    disabled = false,
    getLabel,
}) {
    const [open, setOpen] = useState(false)
    const [rect, setRect] = useState(null)
    const wrapperRef = useRef(null)
    const buttonRef = useRef(null)
    const dropdownRef = useRef(null)

    const labelOf = getLabel || ((option) => option?.label || option?.name || '')
    const selected = options.find((option) => String(option.value) === String(value))

    useEffect(() => {
        if (!open) return

        const updateRect = () => {
            const node = buttonRef.current
            if (!node) return
            const next = node.getBoundingClientRect()
            setRect({
                left: next.left,
                top: next.bottom + 8,
                width: next.width,
            })
        }

        updateRect()
        window.addEventListener('resize', updateRect)
        window.addEventListener('scroll', updateRect, true)
        return () => {
            window.removeEventListener('resize', updateRect)
            window.removeEventListener('scroll', updateRect, true)
        }
    }, [open])

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current?.contains(event.target)) return
            if (dropdownRef.current?.contains(event.target)) return
            setOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const dropdown = open && rect && typeof document !== 'undefined'
        ? createPortal(
            <div
                ref={dropdownRef}
                className="fixed z-[10050] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
                style={{ left: rect.left, top: rect.top, width: rect.width }}
            >
                <button
                    type="button"
                    onClick={() => {
                        onChange('')
                        setOpen(false)
                    }}
                    className={`w-full px-5 py-3 text-left text-base transition-colors ${
                        !value
                            ? 'bg-slate-100 font-semibold text-blue-600'
                            : 'text-slate-700 hover:bg-slate-50'
                    }`}
                >
                    {placeholder}
                </button>
                {options.map((option) => {
                    const active = String(option.value) === String(value)
                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                                onChange(option.value)
                                setOpen(false)
                            }}
                            className={`w-full px-5 py-3 text-left text-base transition-colors ${
                                active
                                    ? 'bg-slate-100 font-semibold text-blue-600'
                                    : 'text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                            {labelOf(option)}
                        </button>
                    )
                })}
            </div>,
            document.body
        )
        : null

    return (
        <div ref={wrapperRef}>
            <label className="mb-2 block text-sm font-medium text-slate-800">
                {label}{required ? ' ' : ''}
                {required && <span className="text-red-500">*</span>}
            </label>
            <button
                ref={buttonRef}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`flex w-full items-center justify-between rounded-2xl border px-5 py-3.5 text-left text-base transition-all ${
                    disabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : open
                            ? 'border-blue-500 bg-white shadow-[0_0_0_4px_rgba(59,130,246,0.12)]'
                            : 'border-slate-300 bg-white text-slate-900 hover:border-blue-300'
                }`}
            >
                <span className={selected ? 'truncate text-slate-900' : 'truncate text-slate-400'}>
                    {selected ? labelOf(selected) : placeholder}
                </span>
                <ChevronDown className="h-5 w-5 flex-shrink-0 text-slate-500" />
            </button>
            {dropdown}
        </div>
    )
}

export default function AddEvidenceManual() {
    const router = useRouter()

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        programId: '',
        academicYearId: '',
        programSubCycleId: '',
        standardId: '',
        criteriaId: '',
        code: '',
    })

    const [programs, setPrograms] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])

    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [autoGenerateCode, setAutoGenerateCode] = useState(true)
    const [prefixLetter, setPrefixLetter] = useState('H')
    const [previewCode, setPreviewCode] = useState('')

    const inputClassName = 'w-full rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-base text-slate-900 shadow-sm outline-none transition-all placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
    const sectionClassName = 'rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm'
    const prefixLetters = Array.from({ length: 25 }, (_, i) => String.fromCharCode(65 + i))

    useEffect(() => {
        fetchPrograms()
    }, [])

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

    useEffect(() => {
        if (formData.programId && formData.academicYearId) {
            fetchProgramSubCycles(formData.programId, formData.academicYearId)
        } else {
            setProgramSubCycles([])
            setStandards([])
            setCriteria([])
        }
    }, [formData.programId, formData.academicYearId])

    useEffect(() => {
        if (formData.programId && formData.academicYearId && formData.programSubCycleId) {
            fetchStandards()
        } else {
            setStandards([])
            setCriteria([])
        }
    }, [formData.programId, formData.academicYearId, formData.programSubCycleId])

    useEffect(() => {
        if (formData.standardId) {
            fetchCriteria()
        } else {
            setCriteria([])
        }
    }, [formData.standardId, formData.academicYearId, formData.programSubCycleId])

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

    const prefixOptions = useMemo(
        () => prefixLetters.map((letter) => ({ value: letter, label: letter })),
        [prefixLetters]
    )
    const programOptions = useMemo(
        () => programs.map((item) => ({ value: item._id, label: item.name })),
        [programs]
    )
    const academicYearOptions = useMemo(
        () => academicYears.map((item) => ({ value: item._id, label: `${item.name} (${item.code})` })),
        [academicYears]
    )
    const subCycleOptions = useMemo(
        () => programSubCycles.map((item) => ({ value: item._id, label: item.name })),
        [programSubCycles]
    )
    const standardOptions = useMemo(
        () => standards.map((item) => ({ value: item._id, label: `${item.code} - ${item.name}` })),
        [standards]
    )
    const criteriaOptions = useMemo(
        () => criteria.map((item) => ({ value: item._id, label: `${item.code} - ${item.name}` })),
        [criteria]
    )

    const fetchPrograms = async () => {
        try {
            const response = await apiMethods.programs.getAll()
            setPrograms(response?.data?.data?.programs || [])
        } catch (error) {
            console.error('Fetch programs error:', error)
            toast.error('Lỗi khi tải danh sách chuyên đề')
        }
    }

    const fetchAcademicYears = async (programId) => {
        try {
            const response = await apiMethods.academicYears.getByProgram(programId)
            const list = response?.data?.success
                ? (Array.isArray(response?.data?.data) ? response.data.data : [])
                : (response?.data?.data?.academicYears || response?.data?.data || [])
            setAcademicYears(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch academic years error:', error)
            toast.error('Lỗi khi tải danh sách chu kỳ')
            setAcademicYears([])
        }
    }

    const fetchProgramSubCycles = async (programId, academicYearId) => {
        try {
            const response = await apiMethods.programSubCycles.getAll({ programId, academicYearId })
            const list = response?.data?.data?.subCycles || response?.data?.data || []
            setProgramSubCycles(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch program sub cycles error:', error)
            toast.error('Lỗi khi tải danh sách giai đoạn')
            setProgramSubCycles([])
        }
    }

    const fetchStandards = async () => {
        try {
            const response = await apiMethods.standards.getAll({
                programId: formData.programId,
                academicYearId: formData.academicYearId,
                programSubCycleId: formData.programSubCycleId,
                status: 'active',
            })
            const list = response?.data?.data?.standards || response?.data?.data || []
            setStandards(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch standards error:', error)
            toast.error('Lỗi khi tải danh sách tiêu chuẩn')
            setStandards([])
        }
    }

    const fetchCriteria = async () => {
        try {
            const response = await apiMethods.criteria.getAll({
                standardId: formData.standardId,
                academicYearId: formData.academicYearId,
                programSubCycleId: formData.programSubCycleId,
                status: 'active',
            })
            const list = response?.data?.data?.criterias || response?.data?.data?.criteria || response?.data?.data || []
            setCriteria(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Fetch criteria error:', error)
            toast.error('Lỗi khi tải danh sách tiêu chí')
            setCriteria([])
        }
    }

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

        if (
            !formData.name ||
            !formData.programId ||
            !formData.academicYearId ||
            !formData.programSubCycleId ||
            !formData.standardId ||
            !formData.criteriaId
        ) {
            toast.error('Vui lòng điền đầy đủ các trường bắt buộc')
            return
        }

        const codePattern = /^[A-Y]\d+\.\d{2}\.\d{2}\.\d{2}$/
        if (!autoGenerateCode && formData.code && !codePattern.test(formData.code)) {
            toast.error('Mã minh chứng không đúng định dạng, ví dụ: A1.01.01.04')
            return
        }

        try {
            setLoading(true)

            const evidenceData = {
                name: formData.name.trim(),
                description: formData.description?.trim() || undefined,
                programId: formData.programId,
                academicYearId: formData.academicYearId,
                programSubCycleId: formData.programSubCycleId,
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
                        toast.success('Thêm minh chứng và upload files thành công')
                    } catch (uploadError) {
                        console.error('Upload error:', uploadError)
                        toast.warning('Minh chứng đã được tạo nhưng có lỗi khi upload files')
                    }
                    setUploading(false)
                } else {
                    toast.success(response.data.message || 'Tạo minh chứng thành công')
                }

                setTimeout(() => {
                    router.push('/evidence/evidence-management')
                }, 1200)
            }
        } catch (error) {
            console.error('Create evidence error:', error)
            toast.error(error.response?.data?.message || error.response?.data?.error || 'Lỗi khi tạo minh chứng')
        } finally {
            setLoading(false)
        }
    }

    const handleReset = () => {
        setFormData({
            name: '',
            description: '',
            programId: '',
            academicYearId: '',
            programSubCycleId: '',
            standardId: '',
            criteriaId: '',
            code: '',
        })
        setSelectedFiles([])
        setAcademicYears([])
        setProgramSubCycles([])
        setStandards([])
        setCriteria([])
        setPrefixLetter('H')
        setPreviewCode('')
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Thêm minh chứng mới"
                icon={FileText}
                actions={
                    <PageHeaderButton
                        variant="secondary"
                        icon={ArrowLeft}
                        label="Quay lại"
                        onClick={() => router.back()}
                    />
                }
            />

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className={sectionClassName}>
                    <h3 className="mb-6 text-lg font-semibold text-slate-900">Thông tin cơ bản</h3>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <StyledSelect
                            label="Chuyên đề"
                            required
                            value={formData.programId}
                            onChange={(value) => handleSelectChange('programId', value)}
                            options={programOptions}
                            placeholder="Chọn chuyên đề"
                        />

                        <StyledSelect
                            label="Chu kỳ"
                            required
                            value={formData.academicYearId}
                            onChange={(value) => handleSelectChange('academicYearId', value)}
                            options={academicYearOptions}
                            placeholder="Chọn chu kỳ"
                            disabled={!formData.programId}
                        />

                        <StyledSelect
                            label="Giai đoạn"
                            required
                            value={formData.programSubCycleId}
                            onChange={(value) => handleSelectChange('programSubCycleId', value)}
                            options={subCycleOptions}
                            placeholder="Chọn giai đoạn"
                            disabled={!formData.programId || !formData.academicYearId}
                        />

                        <StyledSelect
                            label="Tiêu chuẩn"
                            required
                            value={formData.standardId}
                            onChange={(value) => handleSelectChange('standardId', value)}
                            options={standardOptions}
                            placeholder="Chọn tiêu chuẩn"
                            disabled={!formData.programSubCycleId}
                        />

                        <div className="md:col-span-2">
                            <StyledSelect
                                label="Tiêu chí"
                                required
                                value={formData.criteriaId}
                                onChange={(value) => handleSelectChange('criteriaId', value)}
                                options={criteriaOptions}
                                placeholder="Chọn tiêu chí"
                                disabled={!formData.standardId}
                            />
                        </div>
                    </div>
                </div>

                <div className={sectionClassName}>
                    <h3 className="mb-6 text-lg font-semibold text-slate-900">Chi tiết minh chứng</h3>

                    <div className="space-y-6">
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label className="block text-sm font-medium text-slate-800">Mã minh chứng</label>
                                <label className="flex items-center space-x-2 text-sm text-slate-600">
                                    <input
                                        type="checkbox"
                                        checked={autoGenerateCode}
                                        onChange={(e) => setAutoGenerateCode(e.target.checked)}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span>Tự động tạo mã</span>
                                </label>
                            </div>

                            {autoGenerateCode ? (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                    <StyledSelect
                                        label="Ký tự đầu"
                                        value={prefixLetter}
                                        onChange={setPrefixLetter}
                                        options={prefixOptions}
                                        placeholder="Chọn ký tự"
                                    />
                                    <div className="md:col-span-3">
                                        <label className="mb-2 block text-sm font-medium text-slate-800">Mã sẽ được tạo</label>
                                        <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100 px-5 py-3.5 text-sm text-blue-700">
                                            <Sparkles className="mr-1 inline h-4 w-4" />
                                            {previewCode
                                                ? <>Mã sẽ được tạo tự động: <strong>{previewCode}</strong> (XX = số thứ tự tiếp theo)</>
                                                : 'Chọn đủ tiêu chuẩn, tiêu chí và ký tự đầu để xem trước mã'}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <input
                                    type="text"
                                    name="code"
                                    value={formData.code}
                                    onChange={handleInputChange}
                                    placeholder="Ví dụ: A1.01.01.04"
                                    pattern="^[A-Y]\d+\.\d{2}\.\d{2}\.\d{2}$"
                                    title="Format: [A-Y][số hộp].[mã tiêu chuẩn].[mã tiêu chí].[số thứ tự]"
                                    className={inputClassName}
                                />
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-800">
                                Tên minh chứng <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                                maxLength={500}
                                placeholder="Nhập tên minh chứng..."
                                className={inputClassName}
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-800">Mô tả</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={4}
                                maxLength={2000}
                                placeholder="Nhập mô tả minh chứng..."
                                className={`${inputClassName} min-h-[120px] resize-y`}
                            />
                        </div>
                    </div>
                </div>

                <div className={sectionClassName}>
                    <h3 className="mb-6 text-lg font-semibold text-slate-900">Tệp đính kèm</h3>
                    <div className="border-2 border-dashed border-slate-300 rounded-3xl p-6 transition-colors hover:border-blue-400">
                        <label className="cursor-pointer">
                            <div className="text-center">
                                <Upload className="mx-auto mb-3 h-10 w-10 text-slate-400" />
                                <p className="mb-1 text-sm text-slate-600">
                                    <span className="font-medium text-blue-600">Chọn files</span> hoặc kéo thả vào đây
                                </p>
                                <p className="text-xs text-slate-500">Tối đa 10 files, mỗi file 50MB</p>
                                <input
                                    type="file"
                                    multiple
                                    onChange={handleFileSelect}
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                    className="hidden"
                                />
                            </div>
                        </label>

                        {selectedFiles.length > 0 && (
                            <div className="mt-4 space-y-2">
                                {selectedFiles.map((file, index) => (
                                    <div
                                        key={`${file.name}-${index}`}
                                        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3"
                                    >
                                        <span className="truncate text-sm text-slate-700">{file.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(index)}
                                            className="ml-2 rounded-lg p-1 text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end space-x-4">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={loading || uploading}
                        className="inline-flex items-center rounded-2xl bg-slate-100 px-6 py-3 font-medium text-slate-700 transition-all hover:bg-slate-200 disabled:opacity-50"
                    >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Đặt lại
                    </button>
                    <button
                        type="submit"
                        disabled={loading || uploading}
                        className="flex items-center space-x-2 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-3 font-medium text-white transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading || uploading ? (
                            <>
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                <span>{uploading ? 'Đang upload files...' : 'Đang lưu...'}</span>
                            </>
                        ) : (
                            <>
                                <Zap className="h-5 w-5" />
                                <span>Lưu minh chứng</span>
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    )
}
