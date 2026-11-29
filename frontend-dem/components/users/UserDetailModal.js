import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
    User, X, Mail, Phone, Building, Briefcase,
    Shield, Key, Check, Copy, Eye, AlertCircle,
    Calendar, CheckCircle2, ShieldAlert, Edit3,
    Clock, Hash, Sparkles
} from 'lucide-react'
import toast from 'react-hot-toast'

const ROLE_DEFINITIONS = {
    reporter: {
        label: 'Thành viên nhóm chuyên trách',
        description: 'Nhập minh chứng, viết và hoàn thiện báo cáo tự đánh giá',
        badgeColor: 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30'
    },
    evaluator: {
        label: 'Kiểm định viên',
        description: 'Thực hiện đánh giá, thẩm định các tiêu chí và nhận xét',
        badgeColor: 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-500/30'
    },
    manager: {
        label: 'Cán bộ quản lý',
        description: 'Quản lý, phân công nhiệm vụ và phê duyệt báo cáo',
        badgeColor: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
    },
    admin: {
        label: 'Quản trị viên',
        description: 'Toàn quyền cấu hình, quản trị người dùng và dữ liệu hệ thống',
        badgeColor: 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30'
    }
}

const STATUS_CONFIG = {
    active: {
        label: 'Hoạt động',
        color: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
    },
    suspended: {
        label: 'Bị khóa',
        color: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
    },
    inactive: {
        label: 'Không hoạt động',
        color: 'bg-slate-100 dark:bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-500/30'
    },
    pending: {
        label: 'Chờ xác nhận',
        color: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
    }
}

