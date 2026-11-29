import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'

import {
    Search, Plus, Edit, Trash2, Lock, Unlock,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, AlertCircle, RefreshCw, Users,
    Key, Eye, EyeOff, X, LayoutGrid, List,
    Phone, Mail, Briefcase, ArrowUpDown, Check,
    FileText, Download, Upload, Award
} from 'lucide-react'

import toast from 'react-hot-toast'
import api from '../../services/api'
import { usersMethods } from '../../services/apiMethods'

import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import { ActionButton } from '../../components/ActionButtons'
import CustomSelect from '../../components/common/CustomSelect'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import Loading from '../../components/common/Loading'
import CreateUserModal from '../../components/users/CreateUserModal'
import EditUserModal from '../../components/users/EditUserModal'
import UserDetailModal from '../../components/users/UserDetailModal'

const ROLE_LABELS = {
    admin: { label: 'Quản trị viên', short: 'A', icon: '', color: 'from-red-500 to-pink-500' },
    manager: { label: 'Cán bộ quản lý', short: 'Q', icon: '', color: 'from-indigo-500 to-purple-500' },
    reporter: { label: 'Thành viên nhóm chuyên trách', short: 'B', icon: '', color: 'from-orange-500 to-amber-500' },
    evaluator: { label: 'Kiểm định viên', short: 'C', icon: '', color: 'from-cyan-500 to-blue-500' }
}

const STATUS_LABELS = {
    active: 'Hoạt động',
    inactive: 'Không hoạt động',
    suspended: 'Bị khóa',
    pending: 'Chờ xác nhận'
}

const STATUS_COLORS = {
    active: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20',
    inactive: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-white/5 dark:text-gray-400 dark:border-white/40',
    suspended: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-500/20'
}

