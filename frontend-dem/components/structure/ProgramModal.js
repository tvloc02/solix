import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Save, BookOpen, Calendar, Target, Info, ChevronDown, Check, Activity, Archive } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function ProgramModal({ program, onClose, onSuccess }) {
    const isViewMode = program?.isViewMode || false
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        effectiveDate: '',
        expiryDate: '',
        objectives: '',
        status: 'active'
    })
    const [errors, setErrors] = useState({})
    const [mounted, setMounted] = useState(false)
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
        if (program) {
            const expDate = program.expiryDate ? program.expiryDate.split('T')[0] : ''
            let initialStatus = program.status || 'active'
            if (!['active', 'archived'].includes(initialStatus)) {
                initialStatus = (expDate && new Date(expDate) < new Date()) ? 'archived' : 'active'
            } else if (expDate && new Date(expDate) < new Date()) {
                initialStatus = 'archived'
            }

            setFormData({
                name: program.name || '',
                code: program.code || '',
                effectiveDate: program.effectiveDate ? program.effectiveDate.split('T')[0] : '',
                expiryDate: expDate,
                objectives: program.objectives || '',
                status: initialStatus
            })
        }
    }, [program])

    const handleChange = (e) => {
        if (isViewMode) return

        const { name, value } = e.target
        setFormData(prev => {
            const next = { ...prev, [name]: value }
            // Tự động chuyển Lưu trữ khi thời gian kết thúc (expiryDate) hết hiệu lực
            if (name === 'expiryDate' && value) {
                if (new Date(value) < new Date()) {
                    next.status = 'archived'
                }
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
            newErrors.name = 'Tên Chuyên đề là bắt buộc'
        }

        if (!formData.code.trim()) {
            newErrors.code = 'Mã Chuyên đề là bắt buộc'
        } else if (!/^[A-Z0-9\-_]+$/.test(formData.code)) {
            newErrors.code = 'Mã chỉ được chứa chữ hoa, số, gạch ngang và gạch dưới'
        }

        if (formData.effectiveDate && formData.expiryDate) {
            if (new Date(formData.expiryDate) <= new Date(formData.effectiveDate)) {
                newErrors.expiryDate = 'Ngày hết hạn phải sau ngày hiệu lực'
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

        try {
            setLoading(true)

            const submitData = {
                ...formData,
                code: formData.code.toUpperCase()
            }

            if (program && !program.isViewMode) {
                await apiMethods.programs.update(program._id, submitData)
                toast.success('Cập nhật Chuyên đề thành công')
            } else {
                await apiMethods.programs.create(submitData)
                toast.success('Tạo Chuyên đề thành công')
            }

            onSuccess()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra')
        } finally {
            setLoading(false)
        }
    }

    // Chỉ render trên client và khi đã mount
    if (!mounted || typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div
            className="fixed inset-0 bg-black bg-opacity-30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            style={{ zIndex: 9999 }}
        >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                {/* Header với gradient - Xanh Lam */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0 border-b border-transparent dark:border-white/40">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <BookOpen className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">
                                    {isViewMode
                                        ? 'Chi tiết Chuyên đề'
                                        : (program ? 'Chỉnh sửa Chuyên đề' : 'Thêm Chuyên đề mới')}
                                </h2>
                                <p className="text-blue-100 dark:text-slate-300 text-sm">
                                    {isViewMode
                                        ? 'Thông tin chi tiết Chuyên đề đánh giá'
                                        : (program ? 'Cập nhật thông tin Chuyên đề đánh giá' : 'Tạo Chuyên đề đánh giá mới')}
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

                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Mã Chuyên đề */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center mr-2">
                                    <span className="text-white text-xs">1</span>
                                </div>
                                Mã Chuyên đề <span className="text-red-500 ml-1">*</span>
                            </label>
                            <input
                                type="text"
                                name="code"
                                value={formData.code}
                                onChange={handleChange}
                                disabled={!!program || isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all uppercase bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    errors.code 
                                        ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-500/10' 
                                        : 'border-blue-200 dark:border-white/40'
                                } ${program || isViewMode ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5' : ''}`}
                                placeholder="VD: DGCL-DH"
                            />
                            {errors.code && (
                                <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                    <Info size={14} className="mr-1" />
                                    {errors.code}
                                </p>
                            )}
                        </div>

                        {/* Trạng thái */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5 relative" ref={statusDropdownRef}>
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <div className="w-6 h-6 bg-gray-500 rounded-lg flex items-center justify-center mr-2">
                                    <span className="text-white text-xs">2</span>
                                </div>
                                Trạng thái
                            </label>
                            
                            <div className="relative">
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
                                                            Có thể xóa
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                                        Đã hết hiệu lực đánh giá (cho phép xóa)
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

                            {formData.expiryDate && new Date(formData.expiryDate) < new Date() && (
                                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center">
                                    <Info size={13} className="mr-1 shrink-0" />
                                    Thời gian kết thúc đã qua, chuyên đề tự động được đánh dấu là Lưu trữ.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Tên Chuyên đề */}
                    <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <div className="w-6 h-6 bg-cyan-500 rounded-lg flex items-center justify-center mr-2">
                                <span className="text-white text-xs">2</span>
                            </div>
                            Tên Chuyên đề <span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                errors.name 
                                    ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-500/10' 
                                    : 'border-cyan-200 dark:border-white/40'
                            } ${isViewMode ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5' : ''}`}
                            placeholder="Nhập tên Chuyên đề"
                        />
                        {errors.name && (
                            <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                <Info size={14} className="mr-1" />
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Ngày hiệu lực */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <Calendar className="w-5 h-5 text-green-500 mr-2" />
                                Ngày hiệu lực
                            </label>
                            <input
                                type="date"
                                name="effectiveDate"
                                value={formData.effectiveDate}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 border-green-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${isViewMode ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5' : ''}`}
                            />
                        </div>

                        {/* Ngày hết hạn */}
                        <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <Calendar className="w-5 h-5 text-orange-500 mr-2" />
                                Ngày hết hạn
                            </label>
                            <input
                                type="date"
                                name="expiryDate"
                                value={formData.expiryDate}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                    errors.expiryDate 
                                        ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-500/10' 
                                        : 'border-orange-200 dark:border-white/40'
                                } ${isViewMode ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5' : ''}`}
                            />
                            {errors.expiryDate && (
                                <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                    <Info size={14} className="mr-1" />
                                    {errors.expiryDate}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Mục tiêu */}
                    <div className="bg-blue-50 dark:bg-white/5 border border-blue-200 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <Target className="w-5 h-5 text-purple-500 mr-2" />
                            Mục tiêu
                        </label>
                        <textarea
                            name="objectives"
                            value={formData.objectives}
                            onChange={handleChange}
                            rows={4}
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={`w-full px-4 py-3 border-2 border-purple-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none ${isViewMode ? 'opacity-70 cursor-not-allowed bg-gray-100 dark:bg-white/5' : ''}`}
                            placeholder="Nhập mục tiêu của Chuyên đề"
                        />
                    </div>
                </form>

                {/* Footer Actions */}
                <div className="flex items-center justify-end gap-4 p-6 border-t-2 border-gray-100 dark:border-white/40 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50 font-medium"
                    >
                        {isViewMode ? 'Đóng' : 'Hủy'}
                    </button>
                    {!isViewMode && (
                        <button
                            type="submit"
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
                                    <span>Lưu Chuyên đề</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.getElementById('portal-root')
    )
}