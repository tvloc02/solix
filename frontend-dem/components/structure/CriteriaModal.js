import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'

import { X, Save, Plus, Trash2, Info, CheckSquare, Sparkles, FileText, CheckCircle, ChevronDown, Check } from 'lucide-react'

import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

// ✅ Lazy load TaskModal
const TaskModal = lazy(() => import('../task/TaskModal'))

export default function CriteriaModal({ criteria, standards, programs, academicYearId, defaultStandardId, defaultProgramSubCycleId, onClose, onSuccess }) {
    const isViewMode = criteria?.isViewMode || false;
    const [loading, setLoading] = useState(false)
    const [isStatusOpen, setIsStatusOpen] = useState(false)
    const statusDropdownRef = useRef(null)
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        standardId: defaultStandardId || '',
        requirements: '',
        guidelines: '',
        indicators: [],
        evaluationCriteriaItems: [],
        suggestedEvidenceItems: [],
        status: 'active',
        autoGenerateCode: true
    })

    const [errors, setErrors] = useState({})
    const [selectedStandard, setSelectedStandard] = useState(null)

    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
                setIsStatusOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        setMounted(true)
    }, [])

    const autoGrowTextarea = (el) => {
        if (!el) return
        if (el.tagName !== 'TEXTAREA') return
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight}px`
    }

    useEffect(() => {
        if (!mounted) return
        requestAnimationFrame(() => {
            const els = document.querySelectorAll('textarea[data-autogrow="true"]')
            els.forEach((el) => autoGrowTextarea(el))
        })
    }, [mounted, formData.name, formData.evaluationCriteriaItems, formData.suggestedEvidenceItems])

    useEffect(() => {
        if (criteria) {
            const parseList = (text) => {
                if (!text || typeof text !== 'string') return []
                return text
                    .split(/\r?\n/)
                    .map((line) => String(line || '').trim())
                    .map((line) => line.replace(/^\s*(?:\d+\s*[\.|\)]\s*|[-•]\s*)/, '').trim())
                    .filter(Boolean)
            }

            setFormData({
                name: criteria.name || '',
                code: criteria.code || '',
                standardId: criteria.standardId?._id || criteria.standardId || '',
                requirements: criteria.requirements || '',
                guidelines: criteria.guidelines || '',
                indicators: criteria.indicators || [],
                evaluationCriteriaItems: parseList(criteria.requirements),
                suggestedEvidenceItems: parseList(criteria.guidelines),
                status: criteria.status === 'archived' ? 'archived' : 'active',
                autoGenerateCode: false
            })

            if (criteria.standardId) {
                const standard = standards.find(s =>
                    s._id === (criteria.standardId?._id || criteria.standardId)
                )
                setSelectedStandard(standard)
            }
        } else if (defaultStandardId) {
            setFormData(prev => ({
                ...prev,
                standardId: defaultStandardId
            }))
            const standard = standards.find(s => String(s._id) === String(defaultStandardId))
            if (standard) setSelectedStandard(standard)
        }
    }, [criteria, standards, defaultStandardId])

    const handleChange = (e) => {
        if (isViewMode) return;
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        autoGrowTextarea(e.target)
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const handleStandardChange = (e) => {
        if (isViewMode) return;
        const standardId = e.target.value
        const standard = standards.find(s => s._id === standardId)

        setSelectedStandard(standard)
        setFormData(prev => ({
            ...prev,
            standardId,
            code: criteria ? prev.code : ''
        }))

        if (errors.standardId) {
            setErrors(prev => ({ ...prev, standardId: '' }))
        }
    }

    const getProgramSubCycleIdFromStandard = (standard) => {
        const id = standard?.programSubCycleId?._id || standard?.programSubCycleId
        return id ? String(id) : ''
    }

    const handleCodeChange = (e) => {
        if (isViewMode) return;
        let value = e.target.value
        value = value.replace(/[^\d]/g, '')

        if (value.length > 2) {
            value = value.slice(0, 2)
        }
        setFormData(prev => ({ ...prev, code: value }))
        if (errors.code) {
            setErrors(prev => ({ ...prev, code: '' }))
        }
    }

    const addEvaluationCriteriaItem = () => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            evaluationCriteriaItems: [...(Array.isArray(prev.evaluationCriteriaItems) ? prev.evaluationCriteriaItems : []), '']
        }))
    }

    const removeEvaluationCriteriaItem = (index) => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            evaluationCriteriaItems: (Array.isArray(prev.evaluationCriteriaItems) ? prev.evaluationCriteriaItems : []).filter((_, i) => i !== index)
        }))
    }

    const updateEvaluationCriteriaItem = (index, value) => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            evaluationCriteriaItems: (Array.isArray(prev.evaluationCriteriaItems) ? prev.evaluationCriteriaItems : []).map((item, i) => (i === index ? value : item))
        }))
    }

    const addSuggestedEvidenceItem = () => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            suggestedEvidenceItems: [...(Array.isArray(prev.suggestedEvidenceItems) ? prev.suggestedEvidenceItems : []), '']
        }))
    }

    const removeSuggestedEvidenceItem = (index) => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            suggestedEvidenceItems: (Array.isArray(prev.suggestedEvidenceItems) ? prev.suggestedEvidenceItems : []).filter((_, i) => i !== index)
        }))
    }

    const updateSuggestedEvidenceItem = (index, value) => {
        if (isViewMode) return
        setFormData((prev) => ({
            ...prev,
            suggestedEvidenceItems: (Array.isArray(prev.suggestedEvidenceItems) ? prev.suggestedEvidenceItems : []).map((item, i) => (i === index ? value : item))
        }))
    }

    const validate = () => {
        const newErrors = {}

        if (!formData.name.trim()) {
            newErrors.name = 'Tên tiêu chí là bắt buộc'
        }

        if (!formData.standardId) {
            newErrors.standardId = 'Tiêu chuẩn là bắt buộc'
        }

        const selectedStd = standards.find((s) => String(s?._id) === String(formData.standardId))
        const resolvedSubCycleId = getProgramSubCycleIdFromStandard(selectedStd) || defaultProgramSubCycleId
        if (!resolvedSubCycleId) {
            newErrors.standardId = newErrors.standardId || 'Tiêu chuẩn không hợp lệ (thiếu Giai đoạn)'
        }

        const evaluationList = (Array.isArray(formData.evaluationCriteriaItems) ? formData.evaluationCriteriaItems : [])
            .map((x) => String(x || '').trim())
            .filter(Boolean)

        if (evaluationList.length === 0) {
            newErrors.requirements = 'Tiêu chí đánh giá là bắt buộc'
        }

        if (!formData.autoGenerateCode && formData.code && !/^\d{1,2}$/.test(formData.code)) {
            newErrors.code = 'Mã phải là số từ 1-99'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (isViewMode) {
            onClose();
            return;
        }

        if (!validate()) return

        try {
            setLoading(true)

            const criteriaId = criteria?._id || criteria?.id

            const evaluationList = (Array.isArray(formData.evaluationCriteriaItems) ? formData.evaluationCriteriaItems : [])
                .map((x) => String(x || '').trim())
                .filter(Boolean)
            const evidenceList = (Array.isArray(formData.suggestedEvidenceItems) ? formData.suggestedEvidenceItems : [])
                .map((x) => String(x || '').trim())
                .filter(Boolean)

            const selectedStd = standards.find((s) => String(s?._id) === String(formData.standardId))
            const programSubCycleId = getProgramSubCycleIdFromStandard(selectedStd) || defaultProgramSubCycleId

            const payload = {
                ...formData,
                academicYearId: academicYearId || formData.academicYearId,
                programSubCycleId,
                requirements: evaluationList.map((text, idx) => `${idx + 1}. ${text}`).join('\n'),
                guidelines: evidenceList.map((text) => `- ${text}`).join('\n')
            }
            if (payload.autoGenerateCode) {
                delete payload.code
            } else {
                payload.code = String(payload.code || '').trim()
            }
            delete payload.evaluationCriteriaItems
            delete payload.suggestedEvidenceItems

            if (criteria && !criteria.isViewMode) {
                if (!criteriaId) {
                    toast.error('Không xác định được ID tiêu chí để cập nhật')
                    return
                }
                const updateData = { ...payload }
                delete updateData.standardId
                delete updateData.indicators
                const response = await apiMethods.criteria.update(criteriaId, updateData)
                if (response?.data?.success !== true) {
                    toast.error(response?.data?.message || 'Cập nhật tiêu chí thất bại')
                    return
                }
                toast.success('Cập nhật tiêu chí thành công')
            } else {
                const response = await apiMethods.criteria.create(payload)
                if (response?.data?.success !== true) {
                    toast.error(response?.data?.message || 'Tạo tiêu chí thất bại')
                    return
                }
                toast.success('Tạo tiêu chí thành công')
            }

            onSuccess()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra')
        } finally {
            setLoading(false)
        }
    }

    // Chỉ render portal trên client sau khi đã mount để tránh lỗi SSR
    if (!mounted || typeof document === 'undefined') {
        return null
    }

    return (
        <Suspense fallback={<div>Loading...</div>}>
            {mounted && createPortal(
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
                                            <CheckSquare className="w-7 h-7 text-white" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-bold text-white">
                                                {isViewMode ? 'Chi tiết tiêu chí' : (criteria ? 'Chỉnh sửa tiêu chí' : 'Thêm tiêu chí mới')}
                                            </h2>
                                            <p className="text-blue-100 text-sm">
                                                {isViewMode ? 'Thông tin chi tiết tiêu chí đánh giá' : (criteria ? 'Cập nhật thông tin tiêu chí đánh giá' : 'Tạo tiêu chí đánh giá mới')}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="w-10 h-10 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl hover:bg-opacity-30 transition-all flex items-center justify-center text-white"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                                {/* Tiêu chuẩn - FIX: Style select */}
                                <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                    <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                        <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center mr-2">
                                            <span className="text-white text-xs">1</span>
                                        </div>
                                        Tiêu chuẩn <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="standardId"
                                            value={formData.standardId}
                                            onChange={handleStandardChange}
                                            disabled={!!criteria || isViewMode}
                                            className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all pr-10 truncate dark:text-slate-100 ${
                                                errors.standardId
                                                    ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/50'
                                                    : 'border-blue-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            } ${criteria || isViewMode ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                                        >
                                            <option value="">Chọn tiêu chuẩn</option>
                                            {/* Fallback option để hiển thị tiêu chuẩn hiện tại nếu không có trong danh sách standards */}
                                            {criteria && formData.standardId && !standards.some(s => s._id === formData.standardId) && (
                                                <option value={formData.standardId}>
                                                    {criteria.standardId?.code} - {criteria.standardId?.name || 'Tiêu chuẩn hiện tại'}
                                                </option>
                                            )}
                                            {standards.map(s => (
                                                <option key={s._id} value={s._id}>
                                                    {s.code} - {s.name}
                                                </option>
                                            ))}
                                        </select>

                                        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                                        </div>
                                    </div>
                                    {errors.standardId && (
                                        <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                            <Info size={14} className="mr-1" />
                                            {errors.standardId}
                                        </p>
                                    )}
                                </div>

                                {/* Mã tiêu chí + Trạng thái trên cùng một dòng */}
                                <div className="grid md:grid-cols-2 gap-4">
                                    {/* Mã tiêu chí */}
                                    <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                            <div className="w-6 h-6 bg-indigo-500 rounded-lg flex items-center justify-center mr-2">
                                                <span className="text-white text-xs">2</span>
                                            </div>
                                            Mã tiêu chí {!formData.autoGenerateCode && <span className="text-red-500 ml-1">*</span>}
                                        </label>

                                        {!criteria && !isViewMode && (
                                            <div className="flex items-center gap-3 mb-3 p-3 bg-white dark:bg-slate-950 rounded-lg border border-indigo-200 dark:border-white/40">
                                                <input
                                                    type="checkbox"
                                                    id="autoGenerateCode"
                                                    checked={formData.autoGenerateCode}
                                                    onChange={(e) => setFormData(prev => ({
                                                        ...prev,
                                                        autoGenerateCode: e.target.checked,
                                                        code: e.target.checked ? '' : prev.code
                                                    }))}
                                                    className="w-5 h-5 text-indigo-600 border-indigo-300 rounded focus:ring-indigo-500 dark:bg-slate-900 dark:border-white/40"
                                                />
                                                <label htmlFor="autoGenerateCode" className="text-sm text-gray-700 dark:text-slate-300 cursor-pointer flex items-center">
                                                    <Sparkles size={16} className="mr-2 text-indigo-500" />
                                                    Tự động tạo mã tiêu chí
                                                </label>
                                            </div>
                                        )}

                                        <input
                                            type="text"
                                            name="code"
                                            value={formData.code}
                                            onChange={handleCodeChange}
                                            disabled={!!criteria || formData.autoGenerateCode || isViewMode}
                                            readOnly={isViewMode}
                                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all dark:text-slate-100 ${
                                                errors.code
                                                    ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/50'
                                                    : 'border-indigo-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                            } ${criteria || formData.autoGenerateCode || isViewMode ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                                            placeholder={formData.autoGenerateCode ? "Sẽ tự động tạo" : "VD: 1, 01, 12"}
                                        />
                                        {errors.code && (
                                            <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                                <Info size={14} className="mr-1" />
                                                {errors.code}
                                            </p>
                                        )}
                                        {formData.autoGenerateCode && !criteria && !isViewMode && (
                                            <p className="mt-2 text-sm text-indigo-600 dark:text-indigo-300 flex items-center bg-indigo-100 dark:bg-indigo-500/10 p-2 rounded-lg">
                                                <Info size={14} className="mr-2 flex-shrink-0" />
                                                Mã sẽ tự động tăng dần dựa trên tiêu chí cuối cùng của tiêu chuẩn đã chọn
                                            </p>
                                        )}
                                    </div>

                                    {/* Trạng thái */}
                                    <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                            <div className="w-6 h-6 bg-gray-500 rounded-lg flex items-center justify-center mr-2">
                                                <span className="text-white text-xs">3</span>
                                            </div>
                                            Trạng thái
                                        </label>
                                        <div className="relative" ref={statusDropdownRef}>
                                            <button
                                                type="button"
                                                disabled={isViewMode}
                                                onClick={() => !isViewMode && setIsStatusOpen(prev => !prev)}
                                                className={`w-full px-4 py-3 border-2 border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl flex items-center justify-between transition-all ${
                                                    isViewMode
                                                        ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5'
                                                        : 'hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500'
                                                }`}
                                            >
                                                <div className="flex items-center space-x-2.5 truncate">
                                                    <span className={`w-3 h-3 rounded-full shrink-0 ${
                                                        formData.status === 'archived'
                                                            ? 'bg-amber-500 shadow-sm shadow-amber-500/50'
                                                            : 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                                                    }`} />
                                                    <span className="font-semibold text-sm">
                                                        {formData.status === 'archived' ? 'Lưu trữ' : 'Hoạt động'}
                                                    </span>
                                                    <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                                                        formData.status === 'archived'
                                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                                                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                                                    }`}>
                                                        {formData.status === 'archived' ? 'Hết hiệu lực' : 'Hiệu lực'}
                                                    </span>
                                                </div>
                                                <ChevronDown className={`w-4 h-4 ml-2 text-gray-400 dark:text-slate-400 transition-transform duration-200 shrink-0 ${isStatusOpen ? 'rotate-180 text-blue-500' : ''}`} />
                                            </button>

                                            {isStatusOpen && !isViewMode && (
                                                <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-blue-100 dark:border-slate-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFormData(prev => ({ ...prev, status: 'active' }))
                                                            setIsStatusOpen(false)
                                                        }}
                                                        className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between group ${
                                                            formData.status === 'active'
                                                                ? 'bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-300 dark:border-emerald-700/50'
                                                                : 'hover:bg-gray-50 dark:hover:bg-slate-800/80 border border-transparent'
                                                        }`}
                                                    >
                                                        <div className="flex items-start space-x-3">
                                                            <span className="w-3 h-3 rounded-full mt-1 shrink-0 bg-emerald-500" />
                                                            <div>
                                                                <span className={`text-sm font-bold ${
                                                                    formData.status === 'active' ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-800 dark:text-slate-200'
                                                                }`}>
                                                                    Hoạt động
                                                                </span>
                                                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                                                    Đang trong thời gian hiệu lực đánh giá
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {formData.status === 'active' && (
                                                            <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                                                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                                            </div>
                                                        )}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFormData(prev => ({ ...prev, status: 'archived' }))
                                                            setIsStatusOpen(false)
                                                        }}
                                                        className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between group ${
                                                            formData.status === 'archived'
                                                                ? 'bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700/50'
                                                                : 'hover:bg-gray-50 dark:hover:bg-slate-800/80 border border-transparent'
                                                        }`}
                                                    >
                                                        <div className="flex items-start space-x-3">
                                                            <span className="w-3 h-3 rounded-full mt-1 shrink-0 bg-amber-500" />
                                                            <div>
                                                                <div className="flex items-center space-x-2">
                                                                    <span className={`text-sm font-bold ${
                                                                        formData.status === 'archived' ? 'text-amber-700 dark:text-amber-300' : 'text-gray-800 dark:text-slate-200'
                                                                    }`}>
                                                                        Lưu trữ
                                                                    </span>
                                                                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 font-medium">
                                                                        Hết hiệu lực
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                                                    Giai đoạn/chu kỳ đã hết hạn hoặc được lưu trữ
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {formData.status === 'archived' && (
                                                            <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                                                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                                            </div>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Tên tiêu chí */}
                                <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                    <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                        <div className="w-6 h-6 bg-purple-500 rounded-lg flex items-center justify-center mr-2">
                                            <span className="text-white text-xs">4</span>
                                        </div>
                                        Tên tiêu chí <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <textarea
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        onInput={(e) => autoGrowTextarea(e.target)}
                                        disabled={isViewMode}
                                        readOnly={isViewMode}
                                        rows={2}
                                        data-autogrow="true"
                                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none overflow-hidden leading-relaxed dark:text-slate-100 ${
                                            errors.name
                                                ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/50'
                                                : 'border-purple-200 bg-white dark:bg-slate-950 dark:border-white/40'
                                        } ${isViewMode ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed dark:text-slate-400' : ''}`}
                                        placeholder="Nhập tên tiêu chí"
                                    />

                                    {errors.name && (
                                        <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                            <Info size={14} className="mr-1" />
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                {/* Tiêu chí đánh giá */}
                                <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                    <div className="flex items-center justify-between mb-3">
                                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                            <FileText className="w-5 h-5 text-teal-500 mr-2" />
                                            Tiêu chí đánh giá
                                        </label>
                                        {!isViewMode && (
                                            <button
                                                type="button"
                                                onClick={addEvaluationCriteriaItem}
                                                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all font-medium"
                                            >
                                                <Plus size={18} />
                                                Thêm
                                            </button>
                                        )}
                                    </div>

                                    {(Array.isArray(formData.evaluationCriteriaItems) ? formData.evaluationCriteriaItems : []).length === 0 ? (
                                        <div className="text-center py-8 bg-white dark:bg-slate-950 rounded-xl border-2 border-dashed border-teal-200 dark:border-white/40">
                                            <p className="text-gray-500 dark:text-slate-400 text-sm">Chưa có tiêu chí đánh giá.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {(formData.evaluationCriteriaItems || []).map((item, index) => (
                                                <div key={index} className="flex gap-3">
                                                    <div className="w-8 h-8 bg-teal-100 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                                                        {index + 1}
                                                    </div>
                                                    <textarea
                                                        value={item}
                                                        onChange={(e) => {
                                                            updateEvaluationCriteriaItem(index, e.target.value)
                                                            autoGrowTextarea(e.target)
                                                        }}
                                                        onInput={(e) => autoGrowTextarea(e.target)}
                                                        rows={1}
                                                        data-autogrow="true"
                                                        disabled={isViewMode}
                                                        readOnly={isViewMode}
                                                        className={`flex-1 px-4 py-3 border-2 border-teal-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all resize-none overflow-hidden leading-relaxed ${isViewMode ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed dark:text-slate-400' : ''}`}
                                                        placeholder="Nhập tiêu chí đánh giá"
                                                    />
                                                    {!isViewMode && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeEvaluationCriteriaItem(index)}
                                                            className="w-10 h-10 bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/20 rounded-xl transition-all flex items-center justify-center shrink-0"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {errors.requirements && (
                                        <p className="mt-3 text-sm text-red-600 dark:text-red-400 flex items-center">
                                            <Info size={14} className="mr-1" />
                                            {errors.requirements}
                                        </p>
                                    )}
                                </div>

                                {/* Minh chứng gợi ý */}
                                <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">

                                    <div className="flex items-center justify-between mb-3">
                                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200">
                                            <CheckCircle className="w-5 h-5 text-amber-500 mr-2" />
                                            Minh chứng gợi ý
                                        </label>
                                        {!isViewMode && (
                                            <button
                                                type="button"
                                                onClick={addSuggestedEvidenceItem}
                                                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all font-medium"
                                            >
                                                <Plus size={18} />
                                                Thêm
                                            </button>
                                        )}
                                    </div>

                                    {(Array.isArray(formData.suggestedEvidenceItems) ? formData.suggestedEvidenceItems : []).length === 0 ? (
                                        <div className="text-center py-8 bg-white dark:bg-slate-950 rounded-xl border-2 border-dashed border-amber-200 dark:border-white/40">
                                            <p className="text-gray-500 dark:text-slate-400 text-sm">Chưa có minh chứng gợi ý.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {(formData.suggestedEvidenceItems || []).map((item, index) => (
                                                <div key={index} className="flex gap-3">
                                                    <div className="w-8 h-8 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                                                        {index + 1}
                                                    </div>
                                                    <textarea
                                                        value={item}
                                                        onChange={(e) => {
                                                            updateSuggestedEvidenceItem(index, e.target.value)
                                                            autoGrowTextarea(e.target)
                                                        }}
                                                        onInput={(e) => autoGrowTextarea(e.target)}
                                                        rows={1}
                                                        data-autogrow="true"
                                                        disabled={isViewMode}
                                                        readOnly={isViewMode}
                                                        className={`flex-1 px-4 py-3 border-2 border-amber-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all resize-none overflow-hidden leading-relaxed ${isViewMode ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed dark:text-slate-400' : ''}`}
                                                        placeholder="Nhập minh chứng gợi ý"
                                                    />
                                                    {!isViewMode && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeSuggestedEvidenceItem(index)}
                                                            className="w-10 h-10 bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/20 rounded-xl transition-all flex items-center justify-center shrink-0"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </form>

                            <div className="flex items-center justify-end gap-4 p-6 border-t-2 border-gray-100 dark:border-white/40 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 shrink-0">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={loading}
                                    className="px-6 py-3 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50 font-medium"
                                >
                                    {isViewMode ? 'Đóng' : 'Hủy'}
                                </button>
                                {!isViewMode && (
                                    <button
                                        onClick={handleSubmit}
                                        disabled={loading}
                                        className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all font-medium"
                                    >
                                        {loading ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>Đang lưu...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Save size={20} />
                                                <span>Lưu tiêu chí</span>
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </Suspense>
    )
}