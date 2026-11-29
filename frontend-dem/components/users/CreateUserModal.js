import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
    UserPlus, X, User, Mail, Phone, Building, Briefcase,
    Shield, Key, Check, Copy, Eye, EyeOff, AlertCircle,
    Loader2, Sparkles, CheckCircle2, ChevronRight, RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'

// Danh sách vai trò tinh gọn, bỏ hoàn toàn các badge màu bên phải theo yêu cầu
const ROLE_OPTIONS = [
    {
        value: 'reporter',
        label: 'Thành viên nhóm chuyên trách',
        description: 'Nhập minh chứng, viết và hoàn thiện báo cáo'
    },
    {
        value: 'evaluator',
        label: 'Kiểm định viên',
        description: 'Thực hiện đánh giá, thẩm định các tiêu chí'
    },
    {
        value: 'manager',
        label: 'Cán bộ quản lý',
        description: 'Quản lý, phân công và phê duyệt báo cáo'
    },
    {
        value: 'admin',
        label: 'Quản trị viên',
        description: 'Toàn quyền cấu hình và quản trị hệ thống'
    }
]

export default function CreateUserModal({ isOpen, onClose, onSuccess }) {
    const [mounted, setMounted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [copied, setCopied] = useState(false)
    const [customPasswordMode, setCustomPasswordMode] = useState(false)
    const [showCustomPassword, setShowCustomPassword] = useState(false)
    const [showCreatedPassword, setShowCreatedPassword] = useState(false)

    // Form data
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phoneNumber: '',
        department: '',
        position: '',
        roles: ['reporter'],
        password: ''
    })

    const [errors, setErrors] = useState({})
    const [createdUserResult, setCreatedUserResult] = useState(null)

    const defaultSystemPassword = `Cmc@${new Date().getFullYear()}`

    useEffect(() => {
        setMounted(true)
    }, [])

    // Reset state khi mở modal
    useEffect(() => {
        if (isOpen) {
            setFormData({
                fullName: '',
                email: '',
                phoneNumber: '',
                department: '',
                position: '',
                roles: ['reporter'],
                password: ''
            })
            setErrors({})
            setCreatedUserResult(null)
            setCustomPasswordMode(false)
            setCopied(false)
        }
    }, [isOpen])

    // Lắng nghe phím ESC để đóng modal
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !loading) {
                handleClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, loading])

    const handleClose = () => {
        if (loading) return
        setCreatedUserResult(null)
        onClose()
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const handleRoleToggle = (roleValue) => {
        setFormData(prev => {
            const currentRoles = prev.roles || []
            const newRoles = currentRoles.includes(roleValue)
                ? currentRoles.filter(r => r !== roleValue)
                : [...currentRoles, roleValue]

            return {
                ...prev,
                roles: newRoles.length > 0 ? newRoles : ['reporter']
            }
        })
        if (errors.roles) {
            setErrors(prev => ({ ...prev, roles: '' }))
        }
    }

    const validateForm = () => {
        const newErrors = {}

        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Họ và tên là bắt buộc'
        } else if (formData.fullName.trim().length < 2) {
            newErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự'
        } else if (formData.fullName.trim().length > 100) {
            newErrors.fullName = 'Họ và tên không được quá 100 ký tự'
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email / Tên đăng nhập là bắt buộc'
        } else {
            const emailInput = formData.email.trim()
            const fullEmailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
            const usernameRegex = /^[a-zA-Z0-9_.-]+$/

            if (!fullEmailRegex.test(emailInput) && !usernameRegex.test(emailInput)) {
                newErrors.email = 'Vui lòng nhập email hợp lệ hoặc tên đăng nhập không dấu'
            }
        }

        if (formData.phoneNumber && !/^[0-9+\s().-]{8,20}$/.test(formData.phoneNumber.trim())) {
            newErrors.phoneNumber = 'Số điện thoại không hợp lệ (8-20 ký tự số)'
        }

        if (formData.department && formData.department.length > 100) {
            newErrors.department = 'Phòng ban không được vượt quá 100 ký tự'
        }

        if (formData.position && formData.position.length > 100) {
            newErrors.position = 'Chức vụ không được vượt quá 100 ký tự'
        }

        if (!formData.roles || formData.roles.length === 0) {
            newErrors.roles = 'Vui lòng chọn ít nhất 1 vai trò'
        }

        if (customPasswordMode && formData.password) {
            if (formData.password.length < 6) {
                newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
            }
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!validateForm()) {
            return
        }

        try {
            setLoading(true)
            const submitData = {
                fullName: formData.fullName.trim(),
                email: formData.email.trim(),
                phoneNumber: formData.phoneNumber.trim() || undefined,
                department: formData.department.trim() || undefined,
                position: formData.position.trim() || undefined,
                roles: formData.roles,
                password: customPasswordMode && formData.password.trim() ? formData.password.trim() : undefined
            }

            const response = await api.post('/api/users', submitData)

            if (response.data.success) {
                const userCreated = response.data.data.user
                const passwordAssigned = response.data.data.defaultPassword || submitData.password || defaultSystemPassword

                toast.success(`Đã tạo tài khoản cho ${userCreated.fullName}!`)

                setCreatedUserResult({
                    user: userCreated,
                    password: passwordAssigned
                })

                if (onSuccess) {
                    onSuccess(userCreated)
                }
            } else {
                toast.error(response.data.message || 'Lỗi khi tạo người dùng')
            }
        } catch (error) {
            console.error('Error creating user:', error)
            const errorMsg = error.response?.data?.message || 'Không thể tạo người dùng'
            toast.error(errorMsg)

            const validationErrors = error.response?.data?.errors
            if (Array.isArray(validationErrors)) {
                const backendErrors = {}
                validationErrors.forEach(err => {
                    if (err.path) backendErrors[err.path] = err.msg
                })
                setErrors(backendErrors)
            }
        } finally {
            setLoading(false)
        }
    }

    const handleCopyPassword = (pwd) => {
        if (!pwd) return
        navigator.clipboard.writeText(pwd)
        setCopied(true)
        toast.success('Đã sao chép mật khẩu vào clipboard!')
        setTimeout(() => setCopied(false), 2500)
    }

    const handleResetToCreateAnother = () => {
        setFormData({
            fullName: '',
            email: '',
            phoneNumber: '',
            department: '',
            position: '',
            roles: ['reporter'],
            password: ''
        })
        setErrors({})
        setCreatedUserResult(null)
        setCustomPasswordMode(false)
        setCopied(false)
    }

    if (!mounted || !isOpen) return null

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
            {/* Modal Container: mở rộng lên max-w-4xl (to hơn, thoáng hơn) */}
            <div
                className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header: Thuần 1 màu xanh da trời duy nhất #4086ca (không chuyển màu/gradient) */}
                <div className="relative bg-[#4086ca] dark:bg-[#3476b5] p-6 sm:p-7 text-white shrink-0 shadow-md">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-13 h-13 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner border border-white/25 shrink-0 p-3">
                                <UserPlus className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                                    Thêm người dùng mới
                                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-sm text-white">
                                        <Sparkles className="w-3.5 h-3.5" /> Nhanh chóng
                                    </span>
                                </h3>
                                <p className="text-xs sm:text-sm text-sky-50/90 mt-1">
                                    Tạo tài khoản và thiết lập phân quyền trực tiếp trên hệ thống
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={loading}
                            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/35 text-white flex items-center justify-center transition-all disabled:opacity-50 shrink-0"
                            title="Đóng (Esc)"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Nội dung form hoặc màn hình Thành công */}
                {createdUserResult ? (
                    /* MÀN HÌNH THÀNH CÔNG */
                    <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
                        <div className="text-center py-4">
                            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-3xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                                <CheckCircle2 className="w-10 h-10" />
                            </div>
                            <h4 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                                Tạo tài khoản thành công!
                            </h4>
                            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                                Tài khoản đã được kích hoạt và sẵn sàng sử dụng
                            </p>
                        </div>

                        {/* Card chi tiết user vừa tạo */}
                        <div className="bg-gradient-to-br from-slate-50 to-sky-50/40 dark:from-slate-800/60 dark:to-slate-800/30 rounded-2xl p-6 border border-gray-200 dark:border-white/10 space-y-4">
                            <div className="flex items-center justify-between pb-3.5 border-b border-gray-200 dark:border-white/10">
                                <div className="flex items-center space-x-3.5">
                                    <div className="w-12 h-12 rounded-xl bg-[#4086ca] text-white font-bold flex items-center justify-center text-xl shadow-sm">
                                        {createdUserResult.user.fullName?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="text-base font-bold text-gray-900 dark:text-slate-100">
                                            {createdUserResult.user.fullName}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-slate-400">
                                            {createdUserResult.user.email}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5 justify-end max-w-[280px]">
                                    {createdUserResult.user.roles?.map(r => (
                                        <span
                                            key={r}
                                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30"
                                        >
                                            {ROLE_OPTIONS.find(ro => ro.value === r)?.label || r}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Password Box */}
                            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                        <Key className="w-3.5 h-3.5" /> Mật khẩu khởi tạo:
                                    </span>
                                    <span className="text-xs text-gray-400">
                                        Yêu cầu đổi khi đăng nhập lần đầu
                                    </span>
                                </div>
                                <div className="flex items-center justify-between bg-emerald-50/70 dark:bg-emerald-500/10 px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-500/20">
                                    <code className="text-base font-mono font-bold text-emerald-700 dark:text-emerald-300">
                                        {showCreatedPassword ? createdUserResult.password : '••••••••••••'}
                                    </code>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setShowCreatedPassword(!showCreatedPassword)}
                                            className="p-1.5 text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-md hover:bg-emerald-100/60 dark:hover:bg-emerald-500/20 transition-all"
                                            title={showCreatedPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                        >
                                            {showCreatedPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyPassword(createdUserResult.password)}
                                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-all shadow-sm"
                                            title="Sao chép mật khẩu"
                                        >
                                            {copied ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5" />
                                                    <span>Đã chép</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5" />
                                                    <span>Sao chép</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Buttons sau khi tạo thành công */}
                        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleResetToCreateAnother}
                                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all flex items-center justify-center gap-2"
                            >
                                <RefreshCw className="w-4 h-4" />
                                <span>Tạo người dùng khác</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold bg-[#4086ca] hover:bg-[#3575b3] text-white rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                            >
                                <span>Xong & Về danh sách</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ) : (
                    /* FORM NHẬP THÔNG TIN TẠO USER */
                    <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1">
                            {/* KHỐI 1: THÔNG TIN CƠ BẢN */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                                    <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                                    <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                        Thông tin cơ bản
                                    </h4>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    {/* Họ và tên */}
                                    <div className="sm:col-span-1">
                                        <label className="flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-slate-300 mb-2">
                                            <span className="flex items-center gap-1.5">
                                                <User className="w-3.5 h-3.5 text-sky-500" />
                                                Họ và tên <span className="text-red-500">*</span>
                                            </span>
                                        </label>
                                        <input
                                            type="text"
                                            name="fullName"
                                            value={formData.fullName}
                                            onChange={handleInputChange}
                                            placeholder="Ví dụ: Nguyễn Văn A"
                                            className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                                errors.fullName
                                                    ? 'border-red-400 ring-2 ring-red-400/20 dark:border-red-500'
                                                    : 'border-gray-200 dark:border-white/20 focus:border-sky-500 focus:ring-sky-500/20'
                                            }`}
                                        />
                                        {errors.fullName && (
                                            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                {errors.fullName}
                                            </p>
                                        )}
                                    </div>

                                    {/* Email / Username */}
                                    <div className="sm:col-span-1">
                                        <label className="flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-slate-300 mb-2">
                                            <span className="flex items-center gap-1.5">
                                                <Mail className="w-3.5 h-3.5 text-sky-500" />
                                                Email / Tên đăng nhập <span className="text-red-500">*</span>
                                            </span>
                                        </label>
                                        <input
                                            type="text"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            placeholder="nguyenvana hoặc vana@cmcu.edu.vn"
                                            className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                                errors.email
                                                    ? 'border-red-400 ring-2 ring-red-400/20 dark:border-red-500'
                                                    : 'border-gray-200 dark:border-white/20 focus:border-sky-500 focus:ring-sky-500/20'
                                            }`}
                                        />
                                        {errors.email && (
                                            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>

                                    {/* Số điện thoại */}
                                    <div className="sm:col-span-1">
                                        <label className="flex items-center text-xs font-semibold text-gray-700 dark:text-slate-300 mb-2 gap-1.5">
                                            <Phone className="w-3.5 h-3.5 text-sky-500" />
                                            Số điện thoại
                                        </label>
                                        <input
                                            type="text"
                                            name="phoneNumber"
                                            value={formData.phoneNumber}
                                            onChange={handleInputChange}
                                            placeholder="0912345678"
                                            className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                                errors.phoneNumber
                                                    ? 'border-red-400 ring-2 ring-red-400/20 dark:border-red-500'
                                                    : 'border-gray-200 dark:border-white/20 focus:border-sky-500 focus:ring-sky-500/20'
                                            }`}
                                        />
                                        {errors.phoneNumber && (
                                            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                {errors.phoneNumber}
                                            </p>
                                        )}
                                    </div>

                                    {/* Phòng ban / Đơn vị */}
                                    <div className="sm:col-span-1">
                                        <label className="flex items-center text-xs font-semibold text-gray-700 dark:text-slate-300 mb-2 gap-1.5">
                                            <Building className="w-3.5 h-3.5 text-sky-500" />
                                            Phòng ban / Đơn vị
                                        </label>
                                        <input
                                            type="text"
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            placeholder="Khoa CNTT, Phòng Đào tạo..."
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none transition-all"
                                        />
                                    </div>

                                    {/* Chức vụ */}
                                    <div className="sm:col-span-2">
                                        <label className="flex items-center text-xs font-semibold text-gray-700 dark:text-slate-300 mb-2 gap-1.5">
                                            <Briefcase className="w-3.5 h-3.5 text-sky-500" />
                                            Chức vụ
                                        </label>
                                        <input
                                            type="text"
                                            name="position"
                                            value={formData.position}
                                            onChange={handleInputChange}
                                            placeholder="Giảng viên, Chuyên viên, Trưởng bộ môn..."
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* KHỐI 2: VAI TRÒ HỆ THỐNG */}
                            <div className="space-y-3.5">
                                <div className="flex items-center justify-between pb-2.5 border-b border-gray-100 dark:border-white/5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                                        <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                            Vai trò & Quyền hạn <span className="text-red-500">*</span>
                                        </h4>
                                    </div>
                                    <span className="text-xs text-gray-400 dark:text-slate-500">
                                        Có thể chọn nhiều vai trò
                                    </span>
                                </div>

                                {/* Grid vai trò: Hiển thị tinh gọn, không có badge màu bên phải theo yêu cầu */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {ROLE_OPTIONS.map((role) => {
                                        const isSelected = formData.roles.includes(role.value)
                                        return (
                                            <div
                                                key={role.value}
                                                onClick={() => handleRoleToggle(role.value)}
                                                className={`group relative p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 select-none ${
                                                    isSelected
                                                        ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-500/10 dark:border-sky-500 shadow-sm'
                                                        : 'border-gray-200 dark:border-white/10 hover:border-sky-300 dark:hover:border-sky-500/30 bg-white dark:bg-slate-950'
                                                }`}
                                            >
                                                {/* Checkbox màu xanh da trời */}
                                                <div
                                                    className={`w-5 h-5 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all shrink-0 ${
                                                        isSelected
                                                            ? 'border-[#4086ca] bg-[#4086ca] text-white'
                                                            : 'border-gray-300 dark:border-white/20 group-hover:border-[#4086ca]'
                                                    }`}
                                                >
                                                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                                </div>

                                                {/* Tên quyền người dùng & mô tả - Không còn icon màu bên phải */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">
                                                        {role.label}
                                                    </div>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                                                        {role.description}
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>

                                {errors.roles && (
                                    <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                        {errors.roles}
                                    </p>
                                )}
                            </div>

                            {/* KHỐI 3: MẬT KHẨU BAN ĐẦU */}
                            <div className="space-y-3">
                                <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-900/40">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3">
                                            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                                <Key className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <div className="text-xs font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                                    <span>Mật khẩu mặc định:</span>
                                                    <code className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 font-mono font-bold text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-700">
                                                        {defaultSystemPassword}
                                                    </code>
                                                </div>
                                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                                                    Hệ thống tự động thiết lập mật khẩu này. Người dùng sẽ đổi mật khẩu ở lần đăng nhập đầu tiên.
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setCustomPasswordMode(!customPasswordMode)}
                                            className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-semibold shrink-0"
                                        >
                                            {customPasswordMode ? 'Dùng mặc định' : 'Tự đặt mật khẩu'}
                                        </button>
                                    </div>

                                    {/* Khung tự đặt mật khẩu nếu mở rộng */}
                                    {customPasswordMode && (
                                        <div className="mt-3.5 pt-3.5 border-t border-sky-200 dark:border-sky-900/40 space-y-2 animate-in fade-in duration-200">
                                            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 block">
                                                Nhập mật khẩu tùy chỉnh:
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showCustomPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    placeholder="Nhập ít nhất 6 ký tự..."
                                                    className={`w-full px-4 pr-10 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-950 font-mono dark:text-slate-100 focus:outline-none focus:ring-2 ${
                                                        errors.password
                                                            ? 'border-red-400 ring-2 ring-red-400/20'
                                                            : 'border-gray-300 dark:border-white/20 focus:border-sky-500 focus:ring-sky-500/20'
                                                    }`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCustomPassword(!showCustomPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
                                                >
                                                    {showCustomPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                            {errors.password && (
                                                <p className="text-xs text-red-500 flex items-center gap-1">
                                                    <AlertCircle className="w-3.5 h-3.5" />
                                                    {errors.password}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer: Nút tạo màu xanh da trời */}
                        <div className="p-4 sm:p-6 bg-gray-50/80 dark:bg-slate-900/80 border-t border-gray-100 dark:border-white/10 flex items-center justify-end gap-3.5 shrink-0">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={loading}
                                className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-gray-300 dark:border-white/20 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-7 py-2.5 text-sm font-semibold text-white bg-[#4086ca] hover:bg-[#3575b3] active:bg-[#2a6296] rounded-xl shadow-md shadow-[#4086ca]/25 hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Đang tạo người dùng...</span>
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="w-4 h-4" />
                                        <span>Tạo người dùng</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body
    )
}
