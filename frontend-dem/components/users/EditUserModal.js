import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
    Edit3, X, User, Mail, Phone, Building, Briefcase,
    Shield, Key, Check, Eye, EyeOff, AlertCircle,
    Loader2, CheckCircle2, Lock, UserCheck, ShieldAlert,
    Clock, Save
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'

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

const STATUS_OPTIONS = [
    {
        value: 'active',
        label: 'Hoạt động',
        color: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    },
    {
        value: 'suspended',
        label: 'Bị khóa',
        color: 'border-rose-500 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
    },
    {
        value: 'inactive',
        label: 'Không hoạt động',
        color: 'border-slate-400 bg-slate-50 dark:bg-slate-500/10 text-slate-700 dark:text-slate-300'
    },
    {
        value: 'pending',
        label: 'Chờ xác nhận',
        color: 'border-amber-500 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'
    }
]

export default function EditUserModal({ isOpen, user, onClose, onSuccess }) {
    const [mounted, setMounted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [changePasswordMode, setChangePasswordMode] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phoneNumber: '',
        department: '',
        position: '',
        roles: ['reporter'],
        status: 'active',
        password: ''
    })

    const [errors, setErrors] = useState({})

    useEffect(() => {
        setMounted(true)
    }, [])

    // Điền dữ liệu user vào form khi mở modal
    useEffect(() => {
        if (isOpen && user) {
            const validRoles = ['admin', 'manager', 'reporter', 'evaluator']
            let userRoles = Array.isArray(user.roles) && user.roles.length > 0
                ? user.roles
                : (user.role ? [user.role] : ['reporter'])

            userRoles = userRoles.map(r => {
                if (r === 'expert') return 'evaluator'
                if (r === 'advisor') return 'reporter'
                return r
            }).filter(r => validRoles.includes(r))

            if (userRoles.length === 0) userRoles = ['reporter']

            setFormData({
                fullName: user.fullName || '',
                email: user.email || '',
                phoneNumber: user.phoneNumber || '',
                department: user.department || '',
                position: user.position || '',
                roles: userRoles,
                status: user.isLockedByAdmin ? 'suspended' : (user.status || 'active'),
                password: ''
            })
            setErrors({})
            setChangePasswordMode(false)
            setShowPassword(false)
        }
    }, [isOpen, user])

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
            const exists = prev.roles.includes(roleValue)
            let newRoles
            if (exists) {
                newRoles = prev.roles.filter(r => r !== roleValue)
            } else {
                newRoles = [...prev.roles, roleValue]
            }
            return { ...prev, roles: newRoles }
        })
        if (errors.roles) {
            setErrors(prev => ({ ...prev, roles: '' }))
        }
    }

    const handleStatusSelect = (statusValue) => {
        setFormData(prev => ({ ...prev, status: statusValue }))
    }

    const validateForm = () => {
        const newErrors = {}

        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Họ và tên là bắt buộc'
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email hoặc Tên đăng nhập là bắt buộc'
        } else {
            const emailInput = formData.email.trim()
            const fullEmailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
            const usernameRegex = /^[a-zA-Z0-9._-]+$/

            if (!fullEmailRegex.test(emailInput) && !usernameRegex.test(emailInput)) {
                newErrors.email = 'Email / Tên đăng nhập không hợp lệ (ví dụ: user@cmcu.edu.vn hoặc nguyenvana)'
            }
        }

        if (formData.phoneNumber && !/^[0-9]{10,11}$/.test(formData.phoneNumber.trim())) {
            newErrors.phoneNumber = 'Số điện thoại phải gồm 10 hoặc 11 chữ số'
        }

        if (!formData.roles || formData.roles.length === 0) {
            newErrors.roles = 'Vui lòng chọn ít nhất một vai trò'
        }

        if (changePasswordMode && formData.password) {
            if (formData.password.length < 6) {
                newErrors.password = 'Mật khẩu mới phải có ít nhất 6 ký tự'
            }
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!validateForm()) {
            toast.error('Vui lòng kiểm tra lại thông tin biểu mẫu')
            return
        }

        if (!user?._id) {
            toast.error('Không tìm thấy ID người dùng cần cập nhật')
            return
        }

        try {
            setLoading(true)

            const updateData = {
                fullName: formData.fullName.trim(),
                email: formData.email.trim(),
                phoneNumber: formData.phoneNumber.trim(),
                department: formData.department.trim(),
                position: formData.position.trim(),
                roles: formData.roles,
                status: formData.status
            }

            if (changePasswordMode && formData.password.trim()) {
                updateData.password = formData.password.trim()
            }

            const response = await api.put(`/api/users/${user._id}`, updateData)

            if (response.data.success) {
                toast.success('Cập nhật thông tin người dùng thành công!')
                if (onSuccess) {
                    onSuccess(response.data.data || { ...user, ...updateData })
                }
                handleClose()
            } else {
                toast.error(response.data.message || 'Cập nhật thất bại')
            }
        } catch (error) {
            console.error('Lỗi khi cập nhật người dùng:', error)
            const msg = error.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin người dùng'
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }

    if (!mounted || !isOpen || !user) return null

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
            {/* Modal Container: phong cách chuẩn #4086ca giống CreateUserModal */}
            <div
                className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header: Thuần 1 màu xanh da trời duy nhất #4086ca */}
                <div className="relative bg-[#4086ca] dark:bg-[#3476b5] p-6 sm:p-7 text-white shrink-0 shadow-md">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-13 h-13 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner border border-white/25 shrink-0 p-3">
                                <Edit3 className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                                    Chỉnh sửa người dùng
                                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-sm text-white">
                                        ID: {user._id ? String(user._id).slice(-6) : ''}
                                    </span>
                                </h3>
                                <p className="text-xs sm:text-sm text-sky-50/90 mt-1">
                                    Cập nhật thông tin tài khoản, đơn vị công tác và thiết lập phân quyền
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

                {/* Form chỉnh sửa */}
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
                                            <div
                                                className={`w-5 h-5 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all shrink-0 ${
                                                    isSelected
                                                        ? 'border-[#4086ca] bg-[#4086ca] text-white'
                                                        : 'border-gray-300 dark:border-white/20 group-hover:border-[#4086ca]'
                                                }`}
                                            >
                                                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                            </div>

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

                        {/* KHỐI 3: TRẠNG THÁI TÀI KHOẢN */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                                <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                    Trạng thái tài khoản
                                </h4>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {STATUS_OPTIONS.map((st) => {
                                    const isSelected = formData.status === st.value
                                    return (
                                        <button
                                            key={st.value}
                                            type="button"
                                            onClick={() => handleStatusSelect(st.value)}
                                            className={`py-3 px-3 rounded-2xl border-2 text-xs font-bold transition-all text-center flex items-center justify-center gap-2 select-none ${
                                                isSelected
                                                    ? `${st.color} shadow-sm ring-2 ring-sky-500/20`
                                                    : 'border-gray-200 dark:border-white/10 text-gray-600 dark:text-slate-400 hover:border-gray-300 dark:hover:border-white/20 bg-white dark:bg-slate-950'
                                            }`}
                                        >
                                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                            <span>{st.label}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* KHỐI 4: ĐỔI MẬT KHẨU (TÙY CHỌN) */}
                        <div className="space-y-3">
                            <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-900/40">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                            <Key className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-gray-900 dark:text-slate-100">
                                                Đổi mật khẩu người dùng
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                                                Mặc định giữ nguyên mật khẩu hiện tại. Chỉ bật tùy chọn này khi cần cấp lại mật khẩu mới cho người dùng.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChangePasswordMode(!changePasswordMode)
                                            if (changePasswordMode) {
                                                setFormData(prev => ({ ...prev, password: '' }))
                                                setErrors(prev => ({ ...prev, password: '' }))
                                            }
                                        }}
                                        className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-semibold shrink-0"
                                    >
                                        {changePasswordMode ? 'Hủy đổi mật khẩu' : 'Đặt mật khẩu mới'}
                                    </button>
                                </div>

                                {changePasswordMode && (
                                    <div className="mt-3.5 pt-3.5 border-t border-sky-200 dark:border-sky-900/40 space-y-2 animate-in fade-in duration-200">
                                        <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 block">
                                            Nhập mật khẩu mới:
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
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
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                                                <AlertCircle className="w-3.5 h-3.5" />
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Modal Footer: Nút lưu màu xanh da trời #4086ca */}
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
                                    <span>Đang lưu...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    <span>Lưu thay đổi</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    )
}
