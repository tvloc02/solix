import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import Loading from '../../components/common/Loading'
import { formatDate } from '../../utils/helpers'
import { resolveNotificationActionUrl } from '../../utils/notificationNavigation'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    Bell,
    BellOff,
    CheckCheck,
    Trash2,
    Eye,
    Filter,
    RefreshCw,
    AlertCircle,
    AlertTriangle,
    Info,
    CheckCircle,
    Clock,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Sparkles,
    X,
    LayoutGrid,
    List,
    Search
} from 'lucide-react'

export default function NotificationsPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const [loading, setLoading] = useState(true)
    const [notifications, setNotifications] = useState([])
    const [stats, setStats] = useState({
        total: 0,
        unread: 0,
        read: 0,
        clicked: 0,
        dismissed: 0
    })
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    })
    const [unreadCount, setUnreadCount] = useState(0)
    const [viewMode, setViewMode] = useState('list')
    const [statusTab, setStatusTab] = useState('all') // 'all' | 'unread' | 'read'
    const [searchTerm, setSearchTerm] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    const [filters, setFilters] = useState({
        types: [],
        priority: null,
        search: ''
    })

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            setPagination(prev => ({ ...prev, page: 1 }))
        }, 300)
        return () => clearTimeout(timer)
    }, [searchTerm])

    useEffect(() => {
        if (user) {
            fetchData()
        }
    }, [user, pagination.page, pagination.limit, statusTab, filters.priority, debouncedSearch])

    const breadcrumbItems = [
        { name: 'Thông báo', icon: Bell }
    ]

    const fetchData = async () => {
        try {
            setLoading(true)

            const params = {
                page: pagination.page,
                limit: pagination.limit,
                unreadOnly: statusTab === 'unread',
                readOnly: statusTab === 'read',
                types: filters.types,
                priority: filters.priority,
                search: debouncedSearch
            }

            const [notifRes, statsRes] = await Promise.allSettled([
                apiMethods.notifications.getAll(params),
                apiMethods.notifications.getStats()
            ])

            if (notifRes.status === 'fulfilled' && notifRes.value?.data?.success) {
                const data = notifRes.value.data.data
                const list = data.notifications || []
                setNotifications(list)
                setPagination(prev => ({
                    ...prev,
                    total: data.total,
                    totalPages: data.totalPages
                }))
                setUnreadCount(data.unreadCount || 0)

                let computedStats = {
                    total: data.total || 0,
                    unread: data.unreadCount || 0,
                    read: Math.max(0, (data.total || 0) - (data.unreadCount || 0))
                }

                if (statsRes.status === 'fulfilled' && statsRes.value?.data?.success && statsRes.value.data.data) {
                    const s = statsRes.value.data.data
                    computedStats = {
                        total: s.total ?? computedStats.total,
                        unread: s.unread ?? computedStats.unread,
                        read: (s.read ?? 0) + (s.clicked ?? 0)
                    }
                }
                setStats(computedStats)
            }
        } catch (error) {
            console.error('Fetch notifications error:', error)
            toast.error('Lỗi khi tải thông báo')
        } finally {
            setLoading(false)
        }
    }

    const handleMarkAsRead = async (id) => {
        try {
            const response = await apiMethods.notifications.markAsRead(id)
            if (response.data.success) {
                toast.success(response.data.message)
                fetchData()
            }

        } catch (error) {
            console.error('Mark as read error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi đánh dấu đã đọc')
        }
    }

    const handleMarkAllAsRead = async () => {
        const confirmed = await confirmModal({
            title: 'Đánh dấu đã đọc',
            message: 'Bạn có chắc chắn muốn đánh dấu tất cả thông báo là đã đọc?',
            confirmText: 'Đánh dấu tất cả',
            type: 'info'
        })
        if (!confirmed) return

        try {
            const response = await apiMethods.notifications.markAllAsRead()
            if (response.data.success) {
                toast.success(response.data.message)
                fetchData()
            }

        } catch (error) {
            console.error('Mark all as read error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi đánh dấu tất cả đã đọc')
        }
    }

    const handleNotificationClick = async (notification) => {
        if (notification.isUnread) {
            await handleMarkAsRead(notification._id)
        }

        const actionUrl = await resolveNotificationActionUrl(notification, apiMethods)
        if (actionUrl) {
            router.push(actionUrl)
        }
    }

    const getPriorityColor = (priority) => {
        const colors = {
            'urgent': 'text-red-600 bg-gradient-to-br from-red-50 to-pink-100 border-red-200 dark:from-red-900/20 dark:to-pink-900/20 dark:border-red-500/20 dark:text-red-400',
            'high': 'text-orange-600 bg-gradient-to-br from-orange-50 to-amber-100 border-orange-200 dark:from-orange-900/20 dark:to-amber-900/20 dark:border-orange-500/20 dark:text-orange-400',
            'normal': 'text-blue-600 bg-gradient-to-br from-blue-50 to-sky-100 border-blue-200 dark:from-blue-900/20 dark:to-sky-900/20 dark:border-blue-500/20 dark:text-blue-400',
            'low': 'text-gray-600 bg-gradient-to-br from-gray-50 to-slate-100 border-gray-200 dark:from-slate-800 dark:to-slate-900 dark:border-white/40 dark:text-slate-400'
        }
        return colors[priority] || colors['normal']
    }

    const getPriorityIcon = (priority) => {
        switch (priority) {
            case 'urgent':
                return <AlertCircle className="h-5 w-5" />
            case 'high':
                return <AlertTriangle className="h-5 w-5" />
            case 'normal':
                return <Info className="h-5 w-5" />
            case 'low':
                return <CheckCircle className="h-5 w-5" />
            default:
                return <Info className="h-5 w-5" />
        }
    }

    const getTypeColor = (type) => {
        if (type?.includes('assignment')) {
            // Changed from purple to blue style
            return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20'
        } else if (type?.includes('evaluation')) {
            return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/20'
        } else if (type?.includes('report')) {
            return 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20'
        } else if (type?.includes('deadline')) {
            return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20'
        }
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-white/5 dark:text-gray-400 dark:border-white/40'
    }

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            setPagination(prev => ({ ...prev, page: newPage }))
        }
    }

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }))
        setPagination(prev => ({ ...prev, page: 1 }))
    }

    const handleTabChange = (tab) => {
        setStatusTab(tab)
        setPagination(prev => ({ ...prev, page: 1 }))
    }

    const hasActiveFilters = statusTab !== 'all' || Boolean(filters.priority) || Boolean(searchTerm.trim())

    if (isLoading) {
        return <Loading fullScreen />
    }

    if (!user) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Thông báo của tôi"
                    icon={Bell}
                    actions={
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={RefreshCw}
                                label="Làm mới"
                                disabled={loading}
                                onClick={fetchData}
                            />
                            {unreadCount > 0 && (
                                <PageHeaderButton
                                    variant="primary"
                                    icon={CheckCheck}
                                    label="Đánh dấu tất cả đã đọc"
                                    onClick={handleMarkAllAsRead}
                                />
                            )}
                        </>
                    }
                />

                {/* 3 Nút lọc trạng thái mẫu Ảnh số 2 (Đồng bộ cùng kiểu dáng với button đầu tiên) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <button
                        type="button"
                        onClick={() => handleTabChange('all')}
                        className={`py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl text-center font-bold text-sm sm:text-base tracking-wider uppercase transition-all duration-200 cursor-pointer shadow-sm select-none border-2 border-sky-500 ${
                            statusTab === 'all'
                                ? 'bg-sky-100/90 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100 ring-2 ring-sky-400/60 font-extrabold'
                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 hover:bg-sky-100/70 hover:border-sky-600'
                        }`}
                    >
                        {stats.total} TỔNG SỐ
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange('unread')}
                        className={`py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl text-center font-bold text-sm sm:text-base tracking-wider uppercase transition-all duration-200 cursor-pointer shadow-sm select-none border-2 border-sky-500 ${
                            statusTab === 'unread'
                                ? 'bg-sky-100/90 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100 ring-2 ring-sky-400/60 font-extrabold'
                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 hover:bg-sky-100/70 hover:border-sky-600'
                        }`}
                    >
                        {stats.unread} CHƯA ĐỌC
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange('read')}
                        className={`py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl text-center font-bold text-sm sm:text-base tracking-wider uppercase transition-all duration-200 cursor-pointer shadow-sm select-none border-2 border-sky-500 ${
                            statusTab === 'read'
                                ? 'bg-sky-100/90 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100 ring-2 ring-sky-400/60 font-extrabold'
                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 hover:bg-sky-100/70 hover:border-sky-600'
                        }`}
                    >
                        {stats.read} ĐÃ ĐỌC
                    </button>
                </div>

                {/* Filters & Controls */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-4 sm:p-6">
                    <div className="flex flex-col md:flex-row justify-between gap-4 items-stretch md:items-center">
                        <div className="flex-1 flex flex-wrap items-center gap-3 sm:gap-4">
                            <div className="flex items-center">
                                <div className="w-10 h-10 bg-sky-100 dark:bg-sky-500/20 rounded-lg flex items-center justify-center mr-3">
                                    <Filter className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                                </div>
                                <span className="text-sm font-semibold text-gray-900 dark:text-slate-100 hidden sm:inline">Bộ lọc</span>
                            </div>

                            <select
                                value={filters.priority || ''}
                                onChange={(e) => handleFilterChange('priority', e.target.value || null)}
                                className="px-4 py-2.5 text-sm border border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-medium bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                            >
                                <option value="">Tất cả mức độ</option>
                                <option value="urgent">🔴 Khẩn cấp</option>
                                <option value="high">🟠 Cao</option>
                                <option value="normal">🔵 Bình thường</option>
                                <option value="low">⚪ Thấp</option>
                            </select>

                            {/* Thanh tìm kiếm */}
                            <div className="relative flex-1 min-w-[220px] max-w-md">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-500 dark:text-sky-400" />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm thông báo..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all shadow-sm"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                                        title="Xóa tìm kiếm"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>

                            {hasActiveFilters && (
                                <button
                                    onClick={() => {
                                        setStatusTab('all')
                                        setSearchTerm('')
                                        setDebouncedSearch('')
                                        setFilters(prev => ({ ...prev, priority: null }))
                                    }}
                                    className="inline-flex items-center px-4 py-2.5 text-sm text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 font-medium hover:bg-sky-50 dark:hover:bg-sky-500/10 rounded-xl transition-all"
                                >
                                    <X className="h-4 w-4 mr-1" />
                                    Xóa bộ lọc
                                </button>
                            )}
                        </div>

                        {/* View Toggle */}
                        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl p-1 h-[46px] shrink-0 self-start md:self-auto">
                            <button
                                onClick={() => setViewMode('list')}
                                className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-slate-100 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                title="Dạng danh sách"
                            >
                                <List className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`h-full px-3 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-950 shadow text-sky-600 dark:text-slate-100 font-medium' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'}`}
                                title="Dạng lưới"
                            >
                                <LayoutGrid className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Notifications Content */}
                {loading ? (
                    <div className="py-16 flex justify-center items-center">
                        <Loading size="md" />
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-16 text-center">
                        <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Bell className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-slate-100 mb-2">Không có thông báo nào</h3>
                        <p className="text-gray-500 dark:text-slate-400">
                            {statusTab === 'unread'
                                ? 'Bạn đã đọc hết tất cả thông báo'
                                : statusTab === 'read'
                                ? 'Chưa có thông báo nào đã đọc'
                                : 'Các thông báo mới sẽ hiển thị ở đây'}
                        </p>
                    </div>
                ) : (
                    <>
                        {viewMode === 'list' ? (
                            // LIST VIEW
                            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 overflow-hidden">
                                <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-slate-800 dark:to-slate-800 border-b border-gray-200 dark:border-white/40">
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100 flex items-center">
                                        <Sparkles className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" />
                                        Danh sách thông báo ({pagination.total})
                                    </h3>
                                </div>
                                <div className="divide-y divide-gray-200 dark:divide-white/10">
                                    {notifications.map((notification) => (
                                        <div
                                            key={notification._id}
                                            className={`p-6 hover:bg-gray-50 dark:hover:bg-white/5 transition-all cursor-pointer group ${
                                                notification.isUnread ? 'bg-blue-50/70 dark:bg-blue-900/10' : ''
                                            }`}
                                            onClick={() => handleNotificationClick(notification)}
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start space-x-4 flex-1">
                                                    <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center border-2 ${getPriorityColor(notification.priority)}`}>
                                                        {getPriorityIcon(notification.priority)}
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center space-x-2 mb-2">
                                                            <h4 className={`text-base font-semibold ${
                                                                notification.isUnread ? 'text-gray-900 dark:text-slate-100' : 'text-gray-700 dark:text-slate-300'
                                                            }`}>
                                                                {notification.title}
                                                            </h4>
                                                            {notification.isUnread && (
                                                                <span className="relative flex h-3 w-3">
                                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600 dark:bg-blue-500"></span>
                                                                </span>
                                                            )}
                                                        </div>

                                                        <p className="text-sm text-gray-600 dark:text-slate-400 mb-3 line-clamp-2">
                                                            {notification.message}
                                                        </p>

                                                        <div className="flex items-center flex-wrap gap-2">
                                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getTypeColor(notification.type)}`}>
                                                                {notification.typeText}
                                                            </span>

                                                            <span className="inline-flex items-center text-xs text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-white/5 px-2 py-1 rounded-lg">
                                                                <Clock className="h-3 w-3 mr-1" />
                                                                {formatDate(notification.createdAt)}
                                                            </span>

                                                            {notification.senderId && (
                                                                <span className="text-xs text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-white/5 px-2 py-1 rounded-lg">
                                                                    Từ: {notification.senderId.fullName}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center space-x-2 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {notification.isUnread && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                handleMarkAsRead(notification._id)
                                                            }}
                                                            className="p-2.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-all"
                                                            title="Đánh dấu đã đọc"
                                                        >
                                                            <Eye className="h-5 w-5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            // GRID VIEW
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                                {notifications.map((notification) => (
                                    <div
                                        key={notification._id}
                                        className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col cursor-pointer group ${
                                            notification.isUnread ? 'border-blue-200 dark:border-blue-500/30 ring-1 ring-blue-100 dark:ring-blue-500/20' : 'border-gray-100 dark:border-white/40'
                                        }`}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <div className={`p-6 flex-1 rounded-t-2xl ${notification.isUnread ? 'bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-900/10 dark:to-slate-900' : ''}`}>
                                            <div className="flex justify-between items-start mb-4">
                                                <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border-2 ${getPriorityColor(notification.priority)}`}>
                                                    {getPriorityIcon(notification.priority)}
                                                </div>
                                                {notification.isUnread && (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300">
                                                        Mới
                                                    </span>
                                                )}
                                            </div>

                                            <h4 className={`text-base font-bold mb-2 line-clamp-2 ${
                                                notification.isUnread ? 'text-blue-900 dark:text-blue-300' : 'text-gray-900 dark:text-slate-100'
                                            }`}>
                                                {notification.title}
                                            </h4>

                                            <p className="text-sm text-gray-600 dark:text-slate-400 mb-4 line-clamp-3">
                                                {notification.message}
                                            </p>

                                            <div className="space-y-2">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${getTypeColor(notification.type)}`}>
                                                    {notification.typeText}
                                                </span>
                                                <div className="flex items-center text-xs text-gray-500 dark:text-slate-500">
                                                    <Clock className="h-3.5 w-3.5 mr-1.5" />
                                                    {formatDate(notification.createdAt)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {notification.isUnread && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleMarkAsRead(notification._id)
                                                    }}
                                                    className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/10 rounded-lg transition-all"
                                                    title="Đánh dấu đã đọc"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 mt-6 overflow-hidden">
                                <div className="border-t border-gray-200 dark:border-white/40 px-6 py-4 flex items-center justify-between sm:px-6">
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <select
                                                value={pagination.limit}
                                                onChange={(e) =>
                                                    setPagination(prev => ({ ...prev, page: 1, limit: Number(e.target.value) }))
                                                }
                                                className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                                            >
                                                <option value="5">5</option>
                                                <option value="10">10</option>
                                                <option value="50">50</option>
                                            </select>
                                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                                                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                            </div>
                                        </div>

                                        <div className="text-sm text-gray-700 dark:text-slate-300">
                                            Tổng số: <span className="font-bold">{pagination.total || 0}</span>.
                                            <span className="hidden sm:inline ml-1">
                                                Hiển thị {pagination.total > 0 ? ((pagination.page - 1) * pagination.limit) + 1 : 0} - {Math.min(pagination.page * pagination.limit, pagination.total || 0)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                                        <button
                                            onClick={() => handlePageChange(1)}
                                            disabled={pagination.page === 1}
                                            className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                            title="Trang đầu"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handlePageChange(pagination.page - 1)}
                                            disabled={pagination.page === 1}
                                            className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                            title="Trang trước"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </button>

                                        <div className="flex items-center">
                                            {[...Array(pagination.totalPages)].map((_, index) => {
                                                const pageNum = index + 1
                                                // Simple pagination logic to avoid too many buttons
                                                if (pagination.totalPages > 7) {
                                                    if (pageNum !== 1 && pageNum !== pagination.totalPages && (pageNum < pagination.page - 1 || pageNum > pagination.page + 1)) {
                                                        if (pageNum === 2 || pageNum === pagination.totalPages - 1) return <span key={index} className="px-2 text-gray-400 dark:text-slate-500">...</span>
                                                        return null
                                                    }
                                                }

                                                return (
                                                    <button
                                                        key={pageNum}
                                                        onClick={() => handlePageChange(pageNum)}
                                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${
                                                            pageNum === pagination.page
                                                                ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ring-blue-600'
                                                                : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                                                        }`}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                )
                                            })}
                                        </div>

                                        <button
                                            onClick={() => handlePageChange(pagination.page + 1)}
                                            disabled={pagination.page === pagination.totalPages}
                                            className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                            title="Trang sau"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handlePageChange(pagination.totalPages)}
                                            disabled={pagination.page === pagination.totalPages}
                                            className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                                            title="Trang cuối"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Info Box */}
                <div className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 border-2 border-blue-200 dark:border-blue-500/20 rounded-xl p-6">
                    <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-3 flex items-center">
                        <Info className="h-5 w-5 mr-2" />
                        Thông tin thông báo
                    </h4>
                    <ul className="text-sm text-blue-800 dark:text-blue-400 space-y-2">
                        <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>Click vào thông báo để xem chi tiết và đi đến nội dung liên quan</span>
                        </li>
                        <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>Thông báo chưa đọc sẽ được highlight với màu nền gradient</span>
                        </li>
                        <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>Thông báo sẽ tự động hết hạn sau 30 ngày (hoặc 7 ngày với thông báo khẩn cấp)</span>
                        </li>
                        <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>Bạn có thể lọc thông báo theo mức độ ưu tiên và trạng thái đã đọc</span>
                        </li>
                    </ul>
                </div>
            </div>
        </Layout>
    )
}
