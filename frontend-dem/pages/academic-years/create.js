import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { apiMethods } from '../../services/api'
import {
    ArrowLeft,
    Calendar,
    Save,
    AlertCircle,
    CheckCircle,
    Info,
    Sparkles,
    Plus,
    Trash2
} from 'lucide-react'

const CreateAcademicYearPage = () => {
    const { user, isLoading } = useAuth()
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(false)

    const breadcrumbItems = [
        { name: 'Quản lý chu kỳ', href: '/academic-years/academic-years', icon: Calendar },
        { name: 'Tạo mới' }
    ]

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    const [formData, setFormData] = useState({
        name: '',
        startYear: new Date().getFullYear(),
        endYear: new Date().getFullYear() + 1,
        startDate: '',
        endDate: '',
        description: '',
        status: 'active'
    })

    const [globalPrograms, setGlobalPrograms] = useState([])
    const [selectedProgramIds, setSelectedProgramIds] = useState([])
    const [subCycles, setSubCycles] = useState([{ name: '', startDate: '', endDate: '', status: 'active', isCurrent: false }])
    const [programsLoading, setProgramsLoading] = useState(false)

    const [errors, setErrors] = useState({})

    useEffect(() => {
        const fetchPrograms = async () => {
            if (!user) return
            try {
                setProgramsLoading(true)
                const res = await apiMethods.programs.getGlobal()
                const items = res?.data?.data || []
                setGlobalPrograms(Array.isArray(items) ? items : [])
            } catch (e) {
            } finally {
                setProgramsLoading(false)
            }
        }

        fetchPrograms()
    }, [user])

    const validateForm = () => {
        const newErrors = {}

        if (!formData.startYear) {
            newErrors.startYear = 'Năm bắt đầu là bắt buộc'
        } else if (formData.startYear < 2020 || formData.startYear > 2050) {
            newErrors.startYear = 'Năm bắt đầu phải từ 2020-2050'
        }

        if (!formData.endYear) {
            newErrors.endYear = 'Năm kết thúc là bắt buộc'
        } else if (formData.endYear <= formData.startYear) {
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
            newErrors.programs = 'Vui lòng chọn ít nhất 1 Chuyên đề'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const toggleProgramSelection = (programId) => {
        const id = String(programId)
        setSelectedProgramIds((prev) => {
            const exists = prev.includes(id)
            const next = exists ? prev.filter((x) => x !== id) : [...prev, id]
            return next
        })

        if (errors.programs) {
            setErrors((prev) => ({ ...prev, programs: '' }))
        }
    }

    const addSubCycle = () => {
        setSubCycles((prev) => [...prev, { name: '', startDate: '', endDate: '', status: 'active', isCurrent: false }])
    }

    const removeSubCycle = (index) => {
        setSubCycles((prev) => {
            const next = prev.filter((_, i) => i !== index)
            return next.length ? next : [{ name: '', startDate: '', endDate: '', status: 'active', isCurrent: false }]
        })
    }

    const updateSubCycleField = (index, field, value) => {
        setSubCycles((prev) => prev.map((item, i) => {
            if (field === 'isCurrent') {
                return { ...item, isCurrent: i === index }
            }
            return i === index ? { ...item, [field]: value } : item
        }))
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target

        if (name.includes('.')) {
            const [parent, child] = name.split('.')
            setFormData(prev => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: type === 'checkbox' ? checked : value
                }
            }))
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || '' : value
            }))
        }

        if (name === 'startYear' || name === 'endYear') {
            const startYear = name === 'startYear' ? (parseInt(value) || '') : formData.startYear
            const endYear = name === 'endYear' ? (parseInt(value) || '') : formData.endYear

            if (startYear && endYear && endYear > startYear) {
                setFormData(prev => ({
                    ...prev,
                    [name]: parseInt(value) || '',
                    name: `Chu kỳ ${startYear}-${endYear}`
                }))
            }
        }

        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }))
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!validateForm()) {
            return
        }

        setLoading(true)
        setError(null)

        try {
            const normalizedSubCycles = (Array.isArray(subCycles) ? subCycles : [])
                .map((sc, idx) => ({
                    name: sc?.name || '',
                    startDate: sc?.startDate || undefined,
                    endDate: sc?.endDate || undefined,
                    status: sc?.status || 'active',
                    isCurrent: !!sc?.isCurrent,
                    order: idx + 1
                }))
                .filter((sc) => String(sc.name || '').trim())

            const programsPayload = selectedProgramIds.map((programId) => ({
                programId,
                status: 'active',
                subCycles: normalizedSubCycles
            }))

            const response = await fetch('/api/academic-years', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    ...formData,
                    programs: programsPayload
                })
            })

            const result = await response.json()

            if (response.ok && result.success) {
                setSuccess(true)
                setTimeout(() => {
                    router.push('/academic-years/academic-years')
                }, 2000)
            } else {
                setError(result.message || 'Có lỗi xảy ra khi tạo chu kỳ')
            }
        } catch (err) {
            setError('Không thể kết nối đến server')
        } finally {
            setLoading(false)
        }
    }

    const canSubmit = !loading && selectedProgramIds.length > 0

    if (isLoading) {
        return <Loading fullScreen message="Đang tải thiết lập năm học" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Tạo chu kỳ mới"
                    icon={Calendar}
                    actions={
                        <PageHeaderButton
                            variant="secondary"
                            icon={ArrowLeft}
                            label="Quay lại"
                            onClick={() => router.push('/academic-years/academic-years')}
                        />
                    }
                />

                <form onSubmit={handleSubmit} className="space-y-6">
                    {success && (
                        <div className="bg-green-50 border border-green-200 dark:bg-green-500/10 dark:border-green-500/30 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-10 h-10 bg-green-100 dark:bg-green-500/15 rounded-full flex items-center justify-center">
                                        <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-200" />
                                    </div>
                                </div>
                                <div className="ml-3">
                                    <h3 className="text-green-800 dark:text-green-200 font-semibold">Tạo chu kỳ thành công!</h3>
                                    <p className="text-green-700 dark:text-green-200/80 text-sm mt-1">Đang chuyển hướng về danh sách chu kỳ...</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 border border-red-200 dark:bg-red-500/10 dark:border-red-500/30 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-10 h-10 bg-red-100 dark:bg-red-500/15 rounded-full flex items-center justify-center">
                                        <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-200" />
                                    </div>
                                </div>
                                <div className="ml-3">
                                    <h3 className="text-red-800 dark:text-red-200 font-semibold">Có lỗi xảy ra</h3>
                                    <p className="text-red-700 dark:text-red-200/80 text-sm mt-1">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">Chọn Chuyên đề</h2>

                        {errors.programs && (
                            <p className="text-red-600 dark:text-red-200 text-sm mb-4 flex items-center">
                                <AlertCircle className="w-4 h-4 mr-1" />
                                {errors.programs}
                            </p>
                        )}

                        <div className="space-y-4">
                            {programsLoading ? (
                                <div className="flex items-center text-sm text-gray-600 dark:text-slate-400">
                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                                    Đang tải danh sách Chuyên đề...
                                </div>
                            ) : globalPrograms.length === 0 ? (
                                <p className="text-sm text-gray-600 dark:text-slate-400">Chưa có Chuyên đề nào. Vui lòng tạo Chuyên đề trước.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {globalPrograms.map((p) => {
                                        const id = String(p?._id || p?.id)
                                        if (!id) return null
                                        const checked = selectedProgramIds.includes(id)
                                        return (
                                            <label
                                                key={id}
                                                className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${checked ? 'border-blue-400 bg-blue-50 dark:bg-blue-500/10 dark:border-blue-500/40' : 'border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950'}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleProgramSelection(id)}
                                                    className="w-5 h-5 text-blue-600"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 truncate">{p.code} - {p.name}</div>
                                                    <div className="text-xs text-gray-500 dark:text-slate-400">Trạng thái: {p.status || 'N/A'}</div>
                                                </div>
                                            </label>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">Thông tin cơ bản</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">Tên chu kỳ</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    maxLength="100"
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                    placeholder="Tên sẽ được tạo tự động từ năm bắt đầu và kết thúc"
                                />
                                <p className="text-gray-500 dark:text-slate-400 text-sm mt-2 flex items-center">
                                    <Info className="w-4 h-4 mr-1" />
                                    Để trống để tự động tạo tên từ năm bắt đầu và kết thúc
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">
                                    Năm bắt đầu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="startYear"
                                    value={formData.startYear}
                                    onChange={handleChange}
                                    min="2020"
                                    max="2050"
                                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                        errors.startYear ? 'border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                    placeholder="2024"
                                />
                                {errors.startYear && (
                                    <p className="text-red-600 dark:text-red-200 text-sm mt-1 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1" />
                                        {errors.startYear}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">
                                    Năm kết thúc <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="endYear"
                                    value={formData.endYear}
                                    onChange={handleChange}
                                    min="2021"
                                    max="2051"
                                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                        errors.endYear ? 'border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                    placeholder="2025"
                                />
                                {errors.endYear && (
                                    <p className="text-red-600 dark:text-red-200 text-sm mt-1 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1" />
                                        {errors.endYear}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">Thời gian đánh giá</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">
                                    Ngày bắt đầu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="startDate"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                        errors.startDate ? 'border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                />
                                {errors.startDate && (
                                    <p className="text-red-600 dark:text-red-200 text-sm mt-1 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1" />
                                        {errors.startDate}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">
                                    Ngày kết thúc <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                                        errors.endDate ? 'border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                />
                                {errors.endDate && (
                                    <p className="text-red-600 dark:text-red-200 text-sm mt-1 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1" />
                                        {errors.endDate}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">Trạng thái</h2>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">
                                Trạng thái chu kỳ <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            >
                                <option value="draft">Nháp</option>
                                <option value="active">Hoạt động</option>
                                <option value="completed">Hoàn thành</option>
                                <option value="archived">Lưu trữ</option>
                            </select>
                            <p className="text-gray-500 dark:text-slate-400 text-sm mt-2 flex items-center">
                                <Info className="w-4 h-4 mr-1" />
                                Trạng thái mặc định là "Hoạt động"
                            </p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">Cấu hình Giai đoạn</h2>

                        {!selectedProgramIds.length && (
                            <p className="text-sm text-gray-600 dark:text-slate-400">Chọn Chuyên đề ở phần bên trên để cấu hình Giai đoạn.</p>
                        )}

                        {selectedProgramIds.length > 0 && (
                            <div className="border-2 border-gray-200 dark:border-white/40 rounded-xl p-4 bg-white dark:bg-slate-950">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">Giai đoạn cho Chu kỳ đánh giá</div>
                                        <div className="text-xs text-gray-500 dark:text-slate-400">Danh sách giai đoạn dùng chung cho chu kỳ lớn</div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addSubCycle}
                                        className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Thêm giai đoạn
                                    </button>
                                </div>

                                <div className="mt-4 space-y-3">
                                    {(subCycles.length ? subCycles : [{ name: '', startDate: '', endDate: '', status: 'active', isCurrent: false }]).map((sc, idx) => (
                                        <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3 rounded-xl border border-gray-200 dark:border-white/40">
                                            <div className="md:col-span-4">
                                                <label className="block text-xs font-medium text-gray-700 dark:text-slate-200 mb-1">Tên giai đoạn</label>
                                                <input
                                                    type="text"
                                                    value={sc?.name || ''}
                                                    onChange={(e) => updateSubCycleField(idx, 'name', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                                                    placeholder="VD: Học kỳ 1"
                                                />
                                            </div>

                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-medium text-gray-700 dark:text-slate-200 mb-1">Bắt đầu</label>
                                                <input
                                                    type="date"
                                                    value={sc?.startDate || ''}
                                                    onChange={(e) => updateSubCycleField(idx, 'startDate', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                                                />
                                            </div>

                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-medium text-gray-700 dark:text-slate-200 mb-1">Kết thúc</label>
                                                <input
                                                    type="date"
                                                    value={sc?.endDate || ''}
                                                    onChange={(e) => updateSubCycleField(idx, 'endDate', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                                                />
                                            </div>

                                            <div className="md:col-span-4 flex flex-col md:flex-row md:items-end gap-2">
                                                <div className="md:flex-1">
                                                    <label className="block text-xs font-medium text-gray-700 dark:text-slate-200 mb-1">Trạng thái</label>
                                                    <select
                                                        value={sc?.status || 'active'}
                                                        onChange={(e) => updateSubCycleField(idx, 'status', e.target.value)}
                                                        className="w-full px-3 py-2 border border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                                                    >
                                                        <option value="active">Hoạt động</option>
                                                        <option value="draft">Nháp</option>
                                                        <option value="inactive">Không hoạt động</option>
                                                        <option value="archived">Lưu trữ</option>
                                                    </select>
                                                </div>

                                                <label className="flex h-[42px] min-w-[110px] items-center justify-center gap-2 rounded-xl border border-blue-200 dark:border-white/40 bg-blue-50 dark:bg-slate-900 cursor-pointer px-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={!!sc?.isCurrent}
                                                        onChange={() => updateSubCycleField(idx, 'isCurrent', true)}
                                                        className="w-4 h-4 text-blue-600"
                                                    />
                                                    <span className="text-xs font-medium text-blue-700 dark:text-slate-200 whitespace-nowrap">
                                                        Hiện tại
                                                    </span>
                                                </label>

                                                <button
                                                    type="button"
                                                    onClick={() => removeSubCycle(idx)}
                                                    className="flex h-[42px] items-center justify-center rounded-xl bg-red-50 px-3 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/20 transition-all"
                                                    title="Xóa giai đoạn"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end space-x-4">
                        <button
                            type="button"
                            onClick={() => router.push('/academic-years/academic-years')}
                            className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-all font-medium border border-transparent dark:border-white"
                            disabled={loading}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium border border-transparent dark:border-white"
                        >
                            {loading ? (
                                <>
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                    <span>Đang tạo...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    <span>Tạo chu kỳ</span>
                                </>
                            )}
                        </button>
                    </div>

                    {!selectedProgramIds.length && (
                        <div className="flex justify-end">
                            <p className="text-sm text-red-600 dark:text-red-200 mt-2 flex items-center">
                                <AlertCircle className="w-4 h-4 mr-1" />
                                Vui lòng chọn ít nhất 1 Chuyên đề để tạo Chu kỳ
                            </p>
                        </div>
                    )}
                </form>
            </div>
        </Layout>
    )
}

export default CreateAcademicYearPage
