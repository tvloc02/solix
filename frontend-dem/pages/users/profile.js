import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import axios from 'axios'
import { useRouter } from 'next/router'
import toast from 'react-hot-toast'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { usersMethods } from '../../services/apiMethods'
import { useAuth } from '../../contexts/AuthContext'
import {
    User, Mail, Phone, Edit, Save, X, Lock,
    Shield, Briefcase, Camera, Calendar, BarChart3, Award,
    Eye, EyeOff, AlertCircle, CheckCircle, Lightbulb
} from 'lucide-react'

// Component thẻ thông tin cá nhân chuẩn
const InfoItem = ({
    icon: Icon,
    label,
    value,
    isEditing,
    editComponent,
    isReadOnly,
    customContent
}) => {
    return (
        <div className="group relative w-full flex-1 min-h-[96px] sm:min-h-[104px] bg-white dark:bg-slate-900 border border-gray-100 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-sky-300 dark:hover:border-sky-500/40 hover:shadow-md transition-all duration-200 flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400 border border-sky-100 dark:border-sky-500/20 flex-shrink-0 group-hover:scale-105 transition-transform">
                <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wider mb-1">{label}</p>
                {isEditing && editComponent ? (
                    <div className="mt-1 w-full">{editComponent}</div>
                ) : customContent ? (
                    <div className="mt-1 flex items-center">
                        {customContent}
                    </div>
                ) : (
                    <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-slate-100 truncate" title={value}>
                        {value || 'Chưa cập nhật'}
                    </p>
                )}
            </div>
            {isReadOnly && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 flex-shrink-0 border border-slate-200 dark:border-slate-700">
                    Chỉ xem
                </span>
            )}
        </div>
    )
}

