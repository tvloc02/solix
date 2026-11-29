import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, X, Save, AlertCircle, Clock, CheckCircle2, Plus, Trash2, BookOpen, Layers } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function CreateAcademicYearModal({ open, onClose, onSuccess }) {
    const [mounted, setMounted] = useState(false)
    const [saving, setSaving] = useState(false)

    const currentYearNum = new Date().getFullYear()
    const [formData, setFormData] = useState({
        name: `Chu kỳ ${currentYearNum}-${currentYearNum + 1}`,
        startYear: currentYearNum,
        endYear: currentYearNum + 1,
        startDate: '',
        endDate: '',
        description: '',
        status: 'active',
        isCurrent: false
    })

    const [globalPrograms, setGlobalPrograms] = useState([])
    const [selectedProgramIds, setSelectedProgramIds] = useState([])
    const [programsLoading, setProgramsLoading] = useState(false)

    const [subCycles, setSubCycles] = useState([
        { name: 'Giai đoạn 1', startDate: '', endDate: '', status: 'active', isCurrent: true, order: 1 }
    ])

    const [errors, setErrors] = useState({})

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (!open) return
        const fetchPrograms = async () => {
            try {
                setProgramsLoading(true)
                const res = await apiMethods.programs.getGlobal()
                const items = res?.data?.data || []
                setGlobalPrograms(Array.isArray(items) ? items : [])
            } catch (err) {
                console.error('Failed to fetch programs:', err)
            } finally {
                setProgramsLoading(false)
            }
        }
        fetchPrograms()
    }, [open])

    useEffect(() => {
        if (!open) return
        const y = new Date().getFullYear()
        setFormData({
            name: `Chu kỳ ${y}-${y + 1}`,
            startYear: y,
            endYear: y + 1,
            startDate: '',
            endDate: '',
            description: '',
            status: 'active',
            isCurrent: false
        })
        setSelectedProgramIds([])
        setSubCycles([
            { name: 'Giai đoạn 1', startDate: '', endDate: '', status: 'active', isCurrent: true, order: 1 }
        ])
        setErrors({})
    }, [open])

    if (!mounted || typeof document === 'undefined') return null
    if (!open) return null

    const validateForm = () => {
        const newErrors = {}

        if (!formData.startYear) {
            newErrors.startYear = 'Năm bắt đầu là bắt buộc'
        } else if (formData.startYear < 2000 || formData.startYear > 2100) {
            newErrors.startYear = 'Năm bắt đầu phải từ 2000-2100'
        }

        if (!formData.endYear) {
            newErrors.endYear = 'Năm kết thúc là bắt buộc'
        } else if (Number(formData.endYear) <= Number(formData.startYear)) {
            newErrors.endYear = 'Năm kết thúc phải lớn hơn năm bắt đầu'
        }

        if (!formData.startDate) {
            newErrors.startDate = 'Ngày bắt đầu là bắt buộc'
        }

        if (!formData.endDate) {
            newErrors.endDate = 'Ngày kết thúc là bắt buộc'
        } else if (formData.startDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
            newErrors.endDate = 'Ngày kết thúc phải sau ngày bắt đầu'
        }

        if (!selectedProgramIds.length) {
            newErrors.programs = 'Vui lòng chọn ít nhất 1 Chuyên đề cho Chu kỳ này'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target

        setFormData((prev) => {
            const next = {
                ...prev,
                [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || '' : value
            }

            if (name === 'startYear' || name === 'endYear') {
                const sy = name === 'startYear' ? parseInt(value) || '' : prev.startYear
                const ey = name === 'endYear' ? parseInt(value) || '' : prev.endYear
                if (sy && ey && ey > sy) {
                    next.name = `Chu kỳ ${sy}-${ey}`
                }
            }
            return next
        })

        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: '' }))
        }
    }

    const toggleProgramSelection = (programId) => {
        const id = String(programId)
        setSelectedProgramIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        )
        if (errors.programs) {
            setErrors((prev) => ({ ...prev, programs: '' }))
        }
    }

    const handleSelectAllPrograms = () => {
        const allIds = globalPrograms.map((p) => String(p._id || p.id)).filter(Boolean)
        setSelectedProgramIds(allIds)
        if (errors.programs) {
            setErrors((prev) => ({ ...prev, programs: '' }))
        }
    }

    const handleClearPrograms = () => {
        setSelectedProgramIds([])
    }

    const addSubCycle = () => {
        setSubCycles((prev) => [
            ...prev,
            {
                name: `Giai đoạn ${prev.length + 1}`,
                startDate: '',
                endDate: '',
                status: 'active',
                isCurrent: prev.length === 0,
                order: prev.length + 1
            }
        ])
    }

    const removeSubCycle = (index) => {
        setSubCycles((prev) => {
            const next = prev.filter((_, i) => i !== index)
            if (next.length > 0 && !next.some((sc) => sc.isCurrent)) {
                next[0].isCurrent = true
            }
            return next
        })
    }

    const updateSubCycleField = (index, field, value) => {
        setSubCycles((prev) =>
            prev.map((item, i) => {
                if (field === 'isCurrent') {
                    return { ...item, isCurrent: i === index }
                }
                return i === index ? { ...item, [field]: value } : item
            })
        )
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!validateForm()) return

        setSaving(true)
        try {
            const normalizedSubCycles = (Array.isArray(subCycles) ? subCycles : [])
                .map((sc, idx) => ({
                    name: String(sc?.name || '').trim(),
                    startDate: sc?.startDate || undefined,
                    endDate: sc?.endDate || undefined,
                    status: sc?.status || 'active',
                    isCurrent: !!sc?.isCurrent,
                    order: idx + 1
                }))
                .filter((sc) => sc.name)

            const programsPayload = selectedProgramIds.map((programId) => ({
                programId,
                status: 'active',
                subCycles: normalizedSubCycles
            }))

            const payload = {
                name: formData.name,
                code: `${formData.startYear}-${formData.endYear}`,
                startYear: Number(formData.startYear),
                endYear: Number(formData.endYear),
                startDate: formData.startDate,
                endDate: formData.endDate,
                description: formData.description,
                status: formData.status,
                isCurrent: !!formData.isCurrent,
                programs: programsPayload,
                subCycles: normalizedSubCycles
            }

            const res = await apiMethods.academicYears.create(payload)
            const result = res?.data || {}

            if (result.success) {
                const newYear = result.data
                const newYearId = String(newYear?._id || newYear?.id || '')
                const yearHeaders = newYearId ? { 'x-academic-year': newYearId } : undefined

                if (newYearId && yearHeaders) {
                    // Gắn chuyên đề nếu backend chưa tự gắn
                    if (selectedProgramIds.length > 0) {
                        try {
                            await apiMethods.programCycles.createBulk(
                                { programIds: selectedProgramIds, status: 'active' },
                                yearHeaders
                            )
                        } catch (pErr) {
                            console.warn('Program cycles auto-sync error in CreateModal:', pErr)
                        }
                    }

                    // Tạo các giai đoạn con nếu backend chưa tự tạo
                    if (normalizedSubCycles.length > 0) {
                        try {
                            for (const sc of normalizedSubCycles) {
                                await apiMethods.academicYearSubCycles.create(
                                    {
                                        name: sc.name,
                                        startDate: sc.startDate || undefined,
                                        endDate: sc.endDate || undefined,
                                        order: sc.order,
                                        status: sc.status || 'active',
                                        isCurrent: sc.isCurrent
                                    },
                                    yearHeaders
                                )
                            }
                        } catch (scErr) {
                            console.warn('Subcycles auto-sync error in CreateModal:', scErr)
                        }
                    }
                }

                toast.success('Tạo Chu kỳ Đánh giá thành công!')
                onSuccess?.()
                onClose?.()
            } else {
                toast.error(result?.message || 'Có lỗi xảy ra khi tạo chu kỳ')
            }
        } catch (err) {
            console.error('Create academic year error:', err)
            toast.error(err?.response?.data?.message || 'Không thể tạo Chu kỳ Đánh giá')
        } finally {
            setSaving(false)
        }
    }

    const inputClass =
        'w-full rounded-xl border-2 border-slate-200 dark:border-white/30 bg-white dark:bg-slate-950 px-4 py-3 text-slate-900 dark:text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 text-sm'
    const errorInputClass = 'border-red-400 bg-red-50/50 dark:bg-red-950/20'

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
            <div className="my-8 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-gray-200 dark:border-white/40 animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b-2 border-slate-100 dark:border-white/30 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 p-6">
                    <div className="flex items-center space-x-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-inner">
                            <Calendar className="h-7 w-7 text-white" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Tạo Chu kỳ Đánh giá mới</h2>
                            <p className="text-sm text-sky-100 mt-0.5">
                                Khởi tạo chu kỳ, chuyên đề và các giai đoạn đánh giá
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={saving}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30 disabled:opacity-50 cursor-pointer"
                        title="Đóng"
                    >
                        <X size={22} />
                    </button>
                </div>

                {/* Body Form */}
                <form onSubmit={handleSubmit} className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
                    {/* Phần 1: Thông tin cơ bản */}
                    <div className="rounded-xl border border-blue-200 dark:border-white/20 bg-blue-50/70 dark:bg-slate-950 p-5">
                        <label className="mb-3 flex items-center text-sm font-bold text-slate-800 dark:text-slate-100">
                            <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-blue-500 text-xs text-white">
                                1
                            </div>
                            Thông tin Chu kỳ
                        </label>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Năm bắt đầu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="startYear"
                                    value={formData.startYear}
                                    onChange={handleChange}
                                    min="2000"
                                    max="2100"
                                    className={`${inputClass} ${errors.startYear ? errorInputClass : ''}`}
                                />
                                {errors.startYear && (
                                    <p className="mt-1 flex items-center text-xs text-red-500 font-medium">
                                        <AlertCircle size={12} className="mr-1 shrink-0" />
                                        {errors.startYear}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Năm kết thúc <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="endYear"
                                    value={formData.endYear}
                                    onChange={handleChange}
                                    min="2000"
                                    max="2100"
                                    className={`${inputClass} ${errors.endYear ? errorInputClass : ''}`}
                                />
                                {errors.endYear && (
                                    <p className="mt-1 flex items-center text-xs text-red-500 font-medium">
                                        <AlertCircle size={12} className="mr-1 shrink-0" />
                                        {errors.endYear}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Tên hiển thị Chu kỳ <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="VD: Chu kỳ 2025-2026"
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Phần 2: Thời gian diễn ra chu kỳ */}
                    <div className="rounded-xl border border-blue-200 dark:border-white/20 bg-blue-50/70 dark:bg-slate-950 p-5">
                        <label className="mb-3 flex items-center text-sm font-bold text-slate-800 dark:text-slate-100">
                            <Clock className="mr-2 h-5 w-5 text-emerald-500" />
                            Thời gian hiệu lực chu kỳ
                        </label>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Ngày bắt đầu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="startDate"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    className={`${inputClass} ${errors.startDate ? errorInputClass : ''}`}
                                />
                                {errors.startDate && (
                                    <p className="mt-1 flex items-center text-xs text-red-500 font-medium">
                                        <AlertCircle size={12} className="mr-1 shrink-0" />
                                        {errors.startDate}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Ngày kết thúc <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    className={`${inputClass} ${errors.endDate ? errorInputClass : ''}`}
                                />
                                {errors.endDate && (
                                    <p className="mt-1 flex items-center text-xs text-red-500 font-medium">
                                        <AlertCircle size={12} className="mr-1 shrink-0" />
                                        {errors.endDate}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Phần 3: Gắn Chuyên đề */}
                    <div className="rounded-xl border border-blue-200 dark:border-white/20 bg-blue-50/70 dark:bg-slate-950 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <label className="flex items-center text-sm font-bold text-slate-800 dark:text-slate-100">
                                <BookOpen className="mr-2 h-5 w-5 text-sky-500" />
                                Chuyên đề áp dụng <span className="text-red-500 ml-1">*</span>
                                <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                                    (Đã chọn {selectedProgramIds.length})
                                </span>
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleSelectAllPrograms}
                                    className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                                >
                                    Chọn tất cả
                                </button>
                                <span className="text-xs text-slate-300">|</span>
                                <button
                                    type="button"
                                    onClick={handleClearPrograms}
                                    className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                                >
                                    Bỏ chọn
                                </button>
                            </div>
                        </div>

                        {errors.programs && (
                            <p className="mb-3 flex items-center text-xs text-red-500 font-medium">
                                <AlertCircle size={12} className="mr-1 shrink-0" />
                                {errors.programs}
                            </p>
                        )}

                        <div className="max-h-48 overflow-y-auto custom-scrollbar rounded-xl border border-slate-200 dark:border-white/20 bg-white dark:bg-slate-900 p-3 space-y-2">
                            {programsLoading ? (
                                <div className="py-6 text-center text-xs text-slate-400">Đang tải chuyên đề...</div>
                            ) : globalPrograms.length === 0 ? (
                                <div className="py-6 text-center text-xs text-slate-400">Chưa có chuyên đề nào.</div>
                            ) : (
                                globalPrograms.map((p) => {
                                    const pId = String(p._id || p.id)
                                    const isChecked = selectedProgramIds.includes(pId)
                                    return (
                                        <div
                                            key={pId}
                                            onClick={() => toggleProgramSelection(pId)}
                                            className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                                                isChecked
                                                    ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40'
                                                    : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => {}}
                                                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                                            />
                                            <span className="px-2 py-0.5 text-xs font-bold rounded bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                                                {p.code || '---'}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate flex-1">
                                                {p.name}
                                            </span>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>

                    {/* Phần 4: Khởi tạo Giai đoạn */}
                    <div className="rounded-xl border border-blue-200 dark:border-white/20 bg-blue-50/70 dark:bg-slate-950 p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <label className="flex items-center text-sm font-bold text-slate-800 dark:text-slate-100">
                                <Layers className="mr-2 h-5 w-5 text-sky-500" />
                                Giai đoạn
                                <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                                    ({subCycles.length} giai đoạn)
                                </span>
                            </label>
                            <button
                                type="button"
                                onClick={addSubCycle}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-xs transition-all cursor-pointer"
                            >
                                <Plus size={14} />
                                <span>Thêm giai đoạn</span>
                            </button>
                        </div>

                        <div className="space-y-3">
                            {subCycles.map((sc, idx) => (
                                <div
                                    key={idx}
                                    className="p-3.5 rounded-xl border border-sky-100 dark:border-white/20 bg-white dark:bg-slate-900 shadow-xs space-y-3"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                                        <div className="sm:col-span-4">
                                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                Tên giai đoạn
                                            </label>
                                            <input
                                                type="text"
                                                value={sc.name}
                                                onChange={(e) => updateSubCycleField(idx, 'name', e.target.value)}
                                                placeholder="VD: Giai đoạn 1"
                                                className="w-full px-3 py-2 text-sm border-2 border-slate-200 dark:border-white/30 rounded-xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                                            />
                                        </div>

                                        <div className="sm:col-span-3">
                                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                Ngày bắt đầu
                                            </label>
                                            <input
                                                type="date"
                                                value={sc.startDate}
                                                onChange={(e) => updateSubCycleField(idx, 'startDate', e.target.value)}
                                                className="w-full px-3 py-2 text-sm border-2 border-slate-200 dark:border-white/30 rounded-xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                                            />
                                        </div>

                                        <div className="sm:col-span-3">
                                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                Ngày kết thúc
                                            </label>
                                            <input
                                                type="date"
                                                value={sc.endDate}
                                                onChange={(e) => updateSubCycleField(idx, 'endDate', e.target.value)}
                                                className="w-full px-3 py-2 text-sm border-2 border-slate-200 dark:border-white/30 rounded-xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                                            />
                                        </div>

                                        <div className="sm:col-span-2 flex items-center gap-2 justify-end">
                                            <label
                                                className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 rounded-xl border border-sky-200 dark:border-sky-800 cursor-pointer shrink-0"
                                                title="Chọn làm giai đoạn chính hiện tại"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={!!sc.isCurrent}
                                                    onChange={() => updateSubCycleField(idx, 'isCurrent', true)}
                                                    className="w-3.5 h-3.5 text-sky-600"
                                                />
                                                <span>Chính</span>
                                            </label>

                                            {subCycles.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeSubCycle(idx)}
                                                    className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 flex items-center justify-center transition cursor-pointer"
                                                    title="Xóa giai đoạn này"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Phần 5: Trạng thái & Chu kỳ hiện tại */}
                    <div className="rounded-xl border border-blue-200 dark:border-white/20 bg-blue-50/70 dark:bg-slate-950 p-5">
                        <label className="mb-3 flex items-center text-sm font-bold text-slate-800 dark:text-slate-100">
                            <CheckCircle2 className="mr-2 h-5 w-5 text-sky-500" />
                            Thiết lập trạng thái
                        </label>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    Trạng thái chu kỳ
                                </label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                    className={inputClass}
                                >
                                    <option value="active">Hoạt động</option>
                                    <option value="draft">Nháp</option>
                                    <option value="completed">Hoàn thành</option>
                                    <option value="archived">Lưu trữ</option>
                                </select>
                            </div>

                            <div className="flex h-full items-center pt-5">
                                <label className="group flex cursor-pointer items-center">
                                    <div className="relative">
                                        <input
                                            type="checkbox"
                                            name="isCurrent"
                                            checked={formData.isCurrent}
                                            onChange={handleChange}
                                            className="sr-only"
                                        />
                                        <div
                                            className={`block h-8 w-14 rounded-full transition-colors ${
                                                formData.isCurrent ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                                            }`}
                                        ></div>
                                        <div
                                            className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform ${
                                                formData.isCurrent ? 'translate-x-6' : ''
                                            }`}
                                        ></div>
                                    </div>
                                    <span className="ml-3 text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-blue-600 transition-colors">
                                        Đặt làm Chu kỳ Đánh giá hiện tại của hệ thống
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>
                </form>

                {/* Footer Buttons */}
                <div className="flex shrink-0 items-center justify-end gap-4 border-t-2 border-slate-100 dark:border-white/30 bg-gradient-to-r from-slate-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 p-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-xl border-2 border-slate-300 dark:border-white/40 bg-white dark:bg-slate-800 px-6 py-2.5 font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer shadow-xs"
                    >
                        Hủy
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 px-8 py-2.5 font-bold text-white transition hover:shadow-lg disabled:opacity-50 cursor-pointer shadow-md"
                    >
                        {saving ? (
                            <>
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                <span>Đang tạo...</span>
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                <span>Tạo chu kỳ</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}
