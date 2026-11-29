import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'
import { apiMethods } from '../../services/api'
import { resolveNotificationActionUrl } from '../../utils/notificationNavigation'

import {
    Bell,
    User,
    Settings,
    LogOut,
    ChevronDown,
    Menu,
    X,
    Loader2,
    AlertCircle,
    Eye,
    CheckCheck,
    Clock,
    AlertTriangle,
    Info,
    Sun,
    Moon,
    BookOpen,
    Layers,
    Check
} from 'lucide-react'

export default function Header({ onMenuClick, sidebarOpen }) {
    const { user, logout } = useAuth()
    const { state: appState, actions: appActions } = useApp()
    const router = useRouter()

    const userRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])
    const canUseSystemMode = userRoles.includes('admin') || userRoles.includes('manager')
    const hasResolvedUserRoles = userRoles.length > 0

    const userDisplayName = user?.fullName || user?.name || user?.email || 'User'
    const userRoleText = (() => {
        if (userRoles.includes('admin')) return 'Quản trị viên'
        if (userRoles.includes('manager')) return 'Cán bộ quản lý'
        if (userRoles.includes('evaluator')) return 'Kiểm định viên'
        if (userRoles.includes('expert')) return 'Chuyên gia'
        if (userRoles.includes('reporter')) return 'Thành viên nhóm chuyên trách'
        return userRoles[0] || 'Người dùng'
    })()

    const [userDropdownOpen, setUserDropdownOpen] = useState(false)
    const [programDropdownOpen, setProgramDropdownOpen] = useState(false)
    const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false)

    const [programs, setPrograms] = useState([])
    const [programsLoading, setProgramsLoading] = useState(false)

    const closeAllDropdowns = () => {
        setUserDropdownOpen(false)
        setProgramDropdownOpen(false)
        setNotificationDropdownOpen(false)
    }

    useEffect(() => {
        const fetchPrograms = async () => {
            try {
                setProgramsLoading(true)
                const res = await apiMethods.programs.getAll()
                const list = res?.data?.data?.programs || res?.data?.data || []
                setPrograms(Array.isArray(list) ? list : [])
            } catch (err) {
                console.error('Failed to load programs in Header:', err)
            } finally {
                setProgramsLoading(false)
            }
        }
        fetchPrograms()
    }, [])

    const selectedProgramId = appState?.selectedProgramId || ''
    const selectedProgram = programs.find(p => String(p._id || p.id) === String(selectedProgramId))

    // Đồng bộ khi có ?programId trên URL
    useEffect(() => {
        if (!router?.isReady) return
        const fromUrl = router.query?.programId ? String(router.query.programId) : ''
        if (fromUrl && fromUrl !== selectedProgramId) {
            appActions?.setSelectedProgramId?.(fromUrl)
        }
    }, [router?.isReady, router?.query?.programId])

    const handleSelectProgram = (program) => {
        setProgramDropdownOpen(false)
        if (!program) {
            appActions?.setSelectedProgramId?.('')
            appActions?.setSelectedProgram?.(null)
            if (
                router.pathname.includes('/standards') ||
                router.pathname.includes('/criteria') ||
                router.pathname.includes('/evidence') ||
                router.pathname.includes('/reports') ||
                router.pathname.includes('/task')
            ) {
                router.push('/dashboard')
            } else if (router.query?.programId || router.pathname === '/dashboard') {
                const { programId, ...restQuery } = router.query || {}
                router.push({
                    pathname: router.pathname,
                    query: restQuery
                })
            }
        } else {
            const programId = String(program._id || program.id)
            appActions?.setSelectedProgramId?.(programId)
            appActions?.setSelectedProgram?.(program)

            const path = router.pathname
            if (
                path.includes('/standards') ||
                path.includes('/criteria') ||
                path.includes('/evidence') ||
                path.includes('/reports') ||
                path.includes('/task') ||
                path === '/dashboard'
            ) {
                router.push({
                    pathname: path,
                    query: { ...router.query, programId }
                })
            }
        }
    }

    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [notificationsLoading, setNotificationsLoading] = useState(false)

    useEffect(() => {
        fetchNotifications()
        fetchUnreadCount()

        const interval = setInterval(() => {
            fetchUnreadCount()
        }, 30000)

        return () => clearInterval(interval)
    }, [])

    const fetchNotifications = async () => {
        try {
            setNotificationsLoading(true)
            const response = await apiMethods.notifications.getAll({
                page: 1,
                limit: 5,
                unreadOnly: false
            })

            if (response.data.success) {
                setNotifications(response.data.data.notifications)
            }
        } catch (error) {
        } finally {
            setNotificationsLoading(false)
        }
    }

    const fetchUnreadCount = async () => {
        try {
            const response = await apiMethods.notifications.getUnreadCount()
            if (response && response.data && response.data.success) {
                setUnreadCount(response.data.data.unreadCount)
            } else {
                setUnreadCount(0)
            }
        } catch (error) {
            setUnreadCount(0)
        }
    }

    const handleNotificationClick = async (notification) => {
        if (notification.isUnread) {
            try {
                await apiMethods.notifications.markAsRead(notification._id)
                fetchUnreadCount()
                fetchNotifications()
            } catch (error) {
            }
        }

        setNotificationDropdownOpen(false)

        const actionUrl = await resolveNotificationActionUrl(notification, apiMethods)
        router.push(actionUrl)
    }

    const handleMarkAsRead = async (e, notificationId) => {
        e.stopPropagation()
        try {
            await apiMethods.notifications.markAsRead(notificationId)
            fetchUnreadCount()
            fetchNotifications()
        } catch (error) {
        }
    }

    const handleMarkAllAsRead = async () => {
        try {
            await apiMethods.notifications.markAllAsRead()
            fetchUnreadCount()
            fetchNotifications()
            setNotificationDropdownOpen(false)
        } catch (error) {
        }
    }

    const getPriorityIcon = (priority) => {
        switch (priority) {
            case 'urgent':
                return <AlertCircle className="h-4 w-4 text-red-500" />
            case 'high':
                return <AlertTriangle className="h-4 w-4 text-orange-500" />
            default:
                return <Info className="h-4 w-4" style={{ color: '#3B82F6' }} />
        }
    }

    const formatNotificationTime = (date) => {
        const now = new Date()
        const notifDate = new Date(date)
        const diffInMinutes = Math.floor((now - notifDate) / 60000)

        if (diffInMinutes < 1) return 'Vừa xong'
        if (diffInMinutes < 60) return `${diffInMinutes} phút trước`

        const diffInHours = Math.floor(diffInMinutes / 60)
        if (diffInHours < 24) return `${diffInHours} giờ trước`

        const diffInDays = Math.floor(diffInHours / 24)
        if (diffInDays < 7) return `${diffInDays} ngày trước`

        return notifDate.toLocaleDateString('vi-VN')
    }

    const isSystemRoute = (path) => {
        const p = String(path || '')
        const hasProgramId = p.includes('programId=')

        // System-only areas
        if (p.startsWith('/system')) return true
        if (p.startsWith('/academic-years')) return true
        if (p.startsWith('/users')) return true
        if (p.startsWith('/ai-config')) return true

        if (!hasProgramId && p.startsWith('/evidence/evidence-management')) return true

        // Evaluation structure: only the Program management page is treated as system mode.
        // Standards/Criteria pages can be used in personal workflow when scoped by programId.
        if (p.startsWith('/evaluation-structure')) {
            if (p.startsWith('/evaluation-structure/programs')) return true
            if (!hasProgramId && (p.startsWith('/evaluation-structure/standards') || p.startsWith('/evaluation-structure/criteria'))) {
                return true
            }
            return false
        }

        // Evidence/Task/Reports are part of personal workflow, do not force system mode.
        return false
    }

    const currentMode = appState.appMode || 'personal'
    const routePathForMode = router?.asPath || router?.pathname || ''
    const routeDerivedMode = canUseSystemMode && router?.isReady && isSystemRoute(routePathForMode)
        ? 'system'
        : currentMode

    const effectiveMode = canUseSystemMode ? routeDerivedMode : 'personal'

    const getModeHomeRoute = (mode) => {
        return mode === 'system' ? '/evaluation-structure/programs' : '/dashboard'
    }

    const switchAppMode = (mode) => {
        const nextMode = mode || 'personal'

        if (nextMode === 'system' && !canUseSystemMode) {
            if (effectiveMode !== 'personal') {
                appActions.setAppMode('personal')
            }
            const target = getModeHomeRoute('personal')
            if (router.asPath !== target) {
                router.push(target)
            }
            return
        }

        appActions.setAppMode(nextMode)

        const currentPath = router?.asPath || router?.pathname || ''
        const currentIsSystem = isSystemRoute(currentPath)
        const shouldNavigate = nextMode === 'system' ? !currentIsSystem : currentIsSystem

        if (shouldNavigate) {
            const target = getModeHomeRoute(nextMode)
            if (router.asPath !== target) {
                router.push(target)
            }
        }
    }

    useEffect(() => {
        if (!hasResolvedUserRoles) return
        if (!router?.isReady) return

        const currentPath = router?.asPath || router?.pathname || ''
        const currentIsSystem = isSystemRoute(currentPath)

        if (currentIsSystem) {
            if (canUseSystemMode && currentMode !== 'system') {
                appActions.setAppMode('system')
            }
            return
        }

        if (currentMode !== 'personal') {
            appActions.setAppMode('personal')
        }
    }, [hasResolvedUserRoles, canUseSystemMode, currentMode, router.isReady, router.pathname, router.asPath])

    const handleLogout = async () => {
        await logout()
        setUserDropdownOpen(false)
    }

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.dropdown-container')) {
                closeAllDropdowns()
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const renderProgramDropdownPopup = (alignClass = 'lg:absolute lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:top-full lg:mt-2.5 lg:w-[38rem] max-w-[95vw]') => (
        <div className={`fixed left-3 right-3 top-[84px] ${alignClass} bg-[#F1F3F6] dark:bg-slate-900 rounded-[26px] p-4 shadow-2xl border border-slate-200/90 dark:border-white/40 z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150`}>
            {/* Header: Tiêu đề và tác vụ */}
            <div className="flex items-center justify-between pb-3 px-1 border-b border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-600 text-white shadow-sm flex-shrink-0">
                        <Settings className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-base font-bold text-slate-800 dark:text-slate-100">Chọn chuyên đề làm việc</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Lọc dữ liệu, cấu hình và báo cáo theo chuyên đề</p>
                    </div>
                </div>

                <div className="flex items-center space-x-2">
                    {selectedProgramId && (
                        <button
                            onClick={() => handleSelectProgram(null)}
                            className="px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-750 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors"
                        >
                            Xem tất cả
                        </button>
                    )}
                    <button
                        onClick={() => setProgramDropdownOpen(false)}
                        className="w-7 h-7 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                        title="Đóng"
                        aria-label="Đóng popup chuyên đề"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Danh sách chuyên đề dạng thẻ card bo tròn */}
            <div className="py-2.5 max-h-[calc(100vh-220px)] sm:max-h-[30rem] overflow-y-auto space-y-2 flex-1 pr-0.5">
                {/* Option 1: Tất cả chuyên đề */}
                <button
                    onClick={() => handleSelectProgram(null)}
                    className={`w-full flex items-center p-3.5 rounded-2xl text-left transition-all bg-white dark:bg-slate-800 border ${!selectedProgramId
                            ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                            : 'border-slate-200/80 dark:border-slate-700/80 hover:border-sky-300 hover:bg-slate-50 dark:hover:bg-slate-750 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                        }`}
                >
                    <div className={`p-2.5 rounded-xl mr-3 flex-shrink-0 ${!selectedProgramId ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <Layers className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                                Tất cả chuyên đề
                            </p>
                            {!selectedProgramId && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                                    Đang chọn
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                            Hiển thị toàn bộ dữ liệu hệ thống không giới hạn chuyên đề
                        </p>
                    </div>
                    {!selectedProgramId && (
                        <Check className="h-5 w-5 text-blue-600 dark:text-blue-400 ml-3 flex-shrink-0" />
                    )}
                </button>

                {/* List of specific programs */}
                {programsLoading ? (
                    <div className="flex flex-col items-center justify-center py-8">
                        <Loader2 className="h-7 w-7 animate-spin text-blue-600 mb-2" />
                        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Đang tải danh sách chuyên đề...</span>
                    </div>
                ) : programs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        Chưa có chuyên đề nào trong hệ thống
                    </div>
                ) : (
                    programs.map((program) => {
                        const isSelected = String(program._id || program.id) === String(selectedProgramId)
                        return (
                            <button
                                key={program._id || program.id}
                                onClick={() => handleSelectProgram(program)}
                                className={`w-full flex items-start sm:items-center p-3.5 rounded-2xl text-left transition-all bg-white dark:bg-slate-800 border ${isSelected
                                        ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                                        : 'border-slate-200/80 dark:border-slate-700/80 hover:border-sky-300 hover:bg-slate-50 dark:hover:bg-slate-750 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                                    }`}
                            >
                                <div className={`p-2.5 rounded-xl mr-3 flex-shrink-0 mt-0.5 sm:mt-0 ${isSelected ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                    <BookOpen className="h-5 w-5" />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                        {program.code && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                                                {program.code}
                                            </span>
                                        )}
                                        {isSelected && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300">
                                                Đang chọn
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-snug">
                                        {program.name}
                                    </p>

                                    {program.description && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-1 font-medium">
                                            {program.description}
                                        </p>
                                    )}
                                </div>
                                {isSelected && (
                                    <Check className="h-5 w-5 text-blue-600 dark:text-blue-400 ml-3 flex-shrink-0 self-center" />
                                )}
                            </button>
                        )
                    })
                )}
            </div>

            {/* Footer */}
            <div className="pt-3 px-1 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Tổng số: <strong className="text-slate-700 dark:text-slate-200">{programs.length}</strong> chuyên đề
                </span>
                <button
                    onClick={() => {
                        setProgramDropdownOpen(false)
                        router.push('/evaluation-structure/programs')
                    }}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                    Quản lý chuyên đề →
                </button>
            </div>
        </div>
    )

    return (
        <header className="fixed top-0 left-0 right-0 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/40 z-40 shadow-[0_1px_3px_rgba(0,0,0,0.03)]" style={{ height: '80px' }}>
            <div className="flex items-center justify-between px-3 sm:px-6 h-full relative">
                <div className="flex items-center space-x-2 sm:space-x-4">
                    <button
                        onClick={onMenuClick}
                        className="h-11 w-11 sm:h-12 sm:w-12 flex items-center justify-center rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 lg:hidden transition-all border border-slate-200/90 dark:border-white/40 shadow-xs hover:border-sky-400"
                        title={sidebarOpen ? 'Đóng menu' : 'Mở menu'}
                        aria-label="Menu"
                    >
                        {sidebarOpen ? <X className="h-5 w-5 sm:h-6 sm:w-6" /> : <Menu className="h-5 w-5 sm:h-6 sm:w-6" />}
                    </button>

                    <div
                        onClick={() => router.push('/dashboard')}
                        className="flex items-center gap-3 cursor-pointer select-none group"
                        title="Về bảng điều khiển"
                    >
                        <img
                            src="/images/CMC_logo_ver01.png"
                            alt="CMC University Logo"
                            className="h-10 sm:h-12 w-auto object-contain flex-shrink-0 transition-transform group-hover:scale-105 duration-200"
                        />

                        <div className="hidden sm:flex flex-col justify-center">
                            <h1
                                className="text-xl font-black group-hover:opacity-90 transition-opacity leading-none tracking-tight"
                                style={{ color: 'rgb(1, 131, 254)' }}
                            >
                                CMC University
                            </h1>
                            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 leading-none mt-1.5">
                                DEM – Hệ thống quản lý minh chứng
                            </p>
                        </div>
                    </div>
                </div>

                {/* Desktop: Tiêu đề Chuyên đề ở CHÍNH GIỮA thanh header */}
                <div className="hidden lg:flex absolute left-1/2 -translate-x-1/2 max-w-[42vw] sm:max-w-[50vw] md:max-w-[55vw] z-30 dropdown-container items-center justify-center">
                    <button
                        type="button"
                        onClick={() => {
                            setUserDropdownOpen(false)
                            setNotificationDropdownOpen(false)
                            setProgramDropdownOpen(!programDropdownOpen)
                        }}
                        className={`group flex items-center px-5 sm:px-6 h-11 sm:h-12 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 shadow-xs hover:shadow-sm cursor-pointer max-w-full ${programDropdownOpen
                                ? 'border-sky-500 ring-4 ring-sky-500/10 bg-sky-50/40 dark:bg-slate-800'
                                : 'border-slate-200/90 dark:border-white/40 hover:border-sky-400 dark:hover:border-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                            }`}
                        title={selectedProgram ? selectedProgram.name : 'Tất cả chuyên đề'}
                    >
                        <span className="text-sm sm:text-base md:text-lg font-bold text-slate-800 dark:text-slate-100 truncate tracking-tight group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                            {selectedProgram ? selectedProgram.name : 'Tất cả chuyên đề'}
                        </span>
                    </button>

                    {programDropdownOpen && renderProgramDropdownPopup('lg:absolute lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:top-full lg:mt-2.5 lg:w-[38rem] max-w-[95vw]')}
                </div>

                <div className="flex items-center space-x-2 sm:space-x-3">

                    {/* Màn hình nhỏ: Nút Cài đặt Chuyên đề nằm bên cạnh nút thông báo */}
                    <div className="lg:hidden relative dropdown-container">
                        <button
                            type="button"
                            onClick={() => {
                                setUserDropdownOpen(false)
                                setNotificationDropdownOpen(false)
                                setProgramDropdownOpen(!programDropdownOpen)
                            }}
                            className={`group relative flex items-center justify-center h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 shadow-xs hover:shadow-sm cursor-pointer ${programDropdownOpen
                                    ? 'border-sky-500 ring-4 ring-sky-500/10 bg-sky-50/40 dark:bg-slate-800'
                                    : 'border-slate-200/90 dark:border-white/40 hover:border-sky-400 dark:hover:border-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                                }`}
                            title={selectedProgram ? `Cài đặt chuyên đề: ${selectedProgram.name}` : 'Cài đặt chuyên đề (Tất cả)'}
                            aria-label="Cài đặt chuyên đề"
                        >
                            <Settings className={`h-5 w-5 text-slate-600 dark:text-slate-300 flex-shrink-0 transition-transform duration-300 ${programDropdownOpen ? 'rotate-90 text-blue-600 dark:text-blue-400' : 'group-hover:rotate-45'
                                }`} />

                            {selectedProgram && (
                                <span
                                    className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-blue-600 dark:bg-blue-400 rounded-full border-2 border-white dark:border-slate-900"
                                    title={selectedProgram.name}
                                />
                            )}
                        </button>

                        {programDropdownOpen && renderProgramDropdownPopup('fixed left-3 right-3 top-[84px] max-h-[calc(100vh-100px)]')}
                    </div>

                    {/* Nút thông báo */}
                    <div className="relative dropdown-container">
                        <div className="relative">
                            {unreadCount > 0 && (
                                <div className="absolute inset-0 bg-gradient-to-r from-red-400 to-pink-500 rounded-2xl blur-md opacity-40 animate-pulse"></div>
                            )}
                            <button
                                onClick={() => {
                                    setUserDropdownOpen(false)
                                    setProgramDropdownOpen(false)
                                    setNotificationDropdownOpen(!notificationDropdownOpen)
                                    if (!notificationDropdownOpen) {
                                        fetchNotifications()
                                    }
                                }}
                                className={`relative h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-white dark:bg-slate-900 transition-all border shadow-xs hover:shadow-sm flex items-center justify-center ${notificationDropdownOpen
                                        ? 'border-sky-500 ring-4 ring-sky-500/10 bg-sky-50/40 dark:bg-slate-800'
                                        : 'border-slate-200/90 dark:border-white/40 hover:border-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                title="Thông báo"
                                aria-label="Thông báo"
                            >
                                <Bell className="h-5 w-5 text-slate-600 dark:text-slate-300" />

                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 h-5 w-5 sm:h-5.5 sm:w-5.5 bg-rose-500 text-white text-[10px] sm:text-xs rounded-full flex items-center justify-center font-bold shadow-sm">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {notificationDropdownOpen && (
                            <div className="fixed left-3 right-3 top-[84px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-[30rem] bg-[#F1F3F6] dark:bg-slate-900 rounded-[26px] p-4 shadow-2xl border border-slate-200/90 dark:border-white/40 z-50 max-h-[calc(100vh-96px)] sm:max-h-[36rem] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                                {/* Header Thông báo */}
                                <div className="flex items-center justify-between pb-3 px-1 border-b border-slate-200/70 dark:border-slate-800">
                                    <div>
                                        <p className="text-base font-bold text-slate-800 dark:text-slate-100">Thông báo</p>
                                        {unreadCount > 0 && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{unreadCount} thông báo chưa đọc</p>
                                        )}
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        {unreadCount > 0 && (
                                            <button
                                                onClick={handleMarkAllAsRead}
                                                className="p-1.5 rounded-xl text-blue-600 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                                                title="Đánh dấu tất cả đã đọc"
                                            >
                                                <CheckCheck className="h-4 w-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => {
                                                setNotificationDropdownOpen(false)
                                                router.push('/notifications/notifications')
                                            }}
                                            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                                        >
                                            Xem tất cả →
                                        </button>
                                        <button
                                            onClick={() => setNotificationDropdownOpen(false)}
                                            className="w-7 h-7 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                                            title="Đóng"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Danh sách thông báo dạng thẻ card bo tròn */}
                                <div className="max-h-[calc(100vh-230px)] sm:max-h-[26rem] overflow-y-auto space-y-2 py-2.5 flex-1 pr-0.5">
                                    {notificationsLoading ? (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                                            <span className="ml-2 text-sm text-slate-500 dark:text-slate-400 font-medium">Đang tải...</span>
                                        </div>
                                    ) : notifications.length === 0 ? (
                                        <div className="px-4 py-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                                            <Bell className="h-10 w-10 text-slate-400 mx-auto mb-2" />
                                            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-0.5">Không có thông báo mới</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">Các thông báo mới của bạn sẽ hiển thị tại đây</p>
                                        </div>
                                    ) : (
                                        notifications.map((notification) => (
                                            <div
                                                key={notification._id}
                                                onClick={() => handleNotificationClick(notification)}
                                                className={`p-3.5 rounded-2xl bg-white dark:bg-slate-800 border transition-all cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-xs ${notification.isUnread
                                                        ? 'border-blue-400 dark:border-blue-500/60 bg-blue-50/20'
                                                        : 'border-slate-200/80 dark:border-slate-700/80 hover:border-sky-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                                                    }`}
                                            >
                                                <div className="flex items-start space-x-3">
                                                    <div className="flex-shrink-0 mt-0.5">
                                                        {getPriorityIcon(notification.priority)}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-start justify-between mb-1">
                                                            <p
                                                                className={`text-sm font-bold ${notification.isUnread ? 'text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-200'
                                                                    }`}
                                                            >
                                                                {notification.title}
                                                            </p>

                                                            {notification.isUnread && (
                                                                <div className="flex-shrink-0 ml-2 mt-1">
                                                                    <div className="h-2 w-2 rounded-full bg-blue-600"></div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <p className="text-xs mb-2 line-clamp-2 text-slate-600 dark:text-slate-400 font-medium">
                                                            {notification.message}
                                                        </p>
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center text-xs text-slate-500 dark:text-slate-400">
                                                                <Clock className="h-3 w-3 mr-1" />
                                                                {formatNotificationTime(notification.createdAt)}
                                                            </div>

                                                            {notification.isUnread && (
                                                                <button
                                                                    onClick={(e) => handleMarkAsRead(e, notification._id)}
                                                                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                                                                    title="Đánh dấu đã đọc"
                                                                >
                                                                    <Eye className="h-3 w-3" />
                                                                    <span>Đã đọc</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Nút xem tất cả dạng thẻ bo tròn */}
                                <div className="pt-2 px-1">
                                    <button
                                        onClick={() => {
                                            setNotificationDropdownOpen(false)
                                            router.push('/notifications/notifications')
                                        }}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl py-2.5 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-sky-300 dark:hover:border-sky-500 transition-all text-center text-sm font-bold text-blue-600 dark:text-blue-400 cursor-pointer"
                                    >
                                        Xem tất cả thông báo
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Nút thông tin người dùng */}
                    <div className="relative dropdown-container">
                        <button
                            onClick={() => {
                                setProgramDropdownOpen(false)
                                setNotificationDropdownOpen(false)
                                setUserDropdownOpen(!userDropdownOpen)
                            }}
                            className={`flex items-center space-x-2.5 px-3 sm:px-3.5 h-11 sm:h-12 rounded-2xl bg-white dark:bg-slate-900 transition-all border shadow-xs hover:shadow-sm cursor-pointer ${userDropdownOpen
                                    ? 'border-sky-500 ring-4 ring-sky-500/10 bg-sky-50/40 dark:bg-slate-800'
                                    : 'border-slate-200/90 dark:border-white/40 hover:border-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                        >
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-xs overflow-hidden flex-shrink-0 text-white font-bold text-xs sm:text-sm bg-gradient-to-br from-blue-600 to-sky-600">
                                {user?.avatar ? (
                                    <img
                                        src={user.avatar}
                                        alt={userDisplayName}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span>
                                        {userDisplayName.charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>

                            <div className="hidden sm:block text-left">
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate max-w-[140px] md:max-w-[180px]">
                                    {userDisplayName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate max-w-[140px] md:max-w-[180px]">
                                    {userRoleText}
                                </p>
                            </div>
                            <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${userDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {userDropdownOpen && (
                            <div className="absolute right-0 mt-2.5 w-80 max-w-[calc(100vw-1.5rem)] bg-[#F1F3F6] dark:bg-slate-900 rounded-[26px] p-4 shadow-2xl border border-slate-200/90 dark:border-white/40 z-50 animate-in fade-in zoom-in-95 duration-150">
                                {/* Header: Tiêu đề và nút đóng (X) */}
                                <div className="flex items-center justify-between px-1.5 pb-3">
                                    <span className="text-base font-bold text-slate-800 dark:text-slate-100">
                                        Xin chào!
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setUserDropdownOpen(false)}
                                        className="w-7 h-7 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                                        title="Đóng"
                                        aria-label="Đóng menu"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Thông tin tài khoản: Avatar tròn lớn + Tên chữ in hoa + Vai trò */}
                                <div className="flex items-center gap-3.5 px-1 py-1 mb-3.5">
                                    <div
                                        className="w-12 h-12 rounded-full flex items-center justify-center shadow-sm overflow-hidden flex-shrink-0 text-white font-bold text-base bg-gradient-to-br from-blue-600 to-sky-600"
                                    >
                                        {user?.avatar ? (
                                            <img
                                                src={user.avatar}
                                                alt={userDisplayName}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span>{userDisplayName.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide truncate" title={userDisplayName}>
                                            {userDisplayName}
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                                            {userRoleText}
                                        </p>
                                    </div>
                                </div>

                                {/* Danh sách các nút tác vụ bo tròn dạng thẻ card */}
                                <div className="space-y-2.5">
                                    <a
                                        href="/users/profile"
                                        onClick={() => setUserDropdownOpen(false)}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl py-3 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-sky-300 dark:hover:border-sky-500 transition-all flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 group cursor-pointer"
                                    >
                                        <User className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                                        <span>Thông tin tài khoản</span>
                                    </a>

                                    <a
                                        href="/guide"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => setUserDropdownOpen(false)}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl py-3 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-sky-300 dark:hover:border-sky-500 transition-all flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 group cursor-pointer"
                                    >
                                        <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                                        <span>Hướng dẫn sử dụng</span>
                                    </a>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            appActions.toggleTheme()
                                        }}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl py-3 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-sky-300 dark:hover:border-sky-500 transition-all flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 group cursor-pointer"
                                    >
                                        {appState.theme === 'dark' ? (
                                            <Moon className="w-4 h-4 text-amber-400" />
                                        ) : (
                                            <Sun className="w-4 h-4 text-amber-500" />
                                        )}
                                        <span>{appState.theme === 'dark' ? 'Giao diện: Tối' : 'Giao diện: Sáng'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl py-3 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-red-50/70 dark:hover:bg-red-950/20 hover:border-red-200 dark:hover:border-red-800 transition-all flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 group hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                                    >
                                        <LogOut className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors" />
                                        <span>Đăng xuất</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
