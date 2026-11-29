import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Save, Layers, Calendar, ChevronDown, Check, Info, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function SubCycleModal({
    open,
    mode = 'view',
    subCycle,
    academicYear,
    onClose,
    onSuccess
}) {
    const isViewMode = mode === 'view'
    const [mounted, setMounted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        order: 1,
        startDate: '',
        endDate: '',
        status: 'active',
        isCurrent: false
    })
    const [errors, setErrors] = useState({})
    const [isStatusOpen, setIsStatusOpen] = useState(false)
    const statusDropdownRef = useRef(null)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
                setIsStatusOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [])

    useEffect(() => {
        if (subCycle) {
            setFormData({
                name: subCycle.name || '',
                order: subCycle.order || 1,
                startDate: subCycle.startDate ? String(subCycle.startDate).substring(0, 10) : '',
                endDate: subCycle.endDate ? String(subCycle.endDate).substring(0, 10) : '',
                status: subCycle.status || 'active',
                isCurrent: !!subCycle.isCurrent
            })
            setErrors({})
        }
    }, [subCycle, open])

    if (!mounted || typeof document === 'undefined' || !open) {
        return null
    }

    const handleChange = (e) => {
        if (isViewMode) return
        const { name, value, type, checked } = e.target
        const val = type === 'checkbox' ? checked : value

        setFormData(prev => {
            const next = { ...prev, [name]: val }
            // Tự động chuyển lưu trữ nếu hết hạn
            if (name === 'endDate' && val && new Date(val) < new Date()) {
                next.status = 'archived'
            }
            return next
        })

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const validate = () => {
        const newErrors = {}
        if (!formData.name.trim()) {
            newErrors.name = 'Tên Giai đoạn là bắt buộc'
        }
        if (formData.startDate && formData.endDate) {
            if (new Date(formData.endDate) <= new Date(formData.startDate)) {
                newErrors.endDate = 'Ngày kết thúc phải sau ngày bắt đầu'
            }
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (isViewMode) {
            onClose()
            return
        }

        if (!validate()) return

        const yearId = academicYear?._id || academicYear?.id
        const scId = subCycle?._id || subCycle?.id
        if (!scId) return

        try {
            setLoading(true)
            const payload = {
                name: formData.name.trim(),
                order: Number(formData.order) || 1,
                startDate: formData.startDate || undefined,
                endDate: formData.endDate || undefined,
                status: formData.status,
                isCurrent: formData.isCurrent
            }

            const headers = yearId ? { 'x-academic-year': String(yearId) } : undefined
            await apiMethods.academicYearSubCycles.update(scId, payload, headers)
            toast.success('Cập nhật Giai đoạn thành công')
            if (onSuccess) onSuccess()
            onClose()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi cập nhật Giai đoạn')
        } finally {
            setLoading(false)
        }
    }

    const statusOptions = [
        { value: 'active', label: 'Hoạt động', desc: 'Đang áp dụng thực hiện', color: 'bg-emerald-500' },
        { value: 'archived', label: 'Lưu trữ', desc: 'Đã kết thúc hiệu lực', color: 'bg-amber-500' },
        { value: 'draft', label: 'Nháp', desc: 'Đang chuẩn bị', color: 'bg-slate-400' }
    ]

    const currentStatusOption = statusOptions.find(o => o.value === formData.status) || statusOptions[0]

    return createPortal(
        <div
            className="fixed inset-0 bg-black bg-opacity-30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
        >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-transparent dark:border-white/20">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0 border-b border-transparent dark:border-white/40">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <Layers className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">
                                    {isViewMode ? 'Chi tiết Giai đoạn' : 'Chỉnh sửa Giai đoạn'}
                                </h2>
                                <p className="text-blue-100 dark:text-slate-300 text-sm">
                                    Thuộc Chu kỳ: <span className="font-semibold text-white">{academicYear?.name || ''}</span>
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-10 h-10 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl hover:bg-opacity-30 dark:hover:bg-white/20 transition-all flex items-center justify-center text-white"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Form content */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Tên giai đoạn (chiếm 2 cột) */}
                        <div className="md:col-span-2 bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                Tên Giai đoạn {!isViewMode && <span className="text-red-500 ml-1">*</span>}
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                placeholder="VD: Giai đoạn 1 (2025 - 2026)"
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    errors.name ? 'border-red-400 bg-red-50 dark:bg-red-500/10' : 'border-blue-200 dark:border-white/30'
                                } ${isViewMode ? 'opacity-80 cursor-not-allowed bg-gray-50 dark:bg-white/5' : ''}`}
                            />
                            {errors.name && (
                                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center">
                                    <Info size={13} className="mr-1" />
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        {/* Thứ tự */}
                        <div className="bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                Thứ tự
                            </label>
                            <input
                                type="number"
                                name="order"
                                min="1"
                                value={formData.order}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 border-blue-200 dark:border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    isViewMode ? 'opacity-80 cursor-not-allowed bg-gray-50 dark:bg-white/5' : ''
                                }`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Ngày bắt đầu */}
                        <div className="bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                <Calendar className="w-4 h-4 text-emerald-500 mr-2" />
                                Ngày bắt đầu
                            </label>
                            <input
                                type="date"
                                name="startDate"
                                value={formData.startDate}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 border-emerald-200 dark:border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    isViewMode ? 'opacity-80 cursor-not-allowed bg-gray-50 dark:bg-white/5' : ''
                                }`}
                            />
                        </div>

                        {/* Ngày kết thúc */}
                        <div className="bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                <Calendar className="w-4 h-4 text-orange-500 mr-2" />
                                Ngày kết thúc
                            </label>
                            <input
                                type="date"
                                name="endDate"
                                value={formData.endDate}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    errors.endDate ? 'border-red-400 bg-red-50 dark:bg-red-500/10' : 'border-orange-200 dark:border-white/30'
                                } ${isViewMode ? 'opacity-80 cursor-not-allowed bg-gray-50 dark:bg-white/5' : ''}`}
                            />
                            {errors.endDate && (
                                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center">
                                    <Info size={13} className="mr-1" />
                                    {errors.endDate}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Trạng thái (Custom Select bo góc) */}
                        <div className="bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5 relative" ref={statusDropdownRef}>
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                Trạng thái
                            </label>

                            <div className="relative">
                                <button
                                    type="button"
                                    disabled={isViewMode}
                                    onClick={() => !isViewMode && setIsStatusOpen(prev => !prev)}
                                    className={`w-full px-4 py-3 border-2 border-gray-200 dark:border-white/30 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl flex items-center justify-between transition-all ${
                                        isViewMode
                                            ? 'opacity-80 cursor-not-allowed bg-gray-50 dark:bg-white/5'
                                            : 'hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500'
                                    }`}
                                >
                                    <div className="flex items-center space-x-2.5 truncate">
                                        <span className={`w-3 h-3 rounded-full shrink-0 ${currentStatusOption.color}`} />
                                        <span className="font-semibold text-sm">
                                            {currentStatusOption.label}
                                        </span>
                                    </div>
                                    <ChevronDown className={`w-4 h-4 ml-2 text-gray-400 dark:text-slate-400 transition-transform duration-200 shrink-0 ${isStatusOpen ? 'rotate-180 text-blue-500' : ''}`} />
                                </button>

                                {isStatusOpen && !isViewMode && (
                                    <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-blue-100 dark:border-slate-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1.5">
                                        {statusOptions.map(opt => {
                                            const isSelected = formData.status === opt.value
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => {
                                                        setFormData(prev => ({ ...prev, status: opt.value }))
                                                        setIsStatusOpen(false)
                                                    }}
                                                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between group ${
                                                        isSelected
                                                            ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700/50'
                                                            : 'hover:bg-gray-50 dark:hover:bg-slate-800/80 border border-transparent'
                                                    }`}
                                                >
                                                    <div className="flex items-start space-x-3">
                                                        <span className={`w-3 h-3 rounded-full mt-1 shrink-0 ${opt.color}`} />
                                                        <div>
                                                            <span className={`text-sm font-bold ${
                                                                isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-slate-200'
                                                            }`}>
                                                                {opt.label}
                                                            </span>
                                                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                                                {opt.desc}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {isSelected && (
                                                        <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                                                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                                        </div>
                                                    )}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Giai đoạn chính */}
                        <div className="bg-blue-50/50 dark:bg-white/5 border border-blue-200 dark:border-white/20 rounded-xl p-5 flex flex-col justify-center">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                                Phân loại
                            </label>
                            {isViewMode ? (
                                <div className="flex items-center space-x-2">
                                    {formData.isCurrent ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border-2 border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-600">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Giai đoạn chính (Đang dùng)
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300">
                                            Giai đoạn phụ
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <label className="flex items-center space-x-3 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        name="isCurrent"
                                        checked={formData.isCurrent}
                                        onChange={handleChange}
                                        className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 border-gray-300 cursor-pointer"
                                    />
                                    <div>
                                        <span className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                            Đặt làm Giai đoạn chính
                                        </span>
                                        <p className="text-xs text-gray-500 dark:text-slate-400">
                                            Sẽ được tự động chọn ưu tiên khi quản lý tiêu chuẩn và minh chứng
                                        </p>
                                    </div>
                                </label>
                            )}
                        </div>
                    </div>
                </form>

                {/* Footer Actions */}
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100 dark:border-white/20 bg-gray-50 dark:bg-slate-900 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-2.5 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-white/40 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl transition-all font-medium text-sm"
                    >
                        {isViewMode ? 'Đóng' : 'Hủy'}
                    </button>
                    {!isViewMode && (
                        <button
                            type="submit"
                            onClick={handleSubmit}
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all font-medium text-sm"
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>Đang lưu...</span>
                                </>
                            ) : (
                                <>
                                    <Save size={16} />
                                    <span>Lưu Giai đoạn</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.getElementById('portal-root') || document.body
    )
}