export default function UserDetailModal({ isOpen, user, onClose, onEdit }) {
    const [mounted, setMounted] = useState(false)
    const [copiedId, setCopiedId] = useState(false)
    const [copiedEmail, setCopiedEmail] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])

    const handleCopy = (text, type) => {
        if (!text) return
        navigator.clipboard.writeText(text)
        if (type === 'id') {
            setCopiedId(true)
            setTimeout(() => setCopiedId(false), 2000)
            toast.success('Đã sao chép ID người dùng')
        } else {
            setCopiedEmail(true)
            setTimeout(() => setCopiedEmail(false), 2000)
            toast.success('Đã sao chép Email')
        }
    }

    if (!mounted || !isOpen || !user) return null

    const userStatus = user.isLockedByAdmin ? 'suspended' : (user.status || 'active')
    const statusInfo = STATUS_CONFIG[userStatus] || STATUS_CONFIG.active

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

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
            {/* Modal Container: thiết kế chuẩn #4086ca giống CreateUserModal */}
            <div
                className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header: Thuần 1 màu xanh da trời duy nhất #4086ca */}
                <div className="relative bg-[#4086ca] dark:bg-[#3476b5] p-6 sm:p-7 text-white shrink-0 shadow-md">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-13 h-13 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner border border-white/25 shrink-0 p-3">
                                <User className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                                    Thông tin người dùng
                                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-sm text-white">
                                        Chi tiết hồ sơ
                                    </span>
                                </h3>
                                <p className="text-xs sm:text-sm text-sky-50/90 mt-1">
                                    Xem đầy đủ thông tin tài khoản, chức vụ và phân quyền trên hệ thống
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/35 text-white flex items-center justify-center transition-all shrink-0"
                            title="Đóng (Esc)"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Nội dung chi tiết */}
                <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1">
                    {/* HERO PROFILE CARD */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-sky-50/30 dark:from-slate-800/60 dark:to-slate-800/20 border border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                        {/* Avatar */}
                        <div className="w-20 h-20 rounded-2xl bg-[#4086ca] dark:bg-[#3476b5] text-white flex items-center justify-center font-bold text-3xl shadow-md shrink-0 overflow-hidden">
                            {user.avatar ? (
                                <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
                            ) : (
                                user.fullName?.charAt(0).toUpperCase() || 'U'
                            )}
                        </div>

                        {/* Tên & chức danh */}
                        <div className="flex-1 text-center sm:text-left space-y-1.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <h4 className="text-xl font-bold text-gray-900 dark:text-slate-100">
                                    {user.fullName || 'Chưa cập nhật'}
                                </h4>
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border self-center sm:self-auto ${statusInfo.color}`}>
                                    {statusInfo.label}
                                </span>
                            </div>

                            <p className="text-sm text-gray-500 dark:text-slate-400 flex items-center justify-center sm:justify-start gap-1.5 font-medium">
                                <Briefcase className="w-4 h-4 text-sky-500 shrink-0" />
                                <span>{user.position || 'Chưa cập nhật chức vụ'}</span>
                                {user.department && (
                                    <>
                                        <span className="text-gray-300 dark:text-slate-600">•</span>
                                        <span className="text-gray-700 dark:text-slate-300 font-semibold">{user.department}</span>
                                    </>
                                )}
                            </p>

                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-xs text-gray-500 dark:text-slate-400">
                                <span className="flex items-center gap-1 font-mono">
                                    <Mail className="w-3.5 h-3.5 text-sky-500" />
                                    {user.email}
                                </span>
                                {user.phoneNumber && (
                                    <>
                                        <span className="text-gray-300 dark:text-slate-600">•</span>
                                        <span className="flex items-center gap-1 font-mono">
                                            <Phone className="w-3.5 h-3.5 text-sky-500" />
                                            {user.phoneNumber}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* KHỐI 1: THÔNG TIN CƠ BẢN & LIÊN HỆ */}
                    <div className="space-y-3.5">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                            <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                Thông tin liên hệ & Công tác
                            </h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Email */}
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-gray-200 dark:border-white/10 space-y-1">
                                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1.5 font-medium">
                                        <Mail className="w-3.5 h-3.5 text-sky-500" /> Email / Tên đăng nhập
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(user.email, 'email')}
                                        className="text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                                        title="Sao chép"
                                    >
                                        {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 break-all font-mono">
                                    {user.email}
                                </div>
                            </div>

                            {/* Số điện thoại */}
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-gray-200 dark:border-white/10 space-y-1">
                                <div className="text-xs text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-sky-500" /> Số điện thoại
                                </div>
                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 font-mono">
                                    {user.phoneNumber || 'Chưa cập nhật'}
                                </div>
                            </div>

                            {/* Phòng ban */}
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-gray-200 dark:border-white/10 space-y-1">
                                <div className="text-xs text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                                    <Building className="w-3.5 h-3.5 text-sky-500" /> Phòng ban / Đơn vị
                                </div>
                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                                    {user.department || 'Chưa cập nhật'}
                                </div>
                            </div>

                            {/* Chức vụ */}
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-gray-200 dark:border-white/10 space-y-1">
                                <div className="text-xs text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                                    <Briefcase className="w-3.5 h-3.5 text-sky-500" /> Chức vụ
                                </div>
                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                                    {user.position || 'Chưa cập nhật'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* KHỐI 2: VAI TRÒ & PHÂN QUYỀN HỆ THỐNG */}
                    <div className="space-y-3.5">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                            <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                Vai trò & Quyền hạn hệ thống
                            </h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {userRoles.map((roleKey) => {
                                const roleDef = ROLE_DEFINITIONS[roleKey] || {
                                    label: roleKey,
                                    description: 'Vai trò trong hệ thống',
                                    badgeColor: 'bg-gray-100 text-gray-700'
                                }
                                return (
                                    <div
                                        key={roleKey}
                                        className="p-4 rounded-2xl border-2 border-sky-400/80 bg-sky-50/50 dark:bg-sky-500/5 dark:border-sky-500/30 flex items-start gap-3.5"
                                    >
                                        <div className="w-5 h-5 rounded-lg bg-[#4086ca] text-white flex items-center justify-center shrink-0 mt-0.5">
                                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">
                                                {roleDef.label}
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                                                {roleDef.description}
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* KHỐI 3: THÔNG TIN HỆ THỐNG */}
                    <div className="space-y-3.5">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                            <div className="w-2 h-4 bg-[#4086ca] rounded-full" />
                            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                                Thông tin hệ thống
                            </h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                            {/* Mã định danh ID */}
                            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 space-y-1">
                                <div className="flex items-center justify-between text-gray-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1 font-medium">
                                        <Hash className="w-3.5 h-3.5" /> ID người dùng
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(user._id, 'id')}
                                        className="text-gray-400 hover:text-sky-600 transition-colors"
                                        title="Sao chép ID"
                                    >
                                        {copiedId ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                    </button>
                                </div>
                                <div className="font-mono text-gray-900 dark:text-slate-100 truncate font-semibold">
                                    {user._id}
                                </div>
                            </div>

                            {/* Ngày tạo */}
                            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 space-y-1">
                                <div className="text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" /> Ngày tạo tài khoản
                                </div>
                                <div className="font-semibold text-gray-900 dark:text-slate-100">
                                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
                                        year: 'numeric',
                                        month: '2-digit',
                                        day: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    }) : 'N/A'}
                                </div>
                            </div>

                            {/* Lần đăng nhập cuối */}
                            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 space-y-1">
                                <div className="text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" /> Cập nhật lần cuối
                                </div>
                                <div className="font-semibold text-gray-900 dark:text-slate-100">
                                    {user.updatedAt ? new Date(user.updatedAt).toLocaleDateString('vi-VN', {
                                        year: 'numeric',
                                        month: '2-digit',
                                        day: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    }) : 'N/A'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 sm:p-6 bg-gray-50/80 dark:bg-slate-900/80 border-t border-gray-100 dark:border-white/10 flex items-center justify-end gap-3.5 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-gray-300 dark:border-white/20 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                    >
                        Đóng
                    </button>
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => {
                                onClose()
                                onEdit(user)
                            }}
                            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#4086ca] hover:bg-[#3575b3] active:bg-[#2a6296] rounded-xl shadow-md shadow-[#4086ca]/25 hover:shadow-lg transition-all flex items-center gap-2"
                        >
                            <Edit3 className="w-4 h-4" />
                            <span>Chỉnh sửa người dùng</span>
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    )
}