const SortDropdown = ({ currentSort, onSort, options, label }) => {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <div className="relative inline-flex items-center ml-2" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 transition-colors ${isOpen ? 'bg-gray-100 dark:bg-white/10 text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}
                title={`Sắp xếp ${label}`}
            >
                <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {isOpen && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 z-50 overflow-hidden py-1 animate-in fade-in zoom-in duration-200">
                    <div className="px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/40 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                        Sắp xếp theo
                    </div>
                    {options.map((option, idx) => {
                        const isActive = currentSort.sortBy === option.sortBy && currentSort.sortOrder === option.sortOrder
                        return (
                            <button
                                key={idx}
                                onClick={() => {
                                    onSort(option.sortBy, option.sortOrder)
                                    setIsOpen(false)
                                }}
                                className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between hover:bg-blue-50 dark:hover:bg-white/5 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/50 dark:bg-blue-500/10' : 'text-gray-700 dark:text-slate-300'}`}
                            >
                                <span>{option.label}</span>
                                {isActive && <Check className="w-4 h-4" />}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default function EvaluatorUsersPage() {
    const router = useRouter()
    const { user: currentUser, isLoading } = useAuth()

    const userRoles = Array.isArray(currentUser?.roles) ? currentUser.roles : []
    const canManageUsers = userRoles.includes('admin') || userRoles.includes('manager')

    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [viewMode, setViewMode] = useState('list')
    const [limit, setLimit] = useState(10)
    const [pagination, setPagination] = useState({
        current: 1,
        pages: 1,
        total: 0,
        hasNext: false,
        hasPrev: false
    })

    const [sortConfig, setSortConfig] = useState({
        sortBy: 'createdAt',
        sortOrder: 'desc'
    })

    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [showLockModal, setShowLockModal] = useState(false)
    const [showUnlockModal, setShowUnlockModal] = useState(false)
    const [showResetPasswordModal, setShowResetPasswordModal] = useState(false)
    const [showDetailModal, setShowDetailModal] = useState(false)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)

    const [selectedUser, setSelectedUser] = useState(null)
    const [editingUser, setEditingUser] = useState(null)
    const [lockReason, setLockReason] = useState('')
    const [actionLoading, setActionLoading] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [newPassword, setNewPassword] = useState('')

    const [downloading, setDownloading] = useState(false)

    const [mounted, setMounted] = useState(false)
    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (!isLoading && !currentUser) {
            router.replace('/login')
            return
        }
        if (!isLoading && currentUser) {
            fetchUsers()
        }
    }, [pagination.current, searchTerm, statusFilter, sortConfig, isLoading, currentUser, limit])

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const params = {
                page: pagination.current,
                limit: limit,
                sortBy: sortConfig.sortBy,
                sortOrder: sortConfig.sortOrder,
                role: 'evaluator'
            }

            if (searchTerm) params.search = searchTerm
            if (statusFilter) params.status = statusFilter

            const response = await api.get('/api/users', { params })

            if (response.data.success) {
                setUsers(response.data.data.users)
                const total = response.data.data.pagination.total || response.data.data.total || 0
                const pages = Math.ceil(total / limit)
                setPagination({
                    ...response.data.data.pagination,
                    pages: pages,
                    total: total
                })
            }
        } catch (error) {
            console.error(error)
            toast.error('Lỗi khi tải danh sách Kiểm định viên')
        } finally {
            setLoading(false)
        }
    }

    const handleSort = (sortBy, sortOrder) => {
        setSortConfig({ sortBy, sortOrder })
        setPagination(prev => ({ ...prev, current: 1 }))
    }

    const handleSearch = (value) => {
        setSearchTerm(value)
        setPagination(prev => ({ ...prev, current: 1 }))
    }

    const handleDelete = async () => {
        if (!selectedUser) return
        try {
            setActionLoading(true)
            await api.delete(`/api/users/${selectedUser._id}`)
            toast.success('Xóa người dùng thành công')
            setShowDeleteModal(false)
            setSelectedUser(null)
            fetchUsers()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi xóa người dùng')
        } finally {
            setActionLoading(false)
        }
    }

    const handleLock = async () => {
        if (!selectedUser) return
        try {
            setActionLoading(true)
            await api.post(`/api/users/${selectedUser._id}/lock`, {
                reason: lockReason || 'Không có lý do cụ thể'
            })
            toast.success('Khóa tài khoản thành công')
            setShowLockModal(false)
            setSelectedUser(null)
            setLockReason('')
            fetchUsers()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi khóa tài khoản')
        } finally {
            setActionLoading(false)
        }
    }

    const handleUnlock = async () => {
        if (!selectedUser) return
        try {
            setActionLoading(true)
            await api.post(`/api/users/${selectedUser._id}/unlock`)
            toast.success('Mở khóa tài khoản thành công')
            setShowUnlockModal(false)
            setSelectedUser(null)
            fetchUsers()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi mở khóa tài khoản')
        } finally {
            setActionLoading(false)
        }
    }

    const handleResetPassword = async () => {
        if (!selectedUser) return
        try {
            setActionLoading(true)
            const response = await api.post(`/api/users/${selectedUser._id}/reset-password`)
            if (response.data.success) {
                setNewPassword(response.data.data.newPassword)
                toast.success('Reset mật khẩu thành công')
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi reset mật khẩu')
            setShowResetPasswordModal(false)
            setSelectedUser(null)
        } finally {
            setActionLoading(false)
        }
    }

    const closeResetPasswordModal = () => {
        setShowResetPasswordModal(false)
        setSelectedUser(null)
        setNewPassword('')
        setShowNewPassword(false)
    }

    const handleDownload = async () => {
        try {
            setDownloading(true)
            const response = await usersMethods.export() // TODO: Implement export logic
            const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'evaluators_export.xlsx'
            document.body.appendChild(link)
            link.click()
            link.remove()
        } catch (error) {
            toast.error('Lỗi khi tải file')
        } finally {
            setDownloading(false)
        }
    }

    const breadcrumbItems = [
        { name: 'Quản lý người dùng', href: '/users/users', icon: Users },
        { name: 'Kiểm định viên', icon: Award }
    ]

    const renderRoles = (roles = []) => {
        if (!Array.isArray(roles)) return null
        return (
            <div className="flex flex-wrap gap-1 justify-center">
                {roles.map((role, index) => {
                    const info = ROLE_LABELS[role]
                    if (!info) return null
                    return (
                        <span key={`${role}-${index}`} className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gradient-to-r ${info.color} text-white shadow-sm border border-white/20`}>
                            {info.short && <span className="inline-flex sm:hidden w-4 h-4 rounded-full bg-white/20 items-center justify-center text-[10px] mr-1">{info.short}</span>}
                            <span className="hidden sm:inline">{info.label}</span>
                        </span>
                    )
                })}
            </div>
        )
    }

    const Pagination = () => (
        <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
            <div className="flex items-center gap-4">
                <div className="relative">
                    <select
                        value={limit}
                        onChange={(e) => {
                            setLimit(Number(e.target.value))
                            setPagination(prev => ({ ...prev, current: 1 }))
                        }}
                        className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-md leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                    >
                        <option value="10">10</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                        <option value="500">500</option>
                    </select>

                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>

                <div className="text-sm text-gray-700 dark:text-slate-300">
                    Tổng số: <span className="font-bold">{pagination.total || 0}</span>.
                    <span className="hidden sm:inline ml-1">
                        Hiển thị {pagination.total > 0 ? ((pagination.current - 1) * limit) + 1 : 0} - {Math.min(pagination.current * limit, pagination.total || 0)}
                    </span>
                </div>
            </div>

            <div className="flex items-center -space-x-px rounded-md shadow-sm isolate">
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: 1 }))}
                    disabled={pagination.current === 1}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang đầu"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </button>
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: prev.current - 1 }))}
                    disabled={!pagination.hasPrev}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang trước"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>

                {(() => {
                    let pages = [];
                    const total = pagination.pages || 1;
                    const current = pagination.current;

                    if (total <= 7) {
                        pages = Array.from({ length: total }, (_, i) => i + 1);
                    } else {
                        if (current <= 4) {
                            pages = [1, 2, 3, 4, 5, '...', total];
                        } else if (current >= total - 3) {
                            pages = [1, '...', total - 4, total - 3, total - 2, total - 1, total];
                        } else {
                            pages = [1, '...', current - 1, current, current + 1, '...', total];
                        }
                    }

                    return pages.map((page, index) => (
                        <button
                            key={index}
                            onClick={() => typeof page === 'number' && setPagination(prev => ({ ...prev, current: page }))}
                            disabled={page === '...'}
                            className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${
                                pagination.current === page
                                    ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ring-blue-600'
                                    : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                            }`}
                        >
                            {page}
                        </button>
                    ));
                })()}

                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: prev.current + 1 }))}
                    disabled={!pagination.hasNext}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang sau"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
                <button
                    onClick={() => setPagination(prev => ({ ...prev, current: pagination.pages || 1 }))}
                    disabled={pagination.current === (pagination.pages || 1)}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-md disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang cuối"
                >
                    <ChevronsRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    )

    if (isLoading) {
        return <Loading fullScreen />
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Kiểm định viên"
                    icon={Award}
                    actions={canManageUsers && (
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={Download}
                                label="Export"
                                disabled={downloading}
                                onClick={handleDownload}
                            />
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Thêm mới"
                                onClick={() => setShowCreateModal(true)}
                            />
                        </>
                    )}
                />

                {/* Filters */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40">
                    <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex-1 flex items-center gap-3">
                            <div className="flex-1">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    placeholder="Tìm theo tên, email chuyên gia..."
                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500/60"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <CustomSelect
                                value={statusFilter}
                                onChange={(nextValue) => setStatusFilter(String(nextValue || ''))}
                                placeholder="Tất cả trạng thái"
                                options={Object.entries(STATUS_LABELS).map(([key, label]) => ({
                                    value: key,
                                    label
                                })).filter((opt) => opt.value && opt.label)}
                                className="min-w-[140px]"
                            />

                            <div className="hidden md:flex items-center rounded-xl border border-gray-200 dark:border-white/40 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 ${viewMode === 'list' ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-white dark:bg-slate-950 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                                >
                                    <List className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 border-l border-gray-200 dark:border-white/40 ${viewMode === 'grid' ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-white dark:bg-slate-950 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                                >
                                    <LayoutGrid className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table / Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700">
                        <Loading size="md" />
                    </div>
                ) : viewMode === 'list' ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse border border-gray-200 dark:border-white/5">
                                <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-800">
                                    <tr>
                                        <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40 w-12">STT</th>
                                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>Chuyên gia</span>
                                                <SortDropdown
                                                    label="Người dùng"
                                                    currentSort={sortConfig}
                                                    onSort={handleSort}
                                                    options={[
                                                        { label: 'Tên (A-Z)', sortBy: 'fullName', sortOrder: 'asc' },
                                                        { label: 'Tên (Z-A)', sortBy: 'fullName', sortOrder: 'desc' },
                                                        { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                    ]}
                                                />
                                            </div>
                                        </th>
                                        <th className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/40">Liên hệ</th>
                                        <th className="px-4 py-4 align-middle border border-gray-200 dark:border-white/40">Vai trò</th>
                                        <th className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/40">Trạng thái</th>
                                        {canManageUsers && <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/40">Thao tác</th>}
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                    {users.map((user, index) => (
                                        <tr key={user._id} className="hover:bg-blue-50/50 dark:hover:bg-white/5 transition-all">
                                            <td className="px-3 py-4 text-center text-sm text-gray-600 dark:text-slate-400 border border-gray-200 dark:border-white/40">
                                                {(pagination.current - 1) * limit + index + 1}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/40">
                                                <div className="flex items-center">
                                                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-sm flex-shrink-0 overflow-hidden">
                                                        {user.avatar ? (
                                                            <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span className="text-white font-bold text-sm">{user.fullName?.charAt(0).toUpperCase()}</span>
                                                        )}
                                                    </div>
                                                    <div className="ml-3">
                                                        <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">{user.fullName}</div>
                                                        <div className="text-sm text-gray-500 dark:text-slate-400">{user.position || 'Chuyên gia'}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/40">
                                                <div className="text-sm text-gray-900 dark:text-slate-200 font-medium">{user.email}</div>
                                                <div className="text-sm text-gray-500 dark:text-slate-400">{user.phoneNumber || '---'}</div>
                                            </td>
                                            <td className="px-4 py-4 align-middle border border-gray-200 dark:border-white/40">
                                                {/* Hiển thị tất cả role để biết user này còn làm gì khác */}
                                                {renderRoles(user.roles || [user.role])}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/40">
                                                <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${user.isLockedByAdmin ? STATUS_COLORS.suspended : STATUS_COLORS[user.status]}`}>
                                                    {user.isLockedByAdmin ? STATUS_LABELS.suspended : STATUS_LABELS[user.status]}
                                                </span>
                                            </td>
                                            {canManageUsers && (
                                                <td className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/40">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <ActionButton icon={Eye} variant="default" size="sm" onClick={() => { setSelectedUser(user); setShowDetailModal(true) }} title="Xem chi tiết" />
                                                        <ActionButton icon={Edit} variant="edit" size="sm" onClick={() => { setEditingUser(user); setShowEditModal(true) }} title="Chỉnh sửa" />
                                                        <ActionButton icon={Key} variant="warning" size="sm" onClick={() => { setSelectedUser(user); setShowResetPasswordModal(true) }} title="Đổi mật khẩu" />
                                                        {user.isLockedByAdmin ? (
                                                            <ActionButton icon={Unlock} variant="success" size="sm" onClick={() => { setSelectedUser(user); setShowUnlockModal(true) }} title="Mở khóa" />
                                                        ) : (
                                                            <ActionButton icon={Lock} variant="purple" size="sm" onClick={() => { setSelectedUser(user); setShowLockModal(true) }} title="Khóa" />
                                                        )}
                                                        <ActionButton icon={Trash2} variant="delete" size="sm" onClick={() => { setSelectedUser(user); setShowDeleteModal(true) }} title="Xóa" />
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {!loading && users.length > 0 && <Pagination />}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                            {users.map((user) => (
                                <div key={user._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group relative">
                                    <div className="p-6 flex-1">
                                        <div className="flex items-start space-x-4 mb-6">
                                            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 flex-shrink-0 overflow-hidden">
                                                {user.avatar ? (
                                                    <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-white font-bold text-2xl">{user.fullName?.charAt(0).toUpperCase()}</span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 line-clamp-2" title={user.fullName}>{user.fullName}</h3>
                                                <div className="text-sm text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1 mt-1 mb-2">
                                                    <Briefcase className="w-3 h-3" />
                                                    <span className="truncate">{user.position || 'Chuyên gia'}</span>
                                                </div>
                                                <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full border ${user.isLockedByAdmin ? STATUS_COLORS.suspended : STATUS_COLORS[user.status]}`}>
                                                    {user.isLockedByAdmin ? STATUS_LABELS.suspended : STATUS_LABELS[user.status]}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="flex items-center text-sm text-gray-600 dark:text-slate-400 p-2.5 bg-gray-50 dark:bg-white/5 rounded-xl group-hover:bg-blue-50/50 dark:group-hover:bg-blue-500/10 transition-colors">
                                                <Mail className="w-4 h-4 mr-3 text-blue-500 dark:text-blue-400 shrink-0" />
                                                <span className="truncate font-medium">{user.email}</span>
                                            </div>
                                            <div className="pt-3 border-t border-gray-100 dark:border-white/40 mt-3">
                                                <div className="text-xs text-gray-400 dark:text-slate-500 mb-2 font-semibold uppercase tracking-wider">Vai trò</div>
                                                {renderRoles(user.roles || [user.role])}
                                            </div>
                                        </div>
                                    </div>
                                    {canManageUsers && (
                                        <div className="px-6 py-4 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl">
                                            <div className="flex gap-2 w-full justify-between">
                                                <ActionButton icon={Eye} variant="default" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setSelectedUser(user); setShowDetailModal(true) }} />
                                                <ActionButton icon={Edit} variant="edit" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setEditingUser(user); setShowEditModal(true) }} />
                                                <ActionButton icon={Key} variant="warning" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setSelectedUser(user); setShowResetPasswordModal(true) }} />
                                                {user.isLockedByAdmin ? (
                                                    <ActionButton icon={Unlock} variant="success" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setSelectedUser(user); setShowUnlockModal(true) }} />
                                                ) : (
                                                    <ActionButton icon={Lock} variant="purple" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setSelectedUser(user); setShowLockModal(true) }} />
                                                )}
                                                <ActionButton icon={Trash2} variant="delete" size="md" className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40" onClick={() => { setSelectedUser(user); setShowDeleteModal(true) }} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        {!loading && users.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden mt-6">
                                <Pagination />
                            </div>
                        )}
                    </>
                )}

                {/* Modals */}
                {/* 1. Modal Chi tiết */}
                <UserDetailModal
                    isOpen={showDetailModal}
                    user={selectedUser}
                    onClose={() => {
                        setShowDetailModal(false)
                        setSelectedUser(null)
                    }}
                    onEdit={(u) => {
                        setShowDetailModal(false)
                        setSelectedUser(null)
                        setEditingUser(u)
                        setShowEditModal(true)
                    }}
                />

                {/* 1.1. Modal Chỉnh sửa */}
                <EditUserModal
                    isOpen={showEditModal}
                    user={editingUser}
                    onClose={() => {
                        setShowEditModal(false)
                        setEditingUser(null)
                    }}
                    onSuccess={() => {
                        fetchUsers()
                    }}
                />

                {/* 1.2. Modal Thêm người dùng */}
                <CreateUserModal
                    isOpen={showCreateModal}
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        fetchUsers()
                    }}
                />

                {/* 2. Modal Xóa */}
                {mounted && typeof document !== 'undefined' && showDeleteModal && createPortal(
                    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-transparent dark:border-white/40">
                            <div className="flex items-start space-x-4 mb-6">
                                <div className="w-12 h-12 bg-red-100 dark:bg-red-500/10 rounded-xl flex items-center justify-center"><AlertCircle className="w-7 h-7 text-red-600 dark:text-red-400" /></div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Xác nhận xóa</h3>
                                    <p className="text-gray-600 dark:text-slate-300">Bạn có chắc chắn muốn xóa chuyên gia <strong className="text-gray-900 dark:text-white">{selectedUser?.fullName}</strong>?</p>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button onClick={() => setShowDeleteModal(false)} disabled={actionLoading} className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl font-medium">Hủy</button>
                                <button onClick={handleDelete} disabled={actionLoading} className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">{actionLoading ? 'Đang xóa...' : 'Xóa'}</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* 3. Modal Khóa */}
                {mounted && typeof document !== 'undefined' && showLockModal && createPortal(
                     <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-transparent dark:border-white/40">
                            <div className="flex items-start space-x-4 mb-6">
                                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-500/10 rounded-xl flex items-center justify-center"><Lock className="w-7 h-7 text-purple-600 dark:text-purple-400" /></div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Khóa tài khoản</h3>
                                    <textarea 
                                        value={lockReason} 
                                        onChange={(e) => setLockReason(e.target.value)} 
                                        placeholder="Lý do khóa..." 
                                        className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-purple-500 bg-white dark:bg-slate-950 dark:text-slate-100" 
                                        rows={3} 
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button onClick={() => setShowLockModal(false)} disabled={actionLoading} className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl font-medium">Hủy</button>
                                <button onClick={handleLock} disabled={actionLoading} className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 font-medium">{actionLoading ? 'Đang khóa...' : 'Khóa'}</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* 4. Modal Mở khóa */}
                {mounted && typeof document !== 'undefined' && showUnlockModal && createPortal(
                    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-transparent dark:border-white/40">
                             <div className="flex items-start space-x-4 mb-6">
                                <div className="w-12 h-12 bg-green-100 dark:bg-green-500/10 rounded-xl flex items-center justify-center"><Unlock className="w-7 h-7 text-green-600 dark:text-green-400" /></div>
                                <div><h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Mở khóa tài khoản</h3><p className="text-gray-600 dark:text-slate-300">Mở khóa cho <strong className="text-gray-900 dark:text-white">{selectedUser?.fullName}</strong>?</p></div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button onClick={() => setShowUnlockModal(false)} disabled={actionLoading} className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl font-medium">Hủy</button>
                                <button onClick={handleUnlock} disabled={actionLoading} className="px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 font-medium">{actionLoading ? 'Đang mở...' : 'Mở khóa'}</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* 5. Modal Reset Password */}
                {mounted && typeof document !== 'undefined' && showResetPasswordModal && createPortal(
                    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-transparent dark:border-white/40">
                             <div className="flex items-start space-x-4 mb-6">
                                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-500/10 rounded-xl flex items-center justify-center"><Key className="w-7 h-7 text-orange-600 dark:text-orange-400" /></div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Đổi mật khẩu</h3>
                                    {newPassword ? (
                                        <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-500/10 border-2 border-orange-200 dark:border-orange-500/30 rounded-xl flex justify-between items-center">
                                            <code className="text-lg font-mono font-bold text-orange-900 dark:text-orange-300">{showNewPassword ? newPassword : '••••••••'}</code>
                                            <button onClick={() => setShowNewPassword(!showNewPassword)} className="p-2 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-500/20 rounded-lg">{showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
                                        </div>
                                    ) : <p className="text-gray-600 dark:text-slate-300">Đổi mật khẩu cho <strong className="text-gray-900 dark:text-white">{selectedUser?.fullName}</strong>?</p>}
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                {newPassword ? (
                                    <button onClick={closeResetPasswordModal} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium">Đóng</button>
                                ) : (
                                    <>
                                        <button onClick={closeResetPasswordModal} disabled={actionLoading} className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl font-medium">Hủy</button>
                                        <button onClick={handleResetPassword} disabled={actionLoading} className="px-6 py-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700 font-medium">{actionLoading ? 'Đang đổi...' : 'Đổi mật khẩu'}</button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            </div>
        </Layout>
    )
}