export default function UserProfile() {
    const router = useRouter()
    const { user: authUser, setUser: setAuthUser } = useAuth()

    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [mounted, setMounted] = useState(false)
    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const [isChangingPassword, setIsChangingPassword] = useState(false)
    const [showOldPassword, setShowOldPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const breadcrumbItems = [
        { name: 'Thông tin cá nhân' }
    ]

    const [profileForm, setProfileForm] = useState({
        fullName: '',
        phoneNumber: '',
        position: '',
        avatar: '',
        notificationSettings: {
            email: true,
            inApp: true,
            assignment: true,
            evaluation: true,
            deadline: true
        }
    })

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })

    const [errors, setErrors] = useState({})
    const avatarInputRef = useRef(null)

    useEffect(() => {
        setMounted(true)
        if (authUser) {
            setUser(authUser)
            setProfileForm(prev => ({
                ...prev,
                fullName: authUser.fullName || prev.fullName,
                phoneNumber: authUser.phoneNumber || prev.phoneNumber,
                position: authUser.position || prev.position,
                avatar: authUser.avatar || prev.avatar,
                notificationSettings: authUser.notificationSettings || prev.notificationSettings
            }))
        }
        fetchUserProfile()
    }, [])

    const fetchUserProfile = async () => {
        try {
            setLoading(true)
            const response = await usersMethods.getProfile()
            const result = response.data

            if (result.success && result.data) {
                const data = result.data
                setUser(prev => ({ ...(prev || {}), ...data }))
                if (typeof setAuthUser === 'function') {
                    setAuthUser(prev => ({ ...(prev || {}), ...data }))
                }
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem('user', JSON.stringify({ ...(authUser || {}), ...data }))
                    } catch (storageError) {
                        console.error('Failed to update cached user:', storageError)
                    }
                }
                setProfileForm(prev => ({
                    ...prev,
                    fullName: data.fullName || prev.fullName,
                    phoneNumber: data.phoneNumber || prev.phoneNumber,
                    position: data.position || prev.position,
                    avatar: data.avatar || prev.avatar,
                    notificationSettings: data.notificationSettings || prev.notificationSettings
                }))
            }
        } catch (error) {
            console.error('Error fetching profile:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleProfileUpdate = async () => {
        try {
            setErrors({})

            const cleanPayload = {
                ...profileForm,
                fullName: profileForm.fullName ? profileForm.fullName.trim() : undefined,
                phoneNumber: profileForm.phoneNumber ? profileForm.phoneNumber.trim() : '',
                position: profileForm.position ? profileForm.position.trim() : ''
            }

            const response = await usersMethods.updateProfile(cleanPayload)
            const result = response.data

            if (result.success) {
                const updatedUser = result.data
                setUser(updatedUser)
                if (typeof setAuthUser === 'function') {
                    setAuthUser(prev => ({ ...(prev || {}), ...updatedUser }))
                }
                setIsEditingProfile(false)

                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem('user', JSON.stringify(updatedUser))
                    } catch (storageError) {
                        console.error('Failed to update cached user:', storageError)
                    }
                }

                toast.success('Cập nhật thông tin thành công!')
            } else {
                setErrors({ profile: result.message || 'Có lỗi xảy ra' })
                toast.error(result.message || 'Có lỗi xảy ra')
            }
        } catch (error) {
            console.error('Update profile error:', error)
            const errData = error.response?.data
            const msg = errData?.errors?.length
                ? errData.errors.map(e => e.message).join(', ')
                : (errData?.message || 'Lỗi kết nối server')
            setErrors({ profile: msg })
            toast.error(msg)
        }
    }

    const handleCancelEdit = () => {
        setIsEditingProfile(false)
        setProfileForm({
            fullName: user?.fullName || '',
            phoneNumber: user?.phoneNumber || '',
            position: user?.position || '',
            avatar: user?.avatar || '',
            notificationSettings: user?.notificationSettings || {}
        })
        setErrors({})
    }

    const handlePasswordChange = async () => {
        try {
            setErrors({})

            if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                setErrors({ password: 'Mật khẩu xác nhận không khớp' })
                toast.error('Mật khẩu xác nhận không khớp')
                return
            }

            if (passwordForm.newPassword.length < 6) {
                setErrors({ password: 'Mật khẩu mới phải có ít nhất 6 ký tự' })
                toast.error('Mật khẩu mới phải có ít nhất 6 ký tự')
                return
            }

            const token = localStorage.getItem('token')
            const response = await fetch('/api/authC/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword
                })
            })

            const result = await response.json()

            if (response.ok && result.success) {
                setIsChangingPassword(false)
                setPasswordForm({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                })
                toast.success('Đổi mật khẩu thành công!')
            } else {
                setErrors({ password: result.message || 'Có lỗi xảy ra' })
                toast.error(result.message || 'Có lỗi xảy ra')
            }
        } catch (error) {
            setErrors({ password: 'Lỗi kết nối server' })
            toast.error('Lỗi kết nối server')
        }
    }

    const handleAvatarChange = (e) => {
        const file = e.target.files && e.target.files[0]
        if (!file) return

        const reader = new FileReader()
        reader.onloadend = () => {
            setProfileForm(prev => ({
                ...prev,
                avatar: reader.result || ''
            }))
        }
        reader.readAsDataURL(file)
    }

    const handleAvatarClick = () => {
        if (isEditingProfile && avatarInputRef.current) {
            avatarInputRef.current.click()
        }
    }

    const getRoleBadge = (role) => {
        const roleConfig = {
            admin: { bg: 'bg-red-100 dark:bg-red-500/10', text: 'text-red-800 dark:text-red-400', border: 'border-red-200 dark:border-red-500/20', label: 'Quản trị viên' },
            manager: { bg: 'bg-indigo-100 dark:bg-indigo-500/10', text: 'text-indigo-800 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-500/20', label: 'Cán bộ quản lý' },
            reporter: { bg: 'bg-orange-100 dark:bg-orange-500/10', text: 'text-orange-800 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-500/20', label: 'Thành viên nhóm chuyên trách' },
            evaluator: { bg: 'bg-sky-100 dark:bg-sky-500/10', text: 'text-sky-800 dark:text-sky-400', border: 'border-sky-200 dark:border-sky-500/20', label: 'Kiểm định viên' }
        }
        const config = roleConfig[role] || roleConfig.evaluator
        return (
            <span key={role} className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} border ${config.border} shadow-xs`}>
                {config.label}
            </span>
        )
    }

    const getStatusBadge = (status) => {
        const statusConfig = {
            active: { bg: 'bg-green-100 dark:bg-green-500/10', text: 'text-green-800 dark:text-green-400', border: 'border-green-200 dark:border-green-500/20', label: 'Đang hoạt động' },
            inactive: { bg: 'bg-gray-100 dark:bg-gray-500/10', text: 'text-gray-800 dark:text-gray-400', border: 'border-gray-200 dark:border-gray-500/20', label: 'Không hoạt động' },
            suspended: { bg: 'bg-red-100 dark:bg-red-500/10', text: 'text-red-800 dark:text-red-400', border: 'border-red-200 dark:border-red-500/20', label: 'Tạm ngưng' },
            pending: { bg: 'bg-yellow-100 dark:bg-yellow-500/10', text: 'text-yellow-800 dark:text-yellow-400', border: 'border-yellow-200 dark:border-yellow-500/20', label: 'Chờ xử lý' }
        }
        const config = statusConfig[status] || statusConfig.active
        return (
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} border ${config.border} shadow-xs`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5"></span>
                {config.label}
            </span>
        )
    }

    const formatDate = (dateString) => {
        if (!dateString) return 'Chưa có thông tin'
        return new Date(dateString).toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    if (loading) {
        return (
            <Layout title="Thông tin cá nhân" breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loading size="md" message="Đang tải thông tin cá nhân" />
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6 relative">
                {/* Header trang với PageHeader: các nút thao tác nằm ở góc phải, không có Trợ lý AI */}
                <PageHeader
                    title="Thông tin cá nhân"
                    icon={User}
                    hideAiAssistant={true}
                    actions={
                        isEditingProfile ? (
                            <>
                                <PageHeaderButton
                                    variant="secondary"
                                    icon={X}
                                    label="Hủy bỏ"
                                    onClick={handleCancelEdit}
                                />
                                <PageHeaderButton
                                    variant="primary"
                                    icon={Save}
                                    label="Lưu thay đổi"
                                    onClick={handleProfileUpdate}
                                />
                            </>
                        ) : (
                            <>
                                <PageHeaderButton
                                    variant="secondary"
                                    icon={Lock}
                                    label="Đổi mật khẩu"
                                    onClick={() => setIsChangingPassword(true)}
                                />
                                <PageHeaderButton
                                    variant="primary"
                                    icon={Edit}
                                    label="Chỉnh sửa hồ sơ"
                                    onClick={() => setIsEditingProfile(true)}
                                />
                            </>
                        )
                    }
                />

                {/* Form thông tin cá nhân bao quanh 3 cột */}
                <form autoComplete="off" onSubmit={(e) => e.preventDefault()} className="contents">
                    <input type="text" name="prevent_autofill" style={{ display: 'none' }} tabIndex="-1" />
                    <input type="password" name="prevent_autofill_pwd" style={{ display: 'none' }} tabIndex="-1" />

                    {/* Bố cục 3 CỘT: Cột trái (3 thông tin), Cột giữa (Chỉ hình tròn avatar), Cột phải (3 thông tin) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

                        {/* CỘT 1 (BÊN TRÁI): 3 mục thông tin, chiều cao khớp với avatar */}
                        <div className="lg:col-span-4 flex flex-col justify-between gap-4 h-full">
                            {/* 1. Họ và tên */}
                            <InfoItem
                                icon={User}
                                label="Họ và tên"
                                value={user?.fullName || profileForm.fullName}
                                isEditing={isEditingProfile}
                                editComponent={
                                    <input
                                        type="text"
                                        name="fullName-profile-field"
                                        autoComplete="new-password"
                                        value={profileForm.fullName}
                                        onChange={(e) => setProfileForm(prev => ({ ...prev, fullName: e.target.value }))}
                                        className="w-full px-3.5 py-2 border border-gray-200 dark:border-white/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-sm transition-all bg-white dark:bg-slate-950 dark:text-slate-100 text-left"
                                        placeholder="Nhập họ tên"
                                    />
                                }
                            />

                            {/* 2. Email tài khoản */}
                            <InfoItem
                                icon={Mail}
                                label="Email tài khoản"
                                value={user?.email}
                                isEditing={false}
                                isReadOnly={true}
                            />

                            {/* 3. Số điện thoại */}
                            <InfoItem
                                icon={Phone}
                                label="Số điện thoại"
                                value={user?.phoneNumber || profileForm.phoneNumber}
                                isEditing={isEditingProfile}
                                editComponent={
                                    <input
                                        type="tel"
                                        name="phone-profile-field"
                                        autoComplete="new-password"
                                        value={profileForm.phoneNumber}
                                        onChange={(e) => setProfileForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
                                        className="w-full px-3.5 py-2 border border-gray-200 dark:border-white/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-sm transition-all bg-white dark:bg-slate-950 dark:text-slate-100 text-left"
                                        placeholder="Nhập số điện thoại"
                                    />
                                }
                            />
                        </div>

                        {/* CỘT 2 (Ở GIỮA): Chỉ cần hình tròn avatar thôi */}
                        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/10 p-6 sm:p-8 flex items-center justify-center text-center h-full min-h-[340px]">
                            <div className="relative flex items-center justify-center">
                                <button
                                    type="button"
                                    onClick={handleAvatarClick}
                                    className={`relative w-64 h-64 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-full flex items-center justify-center ring-8 ring-sky-100 dark:ring-sky-500/20 overflow-hidden group transition-all duration-300 shadow-xl ${isEditingProfile ? 'cursor-pointer hover:scale-105 ring-sky-300' : 'cursor-default'}`}
                                    title={isEditingProfile ? 'Bấm để đổi ảnh đại diện' : 'Ảnh đại diện'}
                                >
                                    {profileForm.avatar ? (
                                        <img src={profileForm.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-sky-500 to-sky-600 flex items-center justify-center">
                                            <span className="text-8xl sm:text-9xl font-extrabold text-white drop-shadow-sm select-none">
                                                {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Overlay Camera khi đang chỉnh sửa */}
                                    {isEditingProfile && (
                                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Camera className="w-12 h-12 mb-2" />
                                            <span className="text-sm font-semibold">Đổi ảnh đại diện</span>
                                        </div>
                                    )}
                                </button>

                                {isEditingProfile && (
                                    <button
                                        type="button"
                                        onClick={handleAvatarClick}
                                        className="absolute bottom-2 right-2 p-3 bg-sky-500 hover:bg-sky-600 text-white rounded-full shadow-lg transition-colors cursor-pointer"
                                        title="Tải ảnh lên"
                                    >
                                        <Camera className="w-6 h-6" />
                                    </button>
                                )}

                                <input
                                    type="file"
                                    ref={avatarInputRef}
                                    accept="image/*"
                                    onChange={handleAvatarChange}
                                    className="hidden"
                                />
                            </div>
                        </div>

                        {/* CỘT 3 (BÊN PHẢI): 3 mục thông tin */}
                        <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                            {/* 4. Chức vụ công tác */}
                            <InfoItem
                                icon={Briefcase}
                                label="Chức vụ công tác"
                                value={user?.position || profileForm.position}
                                isEditing={isEditingProfile}
                                editComponent={
                                    <input
                                        type="text"
                                        name="position-profile-field"
                                        autoComplete="new-password"
                                        value={profileForm.position}
                                        onChange={(e) => setProfileForm(prev => ({ ...prev, position: e.target.value }))}
                                        className="w-full px-3.5 py-2 border border-gray-200 dark:border-white/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-sm transition-all bg-white dark:bg-slate-950 dark:text-slate-100 text-left"
                                        placeholder="Nhập chức vụ"
                                    />
                                }
                            />

                            {/* 5. Trạng thái tài khoản */}
                            <InfoItem
                                icon={CheckCircle}
                                label="Trạng thái tài khoản"
                                customContent={getStatusBadge(user?.status)}
                                isEditing={false}
                                isReadOnly={true}
                            />

                            {/* 6. Vai trò hệ thống */}
                            <InfoItem
                                icon={Shield}
                                label="Vai trò hệ thống"
                                customContent={
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {Array.isArray(user?.roles) && user.roles.length > 0 ? (
                                            user.roles.map(r => getRoleBadge(r))
                                        ) : (
                                            <span className="text-sm font-semibold text-gray-900 dark:text-slate-100">N/A</span>
                                        )}
                                    </div>
                                }
                                isEditing={false}
                                isReadOnly={true}
                            />
                        </div>

                    </div>
                </form>

                {/* Phần lịch sử đăng nhập dàn đều 3 cột bên dưới */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/10 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Shield className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                            <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">Lịch sử đăng nhập</h3>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Bảo mật tài khoản</span>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="py-4 px-4 bg-sky-50/70 dark:bg-sky-500/10 rounded-xl border border-sky-100 dark:border-sky-500/20 flex items-center gap-3.5">
                            <div className="p-2.5 rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                                <Calendar className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs text-sky-700 dark:text-sky-400 font-bold uppercase tracking-wider mb-0.5">
                                    Đăng nhập cuối
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                    {formatDate(user?.lastLogin)}
                                </p>
                            </div>
                        </div>
                        <div className="py-4 px-4 bg-sky-50/70 dark:bg-sky-500/10 rounded-xl border border-sky-100 dark:border-sky-500/20 flex items-center gap-3.5">
                            <div className="p-2.5 rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                                <BarChart3 className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs text-sky-700 dark:text-sky-400 font-bold uppercase tracking-wider mb-0.5">
                                    Số lần đăng nhập
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                    {user?.loginCount || 0} lần
                                </p>
                            </div>
                        </div>
                        <div className="py-4 px-4 bg-sky-50/70 dark:bg-sky-500/10 rounded-xl border border-sky-100 dark:border-sky-500/20 flex items-center gap-3.5">
                            <div className="p-2.5 rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                                <Award className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs text-sky-700 dark:text-sky-400 font-bold uppercase tracking-wider mb-0.5">
                                    Ngày tham gia
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                                    {formatDate(user?.createdAt)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Popup Modal Đổi mật khẩu tài khoản - Dùng createPortal gắn trực tiếp vào body để phủ kín cả header */}
                {mounted && typeof document !== 'undefined' && isChangingPassword &&
                    createPortal(
                        <div
                            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-200"
                            onClick={() => {
                                setIsChangingPassword(false)
                                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
                                setErrors({})
                            }}
                        >
                            <div
                                className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/20 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between bg-sky-50/50 dark:bg-sky-500/10">
                                    <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                        <Lock className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                                        Đổi mật khẩu tài khoản
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsChangingPassword(false)
                                            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
                                            setErrors({})
                                        }}
                                        className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                                        title="Đóng"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault()
                                        handlePasswordChange()
                                    }}
                                    className="p-6 space-y-4"
                                >
                                    <input type="text" name="dummy_user" style={{ display: 'none' }} tabIndex="-1" />
                                    <input type="password" name="dummy_pwd" style={{ display: 'none' }} tabIndex="-1" />

                                    {[
                                        { label: 'Mật khẩu hiện tại', state: passwordForm.currentPassword, key: 'currentPassword', show: showOldPassword, setShow: setShowOldPassword },
                                        { label: 'Mật khẩu mới (tối thiểu 6 ký tự)', state: passwordForm.newPassword, key: 'newPassword', show: showNewPassword, setShow: setShowNewPassword },
                                        { label: 'Xác nhận mật khẩu mới', state: passwordForm.confirmPassword, key: 'confirmPassword', show: showConfirmPassword, setShow: setShowConfirmPassword }
                                    ].map((field, idx) => (
                                        <div key={idx}>
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                                {field.label}
                                            </label>
                                            <div className="relative group">
                                                <input
                                                    type={field.show ? "text" : "password"}
                                                    name={`pwd-field-${field.key}`}
                                                    autoComplete="new-password"
                                                    value={field.state}
                                                    onChange={(e) => setPasswordForm({...passwordForm, [field.key]: e.target.value})}
                                                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-white/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-all bg-gray-50 dark:bg-slate-950 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-950 text-sm"
                                                    placeholder="••••••••"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => field.setShow(!field.show)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors p-1"
                                                >
                                                    {field.show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    {errors.password && (
                                        <div className="text-red-600 dark:text-red-400 text-sm flex items-center bg-red-50 dark:bg-red-500/10 p-3 rounded-xl border border-red-100 dark:border-red-500/20">
                                            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                                            {errors.password}
                                        </div>
                                    )}

                                    <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-white/10">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsChangingPassword(false)
                                                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
                                                setErrors({})
                                            }}
                                            className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors font-medium text-sm flex items-center justify-center gap-1.5"
                                        >
                                            <X size={16} />
                                            <span>Hủy bỏ</span>
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-[2] bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-xl transition-colors font-semibold shadow-sm flex items-center justify-center gap-2 text-sm"
                                        >
                                            <Save size={16} />
                                            <span>Xác nhận đổi</span>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>,
                        document.body
                    )
                }
            </div>
        </Layout>
    )
}