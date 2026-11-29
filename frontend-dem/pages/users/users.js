import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

import { useRouter } from 'next/router'

import {
    Search, Plus, Edit, Trash2, Lock, Unlock,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
    AlertCircle, RefreshCw, Users,
    Key, Eye, EyeOff, X, Home, LayoutGrid, List,
    Phone, Mail, Briefcase, Building, ArrowUpDown, Check,
    FileText, Download, Upload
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
    inactive: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-500/10 dark:text-gray-400 dark:border-gray-500/20',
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
                className={`p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 transition-colors ${isOpen ? 'bg-gray-100 dark:bg-white/5 text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}
                title={`Sắp xếp ${label}`}
            >
                <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {isOpen && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 z-50 overflow-hidden py-1 animate-in fade-in zoom-in duration-200">
                    <div className="px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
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
                                className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/50 dark:bg-blue-500/5' : 'text-gray-700 dark:text-slate-200'}`}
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

export default function UsersPage() {
    const router = useRouter()
    const { user: currentUser, isLoading } = useAuth()

    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [roleFilter, setRoleFilter] = useState('')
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
    const [showBulkResetPasswordModal, setShowBulkResetPasswordModal] = useState(false)
    const [showDetailModal, setShowDetailModal] = useState(false)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)

    const [selectedUser, setSelectedUser] = useState(null)
    const [editingUser, setEditingUser] = useState(null)
    const [lockReason, setLockReason] = useState('')
    const [actionLoading, setActionLoading] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [newPassword, setNewPassword] = useState('')
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [singleResetPasswordInput, setSingleResetPasswordInput] = useState('')
    const [showSingleResetPassword, setShowSingleResetPassword] = useState(false)
    const [bulkNewPassword, setBulkNewPassword] = useState('')
    const [showBulkNewPassword, setShowBulkNewPassword] = useState(false)
    const [selectedUserIds, setSelectedUserIds] = useState([])

    const toggleSelectUser = (userId) => {
        setSelectedUserIds(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        )
    }

    const toggleSelectAllOnPage = () => {
        const currentPageIds = users.map(user => user._id)
        const allSelected = currentPageIds.length > 0 && currentPageIds.every(id => selectedUserIds.includes(id))

        setSelectedUserIds(prev => {
            if (allSelected) {
                return prev.filter(id => !currentPageIds.includes(id))
            }
            const newIds = currentPageIds.filter(id => !prev.includes(id))
            return [...prev, ...newIds]
        })
    }

    const isUserSelected = (userId) => selectedUserIds.includes(userId)

    const [importing, setImporting] = useState(false)
    const [downloading, setDownloading] = useState(false)
    const [importRoles, setImportRoles] = useState(['reporter'])
    const [pendingImportFile, setPendingImportFile] = useState(null)
    const [showImportRoleModal, setShowImportRoleModal] = useState(false)
    const [showImportResultModal, setShowImportResultModal] = useState(false)
    const [importSummary, setImportSummary] = useState(null)
    const [importErrors, setImportErrors] = useState([])

    const [mounted, setMounted] = useState(false)

    const fileInputRef = useRef(null)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (router.query.action === 'create' || router.query.create === 'true') {
            setShowCreateModal(true)
        } else if (router.query.action === 'edit' && router.query.id) {
            const fetchAndEdit = async () => {
                try {
                    const res = await api.get(`/api/users/${router.query.id}`)
                    if (res.data?.success && res.data?.data) {
                        setEditingUser(res.data.data)
                        setShowEditModal(true)
                    }
                } catch (e) {
                    console.error('Không tìm thấy người dùng:', e)
                }
            }
            fetchAndEdit()
        } else if (router.query.action === 'view' && router.query.id) {
            const fetchAndView = async () => {
                try {
                    const res = await api.get(`/api/users/${router.query.id}`)
                    if (res.data?.success && res.data?.data) {
                        setSelectedUser(res.data.data)
                        setShowDetailModal(true)
                    }
                } catch (e) {
                    console.error('Không tìm thấy người dùng:', e)
                }
            }
            fetchAndView()
        }
    }, [router.query])

    useEffect(() => {
        if (!isLoading && !currentUser) {
            router.replace('/login')
            return
        }
        if (!isLoading && currentUser) {
            fetchUsers()
        }
    }, [pagination.current, searchTerm, roleFilter, statusFilter, sortConfig, isLoading, currentUser, limit])

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const params = {
                page: pagination.current,
                limit: limit,
                sortBy: sortConfig.sortBy,
                sortOrder: sortConfig.sortOrder
            }

            if (searchTerm) params.search = searchTerm
            if (roleFilter) params.role = roleFilter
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
                setSelectedUserIds([])
            }
        } catch (error) {
            console.error(error)
            setMessage({
                type: 'error',
                text: 'Lỗi khi tải danh sách người dùng'
            })
            toast.error('Lỗi khi tải danh sách người dùng')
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

            setMessage({
                type: 'success',
                text: 'Xóa người dùng thành công'
            })
            toast.success('Xóa người dùng thành công')

            setShowDeleteModal(false)
            setSelectedUser(null)
            fetchUsers()
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Lỗi khi xóa người dùng'
            })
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

            setMessage({
                type: 'success',
                text: 'Khóa tài khoản thành công'
            })
            toast.success('Khóa tài khoản thành công')

            setShowLockModal(false)
            setSelectedUser(null)
            setLockReason('')
            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi khóa tài khoản'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleUnlock = async () => {
        if (!selectedUser) return

        try {
            setActionLoading(true)
            await api.post(`/api/users/${selectedUser._id}/unlock`)

            setMessage({
                type: 'success',
                text: 'Mở khóa tài khoản thành công'
            })
            toast.success('Mở khóa tài khoản thành công')

            setShowUnlockModal(false)
            setSelectedUser(null)
            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi mở khóa tài khoản'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleOpenSingleResetPassword = (user) => {
        const currentYear = new Date().getFullYear()
        setSelectedUser(user)
        setSingleResetPasswordInput(`Cmc@${currentYear}`)
        setNewPassword('')
        setShowSingleResetPassword(false)
        setShowResetPasswordModal(true)
    }

    const handleOpenBulkResetPassword = () => {
        if (!canManageUsers || selectedUserIds.length === 0) return
        const currentYear = new Date().getFullYear()
        setBulkNewPassword(`Cmc@${currentYear}`)
        setShowBulkNewPassword(false)
        setShowBulkResetPasswordModal(true)
    }

    const handleResetPassword = async () => {
        if (!selectedUser) return

        const currentYear = new Date().getFullYear()
        const passwordToSet = singleResetPasswordInput?.trim() || `Cmc@${currentYear}`

        if (passwordToSet.length < 6) {
            toast.error('Mật khẩu phải có ít nhất 6 ký tự')
            return
        }

        try {
            setActionLoading(true)
            const response = await api.post(`/api/users/${selectedUser._id}/reset-password`, {
                newPassword: passwordToSet
            })

            if (response.data.success) {
                setNewPassword(response.data.data?.newPassword || passwordToSet)
                setMessage({
                    type: 'success',
                    text: `Đổi mật khẩu thành công cho "${selectedUser.fullName}"`
                })
                toast.success(`Đổi mật khẩu thành công cho "${selectedUser.fullName}"`)
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi đổi mật khẩu'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)

            setShowResetPasswordModal(false)
            setSelectedUser(null)
        } finally {
            setActionLoading(false)
        }
    }

    const handleBulkResetPasswordSubmit = async (e) => {
        if (e) e.preventDefault()
        if (!canManageUsers || selectedUserIds.length === 0) return

        const currentYear = new Date().getFullYear()
        const passwordToSet = bulkNewPassword?.trim() || `Cmc@${currentYear}`

        if (passwordToSet.length < 6) {
            toast.error('Mật khẩu phải có ít nhất 6 ký tự')
            return
        }

        try {
            setActionLoading(true)
            try {
                const res = await api.post('/api/users/bulk-reset-password', {
                    userIds: selectedUserIds,
                    newPassword: passwordToSet
                })
                if (res.data.success) {
                    toast.success(res.data.message || `Đổi mật khẩu thành công cho ${selectedUserIds.length} tài khoản`)
                }
            } catch (err) {
                for (const id of selectedUserIds) {
                    if (id !== currentUser?._id) {
                        await api.post(`/api/users/${id}/reset-password`, { newPassword: passwordToSet })
                    }
                }
                toast.success(`Đổi mật khẩu thành công cho ${selectedUserIds.length} tài khoản`)
            }

            setShowBulkResetPasswordModal(false)
            setSelectedUserIds([])
            fetchUsers()
        } catch (error) {
            console.error('Bulk reset password error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi đổi mật khẩu hàng loạt')
        } finally {
            setActionLoading(false)
        }
    }

    const handleApproveUser = async (user) => {
        if (!user || user.status !== 'pending') return

        try {
            setActionLoading(true)
            await api.patch(`/api/users/${user._id}/status`, { status: 'active' })
            setMessage({
                type: 'success',
                text: `Duyệt tài khoản "${user.fullName}" thành công`
            })
            toast.success(`Duyệt tài khoản "${user.fullName}" thành công`)

            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi duyệt tài khoản'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleBulkApprove = async () => {
        if (!canManageUsers || selectedUserIds.length === 0) return

        const pendingUsers = users.filter(user => selectedUserIds.includes(user._id) && user.status === 'pending')

        if (pendingUsers.length === 0) {
            setMessage({
                type: 'error',
                text: 'Không có tài khoản chờ duyệt trong danh sách đã chọn'
            })
            toast.error('Không có tài khoản chờ duyệt trong danh sách đã chọn')
            return
        }

        const confirmed = await confirmModal({
            title: 'Duyệt tài khoản hàng loạt',
            message: `Bạn có chắc chắn muốn duyệt kích hoạt ${pendingUsers.length} tài khoản đã chọn?`,
            confirmText: 'Duyệt kích hoạt',
            type: 'info'
        })
        if (!confirmed) return

        try {
            setActionLoading(true)
            for (const user of pendingUsers) {
                await api.patch(`/api/users/${user._id}/status`, { status: 'active' })
            }

            setMessage({
                type: 'success',
                text: `Duyệt thành công ${pendingUsers.length} tài khoản`
            })
            toast.success(`Duyệt thành công ${pendingUsers.length} tài khoản`)

            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi duyệt tài khoản hàng loạt'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleBulkLock = async () => {
        if (!canManageUsers || selectedUserIds.length === 0) return

        const usersToLock = users.filter(user => selectedUserIds.includes(user._id) && !user.isLockedByAdmin)

        if (usersToLock.length === 0) {
            setMessage({
                type: 'error',
                text: 'Không có tài khoản nào có thể khóa trong danh sách đã chọn'
            })
            toast.error('Không có tài khoản nào có thể khóa trong danh sách đã chọn')
            return
        }

        const confirmed = await confirmModal({
            title: 'Khóa tài khoản hàng loạt',
            message: `Bạn có chắc chắn muốn khóa ${usersToLock.length} tài khoản đã chọn?`,
            confirmText: 'Khóa tài khoản',
            type: 'warning'
        })
        if (!confirmed) return

        try {
            setActionLoading(true)
            for (const user of usersToLock) {
                await api.post(`/api/users/${user._id}/lock`, {
                    reason: 'Khóa hàng loạt từ danh sách người dùng'
                })
            }

            setMessage({
                type: 'success',
                text: `Khóa thành công ${usersToLock.length} tài khoản`
            })
            toast.success(`Khóa thành công ${usersToLock.length} tài khoản`)

            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi khóa tài khoản hàng loạt'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleBulkUnlock = async () => {
        if (!canManageUsers || selectedUserIds.length === 0) return

        const usersToUnlock = users.filter(user => selectedUserIds.includes(user._id) && user.isLockedByAdmin)

        if (usersToUnlock.length === 0) {
            setMessage({
                type: 'error',
                text: 'Không có tài khoản nào đang bị khóa trong danh sách đã chọn'
            })
            toast.error('Không có tài khoản nào đang bị khóa trong danh sách đã chọn')
            return
        }

        const confirmed = await confirmModal({
            title: 'Mở khóa tài khoản hàng loạt',
            message: `Bạn có chắc chắn muốn mở khóa ${usersToUnlock.length} tài khoản đã chọn?`,
            confirmText: 'Mở khóa',
            type: 'info'
        })
        if (!confirmed) return

        try {
            setActionLoading(true)
            for (const user of usersToUnlock) {
                await api.post(`/api/users/${user._id}/unlock`)
            }

            setMessage({
                type: 'success',
                text: `Mở khóa thành công ${usersToUnlock.length} tài khoản`
            })
            toast.success(`Mở khóa thành công ${usersToUnlock.length} tài khoản`)

            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi mở khóa tài khoản hàng loạt'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleBulkDelete = async () => {
        if (!canManageUsers || selectedUserIds.length === 0) return

        const usersToDelete = users.filter(user => selectedUserIds.includes(user._id))

        if (usersToDelete.length === 0) return

        const confirmed = await confirmModal({
            title: 'Xóa tài khoản hàng loạt',
            message: `Bạn có chắc chắn muốn xóa ${usersToDelete.length} tài khoản đã chọn? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa tài khoản',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            setActionLoading(true)
            for (const user of usersToDelete) {
                await api.delete(`/api/users/${user._id}`)
            }

            setMessage({
                type: 'success',
                text: `Xóa thành công ${usersToDelete.length} tài khoản`
            })
            toast.success(`Xóa thành công ${usersToDelete.length} tài khoản`)

            fetchUsers()
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi xóa tài khoản hàng loạt'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setActionLoading(false)
        }
    }

    const handleImportClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
            fileInputRef.current.click()
        }
    }

    const handleImportChange = (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        setPendingImportFile(file)
        setImportRoles(['reporter'])
        setShowImportRoleModal(true)
    }

    const handleCancelImport = () => {
        setShowImportRoleModal(false)
        setPendingImportFile(null)
    }

    const handleConfirmImport = async () => {
        if (!pendingImportFile) return

        if (!importRoles || importRoles.length === 0) {
            toast.error('Vui lòng chọn ít nhất một quyền cho tài khoản import')
            return
        }

        try {
            setImporting(true)
            const response = await usersMethods.bulkImport(pendingImportFile, {
                roles: importRoles,
                status: 'active'
            })

            if (response.data?.success) {
                const data = response.data?.data || {}
                const created = Number(data.created || 0)
                const duplicated = Number(data.updated || 0)
                const errors = Array.isArray(data.errors) ? data.errors : []

                setMessage({
                    type: 'success',
                    text: response.data.message || 'Import người dùng thành công'
                })
                if (errors.length > 0) {
                    toast.error(`${response.data.message || 'Import hoàn tất'} (${errors.length} lỗi)`, { duration: 8000 })
                } else {
                    toast.success(response.data.message || 'Import người dùng thành công', { duration: 6000 })
                }

                setImportSummary({
                    created,
                    duplicated,
                    failed: errors.length,
                    total: created + duplicated + errors.length
                })
                setImportErrors(errors)
                setShowImportResultModal(true)

                fetchUsers()
                setShowImportRoleModal(false)
                setPendingImportFile(null)
            } else {
                const msg = response.data?.message || 'Import người dùng thất bại'

                setMessage({
                    type: 'error',
                    text: msg
                })
                toast.error(msg)
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Lỗi khi import người dùng'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setImporting(false)
        }
    }

    const downloadTextFile = (content, filename) => {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.URL.revokeObjectURL(url)
    }

    const handleDownloadImportReport = () => {
        const summary = importSummary || {}
        const lines = [
            'BAO CAO KET QUA IMPORT NGUOI DUNG',
            `Thoi gian: ${new Date().toLocaleString('vi-VN')}`,
            '',
            `Tong: ${summary.total ?? 0}`,
            `Thanh cong (tao moi): ${summary.created ?? 0}`,
            `Trung (da cap nhat): ${summary.duplicated ?? 0}`,
            `That bai: ${summary.failed ?? 0}`
        ]

        downloadTextFile(lines.join('\n'), `import-users-report-${Date.now()}.txt`)
    }

    const handleDownloadImportErrors = () => {
        if (!Array.isArray(importErrors) || importErrors.length === 0) return
        downloadTextFile(importErrors.map((x) => String(x)).join('\n'), `import-users-errors-${Date.now()}.txt`)
    }

    const breadcrumbItems = [
        { name: 'Quản lý người dùng', icon: Users }
    ]

    if (isLoading) {
        return <Loading fullScreen />
    }

    const handleDownload = async (type) => {
        try {
            setDownloading(true)

            const apiCall = type === 'template' ? usersMethods.exportTemplate : usersMethods.export
            const response = await apiCall()

            const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = type === 'template' ? 'users_template.xlsx' : 'users_export.xlsx'
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        } catch (error) {
            console.error(error)
            const msg = error.response?.data?.message || 'Lỗi khi tải file người dùng'
            setMessage({
                type: 'error',
                text: msg
            })
            toast.error(msg)
        } finally {
            setDownloading(false)
        }
    }

    const canManageUsers =
        currentUser?.role === 'admin' ||
        currentUser?.roles?.includes('admin') ||
        currentUser?.role === 'manager' ||
        currentUser?.roles?.includes('manager')

    const renderRoles = (roles = []) => {
        if (!Array.isArray(roles)) return null

        return (
            <div className="flex flex-wrap gap-1 justify-center">
                {roles.map((role, index) => {
                    const info = ROLE_LABELS[role]
                    if (!info) return null

                    return (
                        <span
                            key={`${role}-${index}`}
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gradient-to-r ${info.color} text-white shadow-sm`}
                        >
                            {info.short && (
                                <span className="inline-flex sm:hidden w-4 h-4 rounded-full bg-white/20 items-center justify-center text-[10px] mr-1">
                                    {info.short}
                                </span>
                            )}
                            <span className="hidden sm:inline">{info.label}</span>
                        </span>
                    )
                })}
            </div>
        )
    }

    // Component Phân trang (Pagination) được tách ra để tái sử dụng trong List View và Grid View
    const Pagination = () => (
        <div className="bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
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
    );

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <div className="space-y-6">
                {/* Thông báo đã chuyển sang toast (react-hot-toast) */}

                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Quản lý người dùng"
                    icon={Users}
                    actions={canManageUsers && (
                        <>
                            <PageHeaderButton
                                variant="secondary"
                                icon={FileText}
                                label="File mẫu"
                                disabled={downloading}
                                onClick={() => handleDownload('template')}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Download}
                                label="Export"
                                disabled={downloading}
                                onClick={() => handleDownload('export')}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Upload}
                                label={importing ? 'Đang import...' : 'Import Excel'}
                                disabled={importing}
                                onClick={handleImportClick}
                            />
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Thêm người dùng"
                                onClick={() => setShowCreateModal(true)}
                            />
                        </>
                    )}
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={handleImportChange}
                />

                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40">
                    <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex-1 flex items-center gap-3">
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    placeholder="Tìm theo tên, email, phòng ban..."
                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500/60 bg-white dark:bg-slate-950 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <CustomSelect
                                value={roleFilter}
                                onChange={(nextValue) => setRoleFilter(String(nextValue || ''))}
                                placeholder="Tất cả vai trò"
                                options={Object.entries(ROLE_LABELS).map(([key, info]) => ({
                                    value: key,
                                    label: info?.label
                                })).filter((opt) => opt.value && opt.label)}
                                className="min-w-[140px]"
                            />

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
                                    className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 ${
                                        viewMode === 'list'
                                            ? 'bg-blue-50 dark:bg-white/5 text-blue-600 dark:text-slate-100'
                                            : 'bg-white dark:bg-slate-950 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                    }`}
                                >
                                    <List className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 border-l border-gray-200 dark:border-white/40 ${
                                        viewMode === 'grid'
                                            ? 'bg-blue-50 dark:bg-white/5 text-blue-600 dark:text-slate-100'
                                            : 'bg-white dark:bg-slate-950 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                    }`}
                                >
                                    <LayoutGrid className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {canManageUsers && selectedUserIds.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-white/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="text-sm text-gray-700 dark:text-slate-300">
                            Đã chọn <span className="font-bold text-sky-600 dark:text-sky-400">{selectedUserIds.length}</span> người dùng
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <PageHeaderButton
                                variant="secondary"
                                icon={Check}
                                label="Duyệt"
                                disabled={actionLoading}
                                onClick={handleBulkApprove}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Lock}
                                label="Khóa"
                                disabled={actionLoading}
                                onClick={handleBulkLock}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Unlock}
                                label="Mở khóa"
                                disabled={actionLoading}
                                onClick={handleBulkUnlock}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={Key}
                                label="Đổi mật khẩu"
                                disabled={actionLoading}
                                onClick={handleOpenBulkResetPassword}
                            />
                            <PageHeaderButton
                                variant="danger"
                                icon={Trash2}
                                label="Xóa"
                                disabled={actionLoading}
                                onClick={handleBulkDelete}
                            />
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-white/40 shadow-sm">
                        <Loading size="md" />
                    </div>
                ) : (
                    <>
                        {viewMode === 'list' ? (
                            // List View với Pagination nằm chung trong card
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse border border-gray-200 dark:border-white/5">
                                        {/* ... Table content ... */}
                                        <thead className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-900">
                                        <tr>
                                            <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 w-12 align-middle">
                                                <input
                                                    type="checkbox"
                                                    checked={users.length > 0 && users.every(user => isUserSelected(user._id))}
                                                    onChange={toggleSelectAllOnPage}
                                                    className="h-4 w-4 text-blue-600 rounded border-gray-300 dark:border-white/40 focus:ring-blue-500 bg-white dark:bg-slate-800"
                                                />
                                            </th>
                                            <th className="px-3 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 w-12 align-middle">
                                                STT
                                            </th>

                                            <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 dark:text-slate-300 uppercase border border-gray-200 dark:border-white/5 align-middle">
                                                <div className="flex items-center justify-center gap-1">
                                                    <span>Người dùng</span>
                                                    <SortDropdown
                                                        label="Người dùng"
                                                        currentSort={sortConfig}
                                                        onSort={handleSort}
                                                        options={[
                                                            { label: 'Tên (A-Z)', sortBy: 'fullName', sortOrder: 'asc' },
                                                            { label: 'Tên (Z-A)', sortBy: 'fullName', sortOrder: 'desc' },
                                                            { label: 'Mới nhất', sortBy: 'createdAt', sortOrder: 'desc' },
                                                            { label: 'Cũ nhất', sortBy: 'createdAt', sortOrder: 'asc' }
                                                        ]}
                                                    />
                                                </div>
                                            </th>
                                            <th className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/5">
                                                Liên hệ
                                            </th>
                                            <th className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/5">
                                                Vai trò
                                            </th>
                                            <th className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/5">
                                                Trạng thái
                                            </th>
                                            <th className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 font-medium border border-gray-200 dark:border-white/5 max-w-[160px] truncate">
                                                Phòng ban
                                            </th>
                                            {canManageUsers && (
                                                <th className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/5">
                                                    Thao tác
                                                </th>
                                            )}
                                        </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-100 dark:divide-white/5">
                                        {users.length > 0 ? (
                                            users.map((user, index) => (
                                                <tr key={user._id} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50 dark:hover:from-white/5 dark:hover:to-white/5 transition-all">
                                                    {/* ... User row content ... */}
                                                    <td className="px-3 py-4 text-center border border-gray-200 dark:border-white/5 align-middle">
                                                        <input
                                                            type="checkbox"
                                                            checked={isUserSelected(user._id)}
                                                            onChange={() => toggleSelectUser(user._id)}
                                                            className="h-4 w-4 text-blue-600 rounded border-gray-300 dark:border-white/40 focus:ring-blue-500 bg-white dark:bg-slate-800"
                                                        />
                                                    </td>
                                                    <td className="px-3 py-4 text-center text-sm text-gray-600 dark:text-slate-400 border border-gray-200 dark:border-white/5">
                                                        {(pagination.current - 1) * limit + index + 1}
                                                    </td>

                                                    <td className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/5">
                                                        <div className="flex items-center">
                                                            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm flex-shrink-0 overflow-hidden">
                                                                {user.avatar ? (
                                                                    <img
                                                                        src={user.avatar}
                                                                        alt={user.fullName || 'Avatar'}
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <span className="text-white font-bold text-sm">
                                                                        {user.fullName?.charAt(0).toUpperCase()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="ml-3">
                                                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">{user.fullName}</div>
                                                                <div className="text-sm text-gray-500 dark:text-slate-400">{user.position || 'Chưa cập nhật'}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap border border-gray-200 dark:border-white/5">
                                                        <div className="text-sm text-gray-900 dark:text-slate-200 font-medium">{user.email}</div>
                                                        <div className="text-sm text-gray-500 dark:text-slate-400">{user.phoneNumber || 'N/A'}</div>
                                                    </td>
                                                    <td className="px-4 py-4 align-middle border border-gray-200 dark:border-white/5">
                                                        {renderRoles(user.roles || [])}
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/5">
                                                        <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${
                                                            user.isLockedByAdmin ? STATUS_COLORS.suspended : STATUS_COLORS[user.status]
                                                        }`}>
                                                            {user.isLockedByAdmin ? STATUS_LABELS.suspended : STATUS_LABELS[user.status]}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-4 whitespace-nowrap text-center text-sm text-gray-600 dark:text-slate-400 font-medium border border-gray-200 dark:border-white/5 max-w-[160px] truncate">
                                                        {user.department || 'N/A'}
                                                    </td>
                                                    {canManageUsers && (
                                                        <td className="px-4 py-4 whitespace-nowrap text-center border border-gray-200 dark:border-white/5">
                                                            <div className="flex items-center justify-center gap-2">
                                                                <ActionButton
                                                                    icon={Eye}
                                                                    variant="default"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setSelectedUser(user)
                                                                        setShowDetailModal(true)
                                                                    }}
                                                                    title="Xem chi tiết"
                                                                />
                                                                <ActionButton
                                                                    icon={Edit}
                                                                    variant="edit"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setEditingUser(user)
                                                                        setShowEditModal(true)
                                                                    }}
                                                                    title="Chỉnh sửa"
                                                                />
                                                                <ActionButton
                                                                    icon={Key}
                                                                    variant="warning"
                                                                    size="sm"
                                                                    onClick={() => handleOpenSingleResetPassword(user)}
                                                                    title="Đổi mật khẩu"
                                                                />
                                                                <ActionButton
                                                                    icon={Check}
                                                                    variant="success"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        if (user.status === 'pending') {
                                                                            handleApproveUser(user)
                                                                        }
                                                                    }}
                                                                    disabled={user.status !== 'pending' || actionLoading}
                                                                    className={user.status !== 'pending' ? 'opacity-40 cursor-not-allowed' : ''}
                                                                    title={user.status === 'pending' ? 'Duyệt tài khoản' : 'Chỉ có thể duyệt tài khoản đang chờ xác nhận'}
                                                                />
                                                                {user.isLockedByAdmin ? (
                                                                    <ActionButton
                                                                        icon={Unlock}
                                                                        variant="success"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setSelectedUser(user)
                                                                            setShowUnlockModal(true)
                                                                        }}
                                                                        title="Mở khóa"
                                                                    />
                                                                ) : (
                                                                    <ActionButton
                                                                        icon={Lock}
                                                                        variant="purple"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setSelectedUser(user)
                                                                            setShowLockModal(true)
                                                                        }}
                                                                        title="Khóa"
                                                                    />
                                                                )}
                                                                <ActionButton
                                                                    icon={Trash2}
                                                                    variant="delete"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setSelectedUser(user)
                                                                        setShowDeleteModal(true)
                                                                    }}
                                                                    title="Xóa"
                                                                />
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={canManageUsers ? 8 : 7} className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-900">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <Users className="w-10 h-10 text-gray-300 dark:text-slate-600 mb-2" />
                                                        <p className="font-medium">Không có dữ liệu hiển thị</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination />
                            </div>
                        ) : (
                            // Grid View
                            <>
                                {users.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                                        {users.map((user) => (
                                            <div key={user._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group relative">
                                                {/* ... Grid item content ... */}
                                                {canManageUsers && (
                                                    <div className="absolute top-3 right-3 z-10 bg-white/80 dark:bg-slate-800/80 rounded-full p-1 shadow-sm">
                                                        <input
                                                            type="checkbox"
                                                            checked={isUserSelected(user._id)}
                                                            onChange={() => toggleSelectUser(user._id)}
                                                            className="h-4 w-4 text-blue-600 rounded border-gray-300 dark:border-white/40 focus:ring-blue-500 bg-white dark:bg-slate-800"
                                                        />
                                                    </div>
                                                )}
                                                <div className="p-6 flex-1">
                                                    <div className="flex items-start space-x-4 mb-6">
                                                        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 flex-shrink-0 overflow-hidden">
                                                            {user.avatar ? (
                                                                <img
                                                                    src={user.avatar}
                                                                    alt={user.fullName || 'Avatar'}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <span className="text-white font-bold text-2xl">
                                                                    {user.fullName?.charAt(0).toUpperCase()}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 line-clamp-2" title={user.fullName}>
                                                                {user.fullName}
                                                            </h3>
                                                            <div className="text-sm text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1 mt-1 mb-2">
                                                                <Briefcase className="w-3 h-3" />
                                                                <span className="truncate">{user.position || 'Chưa cập nhật'}</span>
                                                            </div>
                                                            <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full border ${
                                                                user.isLockedByAdmin ? STATUS_COLORS.suspended : STATUS_COLORS[user.status]
                                                            }`}>
                                                                {user.isLockedByAdmin ? STATUS_LABELS.suspended : STATUS_LABELS[user.status]}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-3">
                                                        <div className="flex items-center text-sm text-gray-600 dark:text-slate-400 p-2.5 bg-gray-50 dark:bg-white/5 rounded-xl group-hover:bg-blue-50/50 dark:group-hover:bg-blue-500/10 transition-colors">
                                                            <Mail className="w-4 h-4 mr-3 text-blue-500 dark:text-blue-400 shrink-0" />
                                                            <span className="truncate font-medium">{user.email}</span>
                                                        </div>
                                                        <div className="flex items-center text-sm text-gray-600 dark:text-slate-400 p-2.5 bg-gray-50 dark:bg-white/5 rounded-xl group-hover:bg-blue-50/50 dark:group-hover:bg-blue-500/10 transition-colors">
                                                            <Phone className="w-4 h-4 mr-3 text-green-500 dark:text-green-400 shrink-0" />
                                                            <span className="font-medium">{user.phoneNumber || 'Chưa có SĐT'}</span>
                                                        </div>
                                                        <div className="flex items-center text-sm text-gray-600 dark:text-slate-400 p-2.5 bg-gray-50 dark:bg-white/5 rounded-xl group-hover:bg-blue-50/50 dark:group-hover:bg-blue-500/10 transition-colors">
                                                            <Building className="w-4 h-4 mr-3 text-purple-500 dark:text-purple-400 shrink-0" />
                                                            <span className="font-medium">{user.department || 'Chưa có phòng ban'}</span>
                                                        </div>

                                                        <div className="pt-3 border-t border-gray-100 dark:border-white/40 mt-3">
                                                            <div className="text-xs text-gray-500 dark:text-slate-400 mb-2 font-semibold uppercase tracking-wider">Vai trò</div>
                                                            {renderRoles(user.roles || [])}
                                                        </div>
                                                    </div>
                                                </div>

                                                {canManageUsers && (
                                                    <div className="px-6 py-4 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/40 rounded-b-2xl">
                                                        <div className="flex gap-2 w-full justify-between">
                                                            <ActionButton
                                                                icon={Eye}
                                                                variant="default"
                                                                size="md"
                                                                className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                onClick={() => {
                                                                    setSelectedUser(user)
                                                                    setShowDetailModal(true)
                                                                }}
                                                                title="Xem chi tiết"
                                                            />
                                                            <ActionButton
                                                                icon={Edit}
                                                                variant="edit"
                                                                size="md"
                                                                className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                onClick={() => {
                                                                    setEditingUser(user)
                                                                    setShowEditModal(true)
                                                                }}
                                                                title="Chỉnh sửa"
                                                            />
                                                                <ActionButton
                                                                    icon={Key}
                                                                    variant="warning"
                                                                    size="md"
                                                                    className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                    onClick={() => handleOpenSingleResetPassword(user)}
                                                                    title="Đổi mật khẩu"
                                                                />
                                                            <ActionButton
                                                                icon={Check}
                                                                variant="success"
                                                                size="md"
                                                                className={`flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow ${user.status !== 'pending' ? 'opacity-40 cursor-not-allowed' : ''}`}
                                                                onClick={() => {
                                                                    if (user.status === 'pending') {
                                                                        handleApproveUser(user)
                                                                    }
                                                                }}
                                                                disabled={user.status !== 'pending' || actionLoading}
                                                                title={user.status === 'pending' ? 'Duyệt tài khoản' : 'Chỉ có thể duyệt tài khoản đang chờ xác nhận'}
                                                            />
                                                            {user.isLockedByAdmin ? (
                                                                <ActionButton
                                                                    icon={Unlock}
                                                                    variant="success"
                                                                    size="md"
                                                                    className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                    onClick={() => {
                                                                        setSelectedUser(user)
                                                                        setShowUnlockModal(true)
                                                                    }}
                                                                    title="Mở khóa"
                                                                />
                                                            ) : (
                                                                <ActionButton
                                                                    icon={Lock}
                                                                    variant="purple"
                                                                    size="md"
                                                                    className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                    onClick={() => {
                                                                        setSelectedUser(user)
                                                                        setShowLockModal(true)
                                                                    }}
                                                                    title="Khóa"
                                                                />
                                                            )}
                                                            <ActionButton
                                                                icon={Trash2}
                                                                variant="delete"
                                                                size="md"
                                                                className="flex-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 shadow-sm hover:shadow"
                                                                onClick={() => {
                                                                    setSelectedUser(user)
                                                                    setShowDeleteModal(true)
                                                                }}
                                                                title="Xóa"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/40 rounded-xl">
                                        <Users className="w-12 h-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                                        <p className="text-gray-500 dark:text-slate-400 font-medium">Không có dữ liệu hiển thị.</p>
                                    </div>
                                )}
                                {/* Pagination cho Grid view nằm riêng */}
                                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-white/40 overflow-hidden mt-6">
                                    <Pagination />
                                </div>
                            </>
                        )}
                    </>
                )}

                {/* Modal imports ... (giữ nguyên) */}
                {mounted && typeof document !== 'undefined' && showImportRoleModal &&
                    createPortal(
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/70 backdrop-blur-sm">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg mx-4 overflow-hidden shadow-2xl">
                                <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-slate-800 dark:to-slate-900 text-white flex items-center justify-between">
                                    <div>
                                        <h2 className="text-lg font-bold">Chọn vai trò cho tài khoản import</h2>
                                        <p className="text-xs text-blue-100 dark:text-slate-300 mt-1">
                                            Các tài khoản mới sẽ được tạo ở trạng thái <span className="font-semibold">Hoạt động</span> với vai trò bạn chọn bên dưới.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleCancelImport}
                                        className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="px-6 py-5 space-y-5">
                                    <div>
                                        <p className="text-sm font-medium text-gray-800 dark:text-slate-200 mb-2">Chọn 1 hoặc nhiều vai trò áp dụng cho các tài khoản trong file:</p>
                                        <div className="flex flex-wrap gap-2">
                                            {Object.entries(ROLE_LABELS).map(([key, info]) => {
                                                const active = importRoles.includes(key)
                                                return (
                                                    <button
                                                        key={key}
                                                        type="button"
                                                        onClick={() =>
                                                            setImportRoles(prev =>
                                                                prev.includes(key)
                                                                    ? prev.filter(r => r !== key)
                                                                    : [...prev, key]
                                                            )
                                                        }
                                                        className={`flex items-center px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                                                            active
                                                                ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-500/30 shadow-sm'
                                                                : 'bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-white/40 hover:bg-gray-100 dark:hover:bg-white/10'
                                                        }`}
                                                    >
                                                        <span className={`w-5 h-5 rounded-full mr-1.5 flex items-center justify-center text-[11px] text-white bg-gradient-to-r ${info.color}`}>
                                                            {info.short}
                                                        </span>
                                                        <span>{info.label}</span>
                                                    </button>
                                                )
                                            })}
                                        </div>

                                    </div>

                                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100 dark:border-white/40 mt-2">
                                        <button
                                            type="button"
                                            onClick={handleCancelImport}
                                            className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-800"
                                            disabled={importing}
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleConfirmImport}
                                            disabled={importing}
                                            className="px-4 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md hover:shadow-lg disabled:opacity-60 flex items-center gap-2"
                                        >
                                            {importing && <RefreshCw className="w-4 h-4 animate-spin" />}
                                            <span>{importing ? 'Đang import...' : 'Xác nhận import'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                {mounted && typeof document !== 'undefined' && showImportResultModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40 overflow-hidden">
                                <div className="bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-slate-800 dark:to-slate-900 px-6 py-4 text-white flex items-center justify-between">
                                    <div>
                                        <h3 className="text-lg font-bold">Kết quả import người dùng</h3>
                                        <p className="text-xs text-blue-100 dark:text-slate-300 mt-1">
                                            Trùng = Email đã tồn tại (hệ thống sẽ cập nhật thông tin)
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowImportResultModal(false)
                                            setImportSummary(null)
                                            setImportErrors([])
                                        }}
                                        className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="px-6 py-5 space-y-5">
                                    <div className="rounded-xl border border-gray-100 dark:border-white/40 overflow-hidden">
                                        <div className="divide-y divide-gray-100 dark:divide-white/40">
                                            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-white/5">
                                                <div className="text-sm font-semibold text-gray-800 dark:text-slate-200">Tổng</div>
                                                <div className="text-sm font-bold text-gray-900 dark:text-slate-100">{importSummary?.total ?? 0}</div>
                                            </div>
                                            <div className="flex items-center justify-between px-4 py-3">
                                                <div className="text-sm font-semibold text-green-700 dark:text-green-300">Thành công (tạo mới)</div>
                                                <div className="text-sm font-bold text-green-800 dark:text-green-200">{importSummary?.created ?? 0}</div>
                                            </div>
                                            <div className="flex items-center justify-between px-4 py-3 bg-gray-50/60 dark:bg-white/5">
                                                <div className="text-sm font-semibold text-blue-700 dark:text-blue-300">Trùng (đã cập nhật)</div>
                                                <div className="text-sm font-bold text-blue-800 dark:text-blue-200">{importSummary?.duplicated ?? 0}</div>
                                            </div>
                                            <div className="flex items-center justify-between px-4 py-3">
                                                <div className="text-sm font-semibold text-red-700 dark:text-red-300">Thất bại</div>
                                                <div className="text-sm font-bold text-red-800 dark:text-red-200">{importSummary?.failed ?? 0}</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <button
                                            type="button"
                                            onClick={handleDownloadImportReport}
                                            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 font-semibold hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-sm"
                                        >
                                            <Download className="w-4 h-4" />
                                            <span>Tải báo cáo</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDownloadImportErrors}
                                            disabled={!Array.isArray(importErrors) || importErrors.length === 0}
                                            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 font-semibold hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <FileText className="w-4 h-4" />
                                            <span>Tải danh sách lỗi</span>
                                        </button>
                                    </div>

                                    {Array.isArray(importErrors) && importErrors.length > 0 && (
                                        <div className="rounded-xl border border-gray-100 dark:border-white/40 overflow-hidden">
                                            <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/40 flex items-center gap-2">
                                                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                                                <div className="text-sm font-semibold text-gray-800 dark:text-slate-200">Danh sách lỗi</div>
                                            </div>
                                            <div className="max-h-72 overflow-auto px-4 py-3">
                                                <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700 dark:text-slate-300">
                                                    {importErrors.map((err, idx) => (
                                                        <li key={idx}>{String(err)}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100 dark:border-white/40">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowImportResultModal(false)
                                                setImportSummary(null)
                                                setImportErrors([])
                                            }}
                                            className="px-5 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-200 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-sm"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                {/* Other modals ... (giữ nguyên) */}
                {/* Modal Chi tiết người dùng */}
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

                {/* Modal Chỉnh sửa người dùng */}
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
                {mounted && typeof document !== 'undefined' && showDeleteModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                                <div className="flex items-start space-x-4 mb-6">
                                    <div className="w-12 h-12 bg-red-100 dark:bg-red-500/10 rounded-xl flex items-center justify-center">
                                        <AlertCircle className="w-7 h-7 text-red-600 dark:text-red-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Xác nhận xóa</h3>
                                        <p className="text-gray-600 dark:text-slate-400">
                                            Bạn có chắc chắn muốn xóa người dùng <strong className="text-gray-900 dark:text-slate-100">{selectedUser?.fullName}</strong>?
                                            Hành động này không thể hoàn tác.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-3 justify-end">
                                    <button
                                        onClick={() => {
                                            setShowDeleteModal(false)
                                            setSelectedUser(null)
                                        }}
                                        disabled={actionLoading}
                                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-medium"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        onClick={handleDelete}
                                        disabled={actionLoading}
                                        className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all font-medium"
                                    >
                                        {actionLoading ? 'Đang xóa...' : 'Xóa'}
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                {mounted && typeof document !== 'undefined' && showLockModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                                <div className="flex items-start space-x-4 mb-6">
                                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-500/10 rounded-xl flex items-center justify-center">
                                        <Lock className="w-7 h-7 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Khóa tài khoản</h3>
                                        <p className="text-gray-600 dark:text-slate-400 mb-4">
                                            Khóa tài khoản <strong className="text-gray-900 dark:text-slate-100">{selectedUser?.fullName}</strong>?
                                            Người dùng sẽ không thể đăng nhập.
                                        </p>
                                        <textarea
                                            value={lockReason}
                                            onChange={(e) => setLockReason(e.target.value)}
                                            placeholder="Lý do khóa (tùy chọn)"
                                            className="w-full px-4 py-3 border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                            rows={3}
                                        />
                                    </div>
                                </div>
                                <div className="flex gap-3 justify-end">
                                    <button
                                        onClick={() => {
                                            setShowLockModal(false)
                                            setSelectedUser(null)
                                            setLockReason('')
                                        }}
                                        disabled={actionLoading}
                                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-medium"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        onClick={handleLock}
                                        disabled={actionLoading}
                                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-sky-500 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all font-medium"
                                    >
                                        {actionLoading ? 'Đang khóa...' : 'Khóa tài khoản'}
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                {mounted && typeof document !== 'undefined' && showUnlockModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-transparent dark:border-white/40">
                                <div className="flex items-start space-x-4 mb-6">
                                    <div className="w-12 h-12 bg-green-100 dark:bg-green-500/10 rounded-xl flex items-center justify-center">
                                        <Unlock className="w-7 h-7 text-green-600 dark:text-green-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2">Mở khóa tài khoản</h3>
                                        <p className="text-gray-600 dark:text-slate-400">
                                            Mở khóa tài khoản <strong className="text-gray-900 dark:text-slate-100">{selectedUser?.fullName}</strong>?
                                            Người dùng sẽ có thể đăng nhập lại.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-3 justify-end">
                                    <button
                                        onClick={() => {
                                            setShowUnlockModal(false)
                                            setSelectedUser(null)
                                        }}
                                        disabled={actionLoading}
                                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-medium"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        onClick={handleUnlock}
                                        disabled={actionLoading}
                                        className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all font-medium"
                                    >
                                        {actionLoading ? 'Đang mở khóa...' : 'Mở khóa'}
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                {mounted && typeof document !== 'undefined' && showResetPasswordModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-gray-100 dark:border-white/40">
                                <div className="flex items-start space-x-4 mb-4">
                                    <div className="w-12 h-12 bg-sky-100 dark:bg-sky-500/10 rounded-xl flex items-center justify-center shrink-0">
                                        <Key className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">Đổi mật khẩu</h3>
                                        <p className="text-xs text-gray-500 dark:text-slate-400">
                                            Người dùng: <strong className="text-gray-900 dark:text-slate-100">{selectedUser?.fullName}</strong> ({selectedUser?.email})
                                        </p>
                                    </div>
                                </div>

                                {newPassword ? (
                                    <div className="space-y-4 mb-2">
                                        <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-200 dark:border-emerald-500/30 rounded-xl">
                                            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                                                Mật khẩu mới đã được cập nhật thành công:
                                            </p>
                                            <div className="flex items-center justify-between mt-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-500/20">
                                                <code className="text-base font-mono font-bold text-emerald-700 dark:text-emerald-300">
                                                    {showNewPassword ? newPassword : '••••••••'}
                                                </code>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                                    className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/20 rounded transition-all"
                                                >
                                                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex justify-end pt-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowResetPasswordModal(false)
                                                    setSelectedUser(null)
                                                    setNewPassword('')
                                                }}
                                                className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-semibold transition-all shadow-sm"
                                            >
                                                Hoàn tất
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4 mb-2">
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                                Mật khẩu mới <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showSingleResetPassword ? 'text' : 'password'}
                                                    value={singleResetPasswordInput}
                                                    onChange={(e) => setSingleResetPasswordInput(e.target.value)}
                                                    placeholder={`Cmc@${new Date().getFullYear()}`}
                                                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border-2 border-gray-200 dark:border-white/20 focus:border-sky-500 focus:outline-none text-sm bg-white dark:bg-slate-950 dark:text-slate-100 font-mono"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowSingleResetPassword(!showSingleResetPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
                                                >
                                                    {showSingleResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-gray-500 dark:text-slate-400">
                                                Mặc định năm {new Date().getFullYear()}:
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setSingleResetPasswordInput(`Cmc@${new Date().getFullYear()}`)}
                                                className="font-mono font-bold text-sky-600 dark:text-sky-400 hover:underline"
                                            >
                                                Cmc@{new Date().getFullYear()}
                                            </button>
                                        </div>

                                        <div className="flex gap-3 justify-end pt-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowResetPasswordModal(false)
                                                    setSelectedUser(null)
                                                    setSingleResetPasswordInput('')
                                                }}
                                                disabled={actionLoading}
                                                className="px-5 py-2.5 text-sm text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-medium"
                                            >
                                                Hủy
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleResetPassword}
                                                disabled={actionLoading}
                                                className="px-5 py-2.5 text-sm bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl transition-all font-semibold shadow-sm hover:shadow disabled:opacity-50 flex items-center gap-1.5"
                                            >
                                                {actionLoading ? 'Đang đổi...' : 'Đổi mật khẩu'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>,
                        document.body
                    )}

                {mounted && typeof document !== 'undefined' && showBulkResetPasswordModal &&
                    createPortal(
                        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-gray-100 dark:border-white/40">
                                <div className="flex items-start space-x-4 mb-4">
                                    <div className="w-12 h-12 bg-sky-100 dark:bg-sky-500/10 rounded-xl flex items-center justify-center shrink-0">
                                        <Key className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">Đổi mật khẩu chung</h3>
                                        <p className="text-xs text-gray-500 dark:text-slate-400">
                                            Áp dụng cho <strong className="text-sky-600 dark:text-sky-400 font-semibold">{selectedUserIds.length}</strong> tài khoản đã chọn
                                        </p>
                                    </div>
                                </div>

                                <div className="mb-4 p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10 max-h-28 overflow-y-auto">
                                    <div className="flex flex-wrap gap-1.5">
                                        {users.filter(u => selectedUserIds.includes(u._id)).slice(0, 6).map(u => (
                                            <span key={u._id} className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 truncate max-w-[150px]">
                                                {u.fullName}
                                            </span>
                                        ))}
                                        {selectedUserIds.length > 6 && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 font-medium">
                                                +{selectedUserIds.length - 6} khác
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3 mb-6">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                                            Mật khẩu mới chung <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showBulkNewPassword ? 'text' : 'password'}
                                                value={bulkNewPassword}
                                                onChange={(e) => setBulkNewPassword(e.target.value)}
                                                placeholder={`Cmc@${new Date().getFullYear()}`}
                                                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border-2 border-gray-200 dark:border-white/20 focus:border-sky-500 focus:outline-none text-sm bg-white dark:bg-slate-950 dark:text-slate-100 font-mono"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowBulkNewPassword(!showBulkNewPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
                                            >
                                                {showBulkNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-gray-500 dark:text-slate-400">
                                            Mặc định năm {new Date().getFullYear()}:
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setBulkNewPassword(`Cmc@${new Date().getFullYear()}`)}
                                            className="font-mono font-bold text-sky-600 dark:text-sky-400 hover:underline"
                                        >
                                            Cmc@{new Date().getFullYear()}
                                        </button>
                                    </div>

                                    <p className="text-[11px] text-gray-500 dark:text-slate-400 leading-relaxed bg-amber-50 dark:bg-amber-500/10 p-2.5 rounded-lg border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300">
                                        ⚠️ Sau khi đổi, các người dùng sẽ đăng nhập bằng mật khẩu này và được yêu cầu đổi mật khẩu mới ở lần đăng nhập tiếp theo.
                                    </p>
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowBulkResetPasswordModal(false)
                                            setBulkNewPassword('')
                                        }}
                                        disabled={actionLoading}
                                        className="px-5 py-2.5 text-sm text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all font-medium"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBulkResetPasswordSubmit}
                                        disabled={actionLoading}
                                        className="px-5 py-2.5 text-sm bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl transition-all font-semibold shadow-sm hover:shadow disabled:opacity-50 flex items-center gap-1.5"
                                    >
                                        {actionLoading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                <CreateUserModal
                    isOpen={showCreateModal}
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        fetchUsers()
                    }}
                />
            </div>
        </Layout>
    )
}