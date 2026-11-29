import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Save, Target, BookOpen, Info, ChevronDown, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function StandardModal({ standard, programs, currentProgramId, programSubCycles, currentProgramSubCycleId, academicYearId, onClose, onSuccess }) {

    const isViewMode = standard?.isViewMode || false;
    const [loading, setLoading] = useState(false)
    const [availablePrograms, setAvailablePrograms] = useState(Array.isArray(programs) ? programs : [])
    const [availableSubCycles, setAvailableSubCycles] = useState(Array.isArray(programSubCycles) ? programSubCycles : [])
    const [isStatusOpen, setIsStatusOpen] = useState(false)
    const statusDropdownRef = useRef(null)
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        programId: '',
        programSubCycleId: '',
        order: 1,
        objectives: '',
        status: 'active'
    })
    const [errors, setErrors] = useState({})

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

    useEffect(() => {
        if (standard) {
            const progId = standard.programId?._id || standard.programId?.id || (typeof standard.programId === 'string' ? standard.programId : '') || currentProgramId || ''

            const defaultSubCycle = (Array.isArray(programSubCycles) && (
                programSubCycles.find(s => String(s._id || s.id) === String(currentProgramSubCycleId))
                || programSubCycles.find(s => s?.isCurrent)
                || programSubCycles[0]
            )) || null

            const subCycleObj = (standard.programSubCycleId && typeof standard.programSubCycleId === 'object')
                ? standard.programSubCycleId
                : (Array.isArray(programSubCycles) && programSubCycles.find(s => String(s._id || s.id) === String(standard.programSubCycleId)))
                || defaultSubCycle

            const subCycleId = subCycleObj?._id || subCycleObj?.id || (typeof standard.programSubCycleId === 'string' ? standard.programSubCycleId : '') || defaultSubCycle?._id || defaultSubCycle?.id || currentProgramSubCycleId || ''
            const subCycleName = subCycleObj?.name || defaultSubCycle?.name || ''

            setFormData({
                name: standard.name || '',
                code: standard.code || '',
                // Ưu tiên giá trị trên standard, nếu không có thì dùng CTĐT hiện tại từ cây minh chứng
                programId: progId,
                programSubCycleId: subCycleId,
                order: standard.order || 1,
                objectives: standard.objectives || '',
                status: standard.status || 'active'
            })

            if (subCycleId && subCycleName) {
                setAvailableSubCycles(prev => {
                    const exists = prev.some(s => String(s._id || s.id) === String(subCycleId))
                    if (!exists) {
                        return [...prev, { _id: subCycleId, name: subCycleName }]
                    }
                    return prev
                })
            }

            const progName = (typeof standard.programId === 'object' && standard.programId?.name)
                || (Array.isArray(programs) && programs.find(p => String(p._id || p.id) === String(progId))?.name)
                || ''

            if (progId && progName) {
                setAvailablePrograms(prev => {
                    const exists = prev.some(p => String(p._id || p.id) === String(progId))
                    if (!exists) {
                        return [...prev, { _id: progId, name: progName }]
                    }
                    return prev
                })
            }
        } else {
            const defaultSubCycleId = currentProgramSubCycleId || (Array.isArray(programSubCycles) && (programSubCycles.find(s => s?.isCurrent) || programSubCycles[0])?._id) || ''
            setFormData(prev => ({
                ...prev,
                programId: prev.programId || currentProgramId || '',
                programSubCycleId: prev.programSubCycleId || defaultSubCycleId
            }))
        }
    }, [standard, currentProgramId, currentProgramSubCycleId, programSubCycles, programs])

    useEffect(() => {
        if (Array.isArray(programSubCycles) && programSubCycles.length > 0) {
            setAvailableSubCycles(prev => {
                const map = new Map()
                programSubCycles.forEach(s => map.set(String(s._id || s.id), s))
                prev.forEach(s => {
                    const key = String(s._id || s.id)
                    if (!map.has(key)) map.set(key, s)
                })
                return Array.from(map.values())
            })
        }
    }, [programSubCycles])

    useEffect(() => {
        if (Array.isArray(programs) && programs.length > 0) {
            setAvailablePrograms(prev => {
                const map = new Map()
                programs.forEach(p => map.set(String(p._id || p.id), p))
                prev.forEach(p => {
                    const key = String(p._id || p.id)
                    if (!map.has(key)) map.set(key, p)
                })
                return Array.from(map.values())
            })
        }
    }, [programs])

    useEffect(() => {
        if (standard || isViewMode) return
        if (!academicYearId) return
        if (Array.isArray(programs) && programs.length > 0) return

        let cancelled = false
        ;(async () => {
            try {
                const response = await apiMethods.programCycles.getAll({ academicYearId })
                if (!cancelled && response?.data?.success) {
                    const cycles = Array.isArray(response.data.data) ? response.data.data : []
                    const list = cycles
                        .map((c) => c?.programId)
                        .filter((p) => p?._id && p?.name)
                    const uniqueById = new Map()
                    list.forEach((p) => uniqueById.set(String(p._id), p))
                    setAvailablePrograms(Array.from(uniqueById.values()))
                }
            } catch (error) {
                if (!cancelled) {
                    setAvailablePrograms([])
                }
            }
        })()

        return () => {
            cancelled = true
        }
    }, [academicYearId, programs, standard, isViewMode])

    useEffect(() => {
        const targetProgramId = formData.programId || standard?.programId?._id || standard?.programId || currentProgramId
        if (!targetProgramId) {
            setAvailableSubCycles([])
            setFormData(prev => ({ ...prev, programSubCycleId: '' }))
            return
        }

        if (availableSubCycles.length > 1) {
            return
        }

        let cancelled = false
        ;(async () => {
            try {
                const response = await apiMethods.programSubCycles.getAll({
                    academicYearId: academicYearId || standard?.academicYearId?._id || standard?.academicYearId || undefined,
                    programId: targetProgramId,
                    status: 'active'
                })
                if (!cancelled && response?.data?.success) {
                    const items = Array.isArray(response.data.data) ? response.data.data : []
                    if (items.length > 0) {
                        setAvailableSubCycles(items)
                        setFormData(prev => {
                            if (prev.programSubCycleId) return prev
                            const cur = items.find((x) => x?.isCurrent) || items[0]
                            return { ...prev, programSubCycleId: String(cur?._id || cur?.id || '') }
                        })
                    }
                }
            } catch (error) {
                // Ignore subcycle fetch error
            }
        })()

        return () => {
            cancelled = true
        }
    }, [formData.programId, academicYearId, standard, availableSubCycles.length, currentProgramId])

    const handleChange = (e) => {
        if (isViewMode) return;
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const validate = () => {
        const newErrors = {}

        if (!formData.name.trim()) {
            newErrors.name = 'Tên tiêu chuẩn là bắt buộc'
        }

        if (!formData.code.trim()) {
            newErrors.code = 'Mã tiêu chuẩn là bắt buộc'
        } else if (!/^\d{1,2}$/.test(formData.code)) {
            newErrors.code = 'Mã phải là 1-2 chữ số'
        }

        if (!formData.programId) {
            newErrors.programId = 'Chuyên đề là bắt buộc'
        }

        if (!formData.programSubCycleId) {
            newErrors.programSubCycleId = 'Giai đoạn là bắt buộc'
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

            const standardId = standard?._id || standard?.id

            const submitData = {
                ...formData,
                ...(academicYearId ? { academicYearId } : {}),
                code: formData.code.padStart(2, '0')
            }

            if (standard && !standard.isViewMode) {
                if (!standardId) {
                    toast.error('Không xác định được ID tiêu chuẩn để cập nhật')
                    return
                }
                const updateData = { ...submitData }
                delete updateData.programSubCycleId
                delete updateData.programId
                const response = await apiMethods.standards.update(standardId, updateData)
                if (!response?.data?.success) {
                    toast.error(response?.data?.message || 'Có lỗi xảy ra')
                    return
                }
                toast.success(response?.data?.message || 'Cập nhật tiêu chuẩn thành công')
            } else {
                const response = await apiMethods.standards.create(submitData)
                if (!response?.data?.success) {
                    toast.error(response?.data?.message || 'Có lỗi xảy ra')
                    return
                }
                toast.success(response?.data?.message || 'Tạo tiêu chuẩn thành công')
            }

            onSuccess()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra')
        } finally {
            setLoading(false)
        }
    }

    if (!mounted || typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div
            className="fixed inset-0 w-screen h-screen bg-black/10 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
            style={{ zIndex: 9999 }}
        >

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-transparent dark:border-white/40">
                {/* Header với gradient - Xanh da trời */}
                <div className="bg-gradient-to-r from-sky-500 to-sky-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0 border-b border-transparent dark:border-white/40">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <Target className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">
                                    {isViewMode ? 'Chi tiết tiêu chuẩn' : (standard ? 'Chỉnh sửa tiêu chuẩn' : 'Thêm tiêu chuẩn mới')}
                                </h2>
                                <p className="text-sky-100 text-sm">
                                    {isViewMode ? 'Thông tin chi tiết tiêu chuẩn đánh giá' : (standard ? 'Cập nhật thông tin tiêu chuẩn đánh giá' : 'Tạo tiêu chuẩn đánh giá mới')}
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

                <form id="standard-form" onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <div className="w-6 h-6 bg-sky-500 rounded-lg flex items-center justify-center mr-2">
                                    <span className="text-white text-xs">1</span>
                                </div>
                                Mã tiêu chuẩn <span className="text-red-500 ml-1">*</span>
                            </label>
                            <input
                                type="text"
                                name="code"
                                value={formData.code}
                                onChange={handleChange}
                                disabled={isViewMode}
                                readOnly={isViewMode}
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                    errors.code ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-sky-200 dark:border-white/40'
                                } ${isViewMode ? 'bg-gray-100 dark:bg-white/5 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                                placeholder="VD: 1, 01"
                            />
                            {errors.code && (
                                <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                    <Info size={14} className="mr-1" />
                                    {errors.code}
                                </p>
                            )}
                        </div>

                        <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                            <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                                <div className="w-6 h-6 bg-gray-500 rounded-lg flex items-center justify-center mr-2">
                                    <span className="text-white text-xs">2</span>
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
                                            : 'hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500'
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
                                    <ChevronDown className={`w-4 h-4 ml-2 text-gray-400 dark:text-slate-400 transition-transform duration-200 shrink-0 ${isStatusOpen ? 'rotate-180 text-sky-500' : ''}`} />
                                </button>

                                {isStatusOpen && !isViewMode && (
                                    <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-sky-100 dark:border-slate-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1.5">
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

                    <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <div className="w-6 h-6 bg-sky-500 rounded-lg flex items-center justify-center mr-2">
                                <span className="text-white text-xs">3</span>
                            </div>
                            Tên tiêu chuẩn <span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                errors.name ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-sky-200 dark:border-white/40'
                            } ${isViewMode ? 'bg-gray-100 dark:bg-white/5 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                            placeholder="Nhập tên tiêu chuẩn"
                        />
                        {errors.name && (
                            <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                <Info size={14} className="mr-1" />
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <BookOpen className="w-5 h-5 text-indigo-500 mr-2" />
                            Chuyên đề <span className="text-red-500 ml-1">*</span>
                        </label>
                        <div className="relative">
                            <select
                                name="programId"
                                value={formData.programId}
                                onChange={handleChange}
                                disabled={!!standard || isViewMode || !!currentProgramId}
                                className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all truncate pr-10 bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                    errors.programId ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-indigo-200 dark:border-white/40'
                                } ${standard || isViewMode || currentProgramId ? 'bg-gray-100 dark:bg-white/5 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                            >
                                <option value="">Chọn Chuyên đề</option>
                                {formData.programId && !availablePrograms.some(p => String(p._id || p.id) === String(formData.programId)) && (
                                    <option value={formData.programId}>
                                        {standard?.programId?.name || 'Chuyên đề hiện tại'}
                                    </option>
                                )}
                                {availablePrograms.map(p => (
                                    <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
                                ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                <svg className="w-4 h-4 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </div>
                        </div>
                        {errors.programId && (
                            <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                <Info size={14} className="mr-1" />
                                {errors.programId}
                            </p>
                        )}
                    </div>

                    <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <BookOpen className="w-5 h-5 text-indigo-500 mr-2" />
                            Giai đoạn <span className="text-red-500 ml-1">*</span>
                        </label>
                        <div className="relative">
                            <select
                                name="programSubCycleId"
                                value={formData.programSubCycleId}
                                onChange={handleChange}
                                disabled={!!standard || isViewMode || !formData.programId}
                                className={`w-full px-4 py-3 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all truncate pr-10 bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                    errors.programSubCycleId ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-indigo-200 dark:border-white/40'
                                } ${standard || isViewMode || !formData.programId ? 'bg-gray-100 dark:bg-white/5 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                            >
                                <option value="">Chọn Giai đoạn</option>
                                {formData.programSubCycleId && !availableSubCycles.some(s => String(s._id || s.id) === String(formData.programSubCycleId)) && (
                                    <option value={formData.programSubCycleId}>
                                        {standard?.programSubCycleId?.name || (Array.isArray(programSubCycles) && programSubCycles.find(s => String(s._id || s.id) === String(formData.programSubCycleId))?.name) || 'Giai đoạn hiện tại'}
                                    </option>
                                )}
                                {availableSubCycles.map(s => (
                                    <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                                ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                <svg className="w-4 h-4 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </div>
                        </div>
                        {errors.programSubCycleId && (
                            <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                                <Info size={14} className="mr-1" />
                                {errors.programSubCycleId}
                            </p>
                        )}
                    </div>

                    <div className="bg-sky-50 border border-sky-200 dark:bg-sky-900/10 dark:border-white/40 rounded-xl p-5">
                        <label className="flex items-center text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">
                            <Target className="w-5 h-5 text-cyan-500 mr-2" />
                            Mục tiêu
                        </label>
                        <textarea
                            name="objectives"
                            value={formData.objectives}
                            onChange={handleChange}
                            rows={4}
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={`w-full px-4 py-3 border-2 border-cyan-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all resize-none ${isViewMode ? 'bg-gray-100 dark:bg-white/5 cursor-not-allowed text-gray-500 dark:text-slate-400' : ''}`}
                            placeholder="Nhập mục tiêu của tiêu chuẩn"
                        />
                    </div>
                </form>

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
                            form="standard-form"
                            disabled={loading}
                            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all font-medium"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>Đang lưu...</span>
                                </>
                            ) : (
                                <>
                                    <Save size={20} />
                                    <span>Lưu tiêu chuẩn</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    )
}