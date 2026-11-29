import React, { useState, useEffect } from 'react'
import {
    BookOpen,
    Folder,
    FolderOpen,
    FileText,
    Plus,
    Trash2,
    Edit3,
    ChevronDown,
    ChevronRight,
    ArrowUp,
    ArrowDown,
    Save,
    RefreshCw,
    Eye,
    ExternalLink,
    HelpCircle,
    Check,
    AlertCircle,
    Image as ImageIcon,
    Video,
    Sparkles,
    Loader2,
    Info,
    CornerDownRight,
    Layers,
    X,
    CheckCircle2
} from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import Layout from '../common/Layout'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import { confirmModal } from '../common/ConfirmModal'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

export default function GuideConfigManager() {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [tree, setTree] = useState([])
    const [rawItems, setRawItems] = useState([])

    // Active selected item for inspection/editing
    const [selectedItemId, setSelectedItemId] = useState(null)
    const [formData, setFormData] = useState(null)

    // Expand/collapse state of parent folders: { [id]: boolean }
    const [expandedFolders, setExpandedFolders] = useState({})

    // Modal state for adding a new item (root or sub-item)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [createParentId, setCreateParentId] = useState(null) // null = root, string = child of parent
    const [createTitle, setCreateTitle] = useState('')

    // Modal state for renaming an item
    const [showRenameModal, setShowRenameModal] = useState(false)
    const [renameItemId, setRenameItemId] = useState(null)
    const [renameTitle, setRenameTitle] = useState('')

    // Fetch guide data from backend
    const fetchGuides = async () => {
        try {
            setLoading(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await axios.get(`${API_BASE}/api/user-guide`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                const fetchedTree = res.data.tree || []
                const fetchedItems = res.data.data || []
                setTree(fetchedTree)
                setRawItems(fetchedItems)

                // Expand all folders by default
                const initExpanded = {}
                const markExpanded = (nodes) => {
                    nodes.forEach(n => {
                        if (n.children && n.children.length > 0) {
                            initExpanded[n._id] = true
                            markExpanded(n.children)
                        }
                    })
                }
                markExpanded(fetchedTree)
                setExpandedFolders(prev => ({ ...initExpanded, ...prev }))

                // Sync selected item
                if (fetchedItems.length > 0) {
                    if (!selectedItemId || !fetchedItems.some(it => it._id === selectedItemId)) {
                        // Pick first leaf item or first root item
                        const firstLeaf = fetchedItems.find(it => {
                            const hasChildren = fetchedItems.some(child => child.parentId === it._id)
                            return !hasChildren
                        }) || fetchedItems[0]
                        selectItem(firstLeaf, fetchedItems)
                    } else {
                        const current = fetchedItems.find(it => it._id === selectedItemId)
                        if (current) selectItem(current, fetchedItems)
                    }
                } else {
                    setSelectedItemId(null)
                    setFormData(null)
                }
            }
        } catch (error) {
            console.error('Lỗi khi tải cấu hình HDSD:', error)
            toast.error('Không thể kết nối đến máy chủ CSDL hướng dẫn sử dụng')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchGuides()
    }, [])

    const selectItem = (item, itemsList = rawItems) => {
        if (!item) return
        setSelectedItemId(item._id)

        // Check if item has children
        const hasChildren = itemsList.some(child => String(child.parentId) === String(item._id))
        const childItems = itemsList.filter(child => String(child.parentId) === String(item._id))

        setFormData({
            ...JSON.parse(JSON.stringify(item)),
            hasChildren,
            childItems,
            content: {
                role: item.content?.role || 'Tất cả người dùng',
                account: item.content?.account || 'Tài khoản người dùng',
                path: item.content?.path || '',
                summary: item.content?.summary || '',
                operation: item.content?.operation || '',
                steps: item.content?.steps || [],
                tip: item.content?.tip || '',
                image: {
                    title: item.content?.image?.title || '',
                    caption: item.content?.image?.caption || '',
                    url: item.content?.image?.url || ''
                },
                video: {
                    title: item.content?.video?.title || '',
                    duration: item.content?.video?.duration || '',
                    url: item.content?.video?.url || '',
                    placeholderText: item.content?.video?.placeholderText || ''
                }
            }
        })
    }

    const toggleFolder = (itemId) => {
        setExpandedFolders(prev => ({
            ...prev,
            [itemId]: !prev[itemId]
        }))
    }

    // Save active guide content
    const handleSaveContent = async () => {
        if (!formData) return
        try {
            setSaving(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const payload = {
                title: formData.title,
                status: formData.status || 'active',
                content: formData.content
            }

            const res = await axios.put(`${API_BASE}/api/user-guide/${formData._id}`, payload, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                toast.success('Đã lưu cấu hình nội dung thành công!')
                await fetchGuides()
            }
        } catch (error) {
            console.error('Lỗi khi lưu cấu hình:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi lưu cấu hình vào CSDL')
        } finally {
            setSaving(false)
        }
    }

    // Open create modal
    const handleOpenCreateModal = (parentId = null) => {
        setCreateParentId(parentId)
        setCreateTitle('')
        setShowCreateModal(true)
    }

    // Submit create
    const handleCreateSubmit = async (e) => {
        e.preventDefault()
        if (!createTitle.trim()) {
            toast.error('Vui lòng nhập tên mục hướng dẫn')
            return
        }

        try {
            setSaving(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const payload = {
                title: createTitle.trim(),
                parentId: createParentId,
                status: 'active',
                content: {
                    role: 'Tất cả người dùng',
                    account: 'Tài khoản người dùng',
                    path: 'Trang chủ',
                    summary: '',
                    operation: '',
                    steps: ['Bước 1: Truy cập hệ thống', 'Bước 2: Thực hiện thao tác nghiệp vụ'],
                    tip: '',
                    image: { url: '', title: '', caption: '' },
                    video: { url: '', title: '', duration: '', placeholderText: '' }
                }
            }

            const res = await axios.post(`${API_BASE}/api/user-guide`, payload, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                toast.success('Đã thêm mục mới thành công!')
                setShowCreateModal(false)
                setCreateTitle('')
                if (createParentId) {
                    setExpandedFolders(prev => ({ ...prev, [createParentId]: true }))
                }
                await fetchGuides()
                if (res.data.data?._id) {
                    setSelectedItemId(res.data.data._id)
                }
            }
        } catch (error) {
            console.error('Lỗi tạo mục:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tạo mục mới')
        } finally {
            setSaving(false)
        }
    }

    // Open rename modal
    const handleOpenRename = (item) => {
        setRenameItemId(item._id)
        setRenameTitle(item.title)
        setShowRenameModal(true)
    }

    // Submit rename
    const handleRenameSubmit = async (e) => {
        e.preventDefault()
        if (!renameTitle.trim()) {
            toast.error('Vui lòng nhập tên mục')
            return
        }

        try {
            setSaving(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await axios.put(`${API_BASE}/api/user-guide/${renameItemId}`, {
                title: renameTitle.trim()
            }, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                toast.success('Đã đổi tên mục thành công!')
                setShowRenameModal(false)
                await fetchGuides()
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi đổi tên')
        } finally {
            setSaving(false)
        }
    }

    // Delete item
    const handleDeleteItem = async (item) => {
        const hasChildren = rawItems.some(it => String(it.parentId) === String(item._id))
        const msg = hasChildren
            ? `Mục "${item.title}" có chứa các mục con bên trong! Xóa mục này sẽ đồng thời xóa toàn bộ các mục con. Bạn có chắc chắn muốn xóa?`
            : `Bạn có chắc chắn muốn xóa mục "${item.title}" khỏi CSDL?`

        const confirmed = await confirmModal({
            title: 'Xác nhận xóa mục hướng dẫn',
            message: msg,
            confirmText: 'Xóa mục này',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            setSaving(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await axios.delete(`${API_BASE}/api/user-guide/${item._id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                toast.success(res.data.message || 'Đã xóa mục thành công!')
                await fetchGuides()
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Lỗi khi xóa mục')
        } finally {
            setSaving(false)
        }
    }

    // Move item up / down
    const handleMoveItem = async (item, direction) => {
        const parentId = item.parentId || null
        const siblings = rawItems
            .filter(it => (it.parentId || null) === parentId)
            .sort((a, b) => (a.order || 0) - (b.order || 0))

        const currentIndex = siblings.findIndex(s => s._id === item._id)
        if (currentIndex === -1) return

        const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
        if (targetIndex < 0 || targetIndex >= siblings.length) return

        const currentItem = siblings[currentIndex]
        const targetItem = siblings[targetIndex]

        const reorderPayload = [
            { _id: currentItem._id, order: targetItem.order, parentId },
            { _id: targetItem._id, order: currentItem.order, parentId }
        ]

        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            await axios.post(`${API_BASE}/api/user-guide/reorder`, { items: reorderPayload }, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })
            await fetchGuides()
        } catch (error) {
            toast.error('Lỗi khi sắp xếp thứ tự')
        }
    }

    // Clear all guides
    const handleClearAll = async () => {
        const confirmed = await confirmModal({
            title: 'CẢNH BÁO: Xóa toàn bộ HDSD',
            message: 'Thao tác này sẽ xóa toàn bộ cây danh mục và nội dung HDSD trong CSDL. Bạn có chắc chắn muốn xóa sạch?',
            confirmText: 'Xóa toàn bộ',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            setLoading(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await axios.delete(`${API_BASE}/api/user-guide/clear/all`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                toast.success('Đã xóa sạch dữ liệu HDSD thành công!')
                await fetchGuides()
            }
        } catch (error) {
            toast.error('Lỗi khi xóa toàn bộ dữ liệu')
        } finally {
            setLoading(false)
        }
    }

    // Steps handlers
    const handleAddStep = () => {
        if (!formData) return
        const currentSteps = formData.content?.steps || []
        const newSteps = [...currentSteps, `Bước ${currentSteps.length + 1}: Thao tác tiếp theo...`]
        setFormData({
            ...formData,
            content: { ...formData.content, steps: newSteps }
        })
    }

    const handleStepChange = (idx, value) => {
        const currentSteps = [...(formData.content?.steps || [])]
        currentSteps[idx] = value
        setFormData({
            ...formData,
            content: { ...formData.content, steps: currentSteps }
        })
    }

    const handleRemoveStep = (idx) => {
        const currentSteps = [...(formData.content?.steps || [])]
        currentSteps.splice(idx, 1)
        setFormData({
            ...formData,
            content: { ...formData.content, steps: currentSteps }
        })
    }

    const breadcrumbs = [
        { name: 'Hệ thống', href: '/dashboard' },
        { name: 'Cấu hình HDSD' }
    ]

    return (
        <Layout breadcrumbs={breadcrumbs}>
            <div className="space-y-6 pb-24">
                {/* Header thanh tiêu đề chuẩn PageHeader */}
                <PageHeader
                    title="Cấu hình HDSD"
                    icon={BookOpen}
                    subtitle="Quản lý cây menu linh hoạt & nội dung hướng dẫn sử dụng hệ thống"
                    actions={
                        <>
                            <PageHeaderButton
                                variant="primary"
                                icon={Plus}
                                label="Thêm mục mới"
                                onClick={() => handleOpenCreateModal(null)}
                            />
                            <PageHeaderButton
                                variant="secondary"
                                icon={RefreshCw}
                                label="Làm mới"
                                onClick={fetchGuides}
                            />
                            {rawItems.length > 0 && (
                                <PageHeaderButton
                                    variant="danger"
                                    icon={Trash2}
                                    label="Xóa tất cả"
                                    onClick={handleClearAll}
                                />
                            )}
                            <a
                                href="/guide"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold border-2 border-emerald-500 hover:border-emerald-600 bg-white dark:bg-slate-900 text-emerald-600 hover:text-emerald-700 shadow-xs hover:shadow-sm transition-all"
                            >
                                <Eye className="w-4 h-4" />
                                <span>Xem trang HDSD</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        </>
                    }
                />

                {loading ? (
                    <div className="py-24 flex flex-col items-center justify-center space-y-3">
                        <Loader2 className="w-10 h-10 animate-spin text-sky-600" />
                        <span className="text-sm font-bold text-slate-500">Đang tải dữ liệu HDSD từ CSDL...</span>
                    </div>
                ) : (
                    /* Layout 2 cột: Cột trái Cây Menu linh hoạt, Cột phải Trình cấu hình */
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                        {/* ===================== CỘT TRÁI (QUẢN LÝ CÂY MENU) ===================== */}
                        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <Layers className="w-4 h-4 text-sky-600" />
                                        <span className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                                            Cây Menu HDSD ({rawItems.length} mục)
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenCreateModal(null)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 transition-colors"
                                        title="Thêm mục ở cấp cao nhất"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Thêm mục</span>
                                    </button>
                                </div>

                                {/* Gợi ý thông minh */}
                                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                                    <p className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                                        <Info className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                                        <span>Quy tắc hiển thị menu:</span>
                                    </p>
                                    <p>• <b>Mục đơn</b>: Cấu hình trực tiếp nội dung bài viết.</p>
                                    <p>• <b>Thêm mục con</b>: Mục sẽ tự biến thành <b>Thư mục</b> mở rộng/thu gọn (như Sidebar), nội dung sẽ cấu hình trong từng mục con.</p>
                                </div>

                                {/* Danh sách Cây Menu */}
                                <div className="space-y-2 pt-3">
                                    {tree.length === 0 ? (
                                        <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-800 space-y-3">
                                            <div className="w-10 h-10 rounded-full bg-sky-50 dark:bg-sky-950/50 text-sky-600 mx-auto flex items-center justify-center">
                                                <BookOpen className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Chưa có mục hướng dẫn nào</p>
                                                <p className="text-[11px] text-slate-400 mt-0.5">Dữ liệu mẫu đã được xóa sạch. Hãy bắt đầu tạo cây hướng dẫn.</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleOpenCreateModal(null)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition-all"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>+ Thêm mục đầu tiên</span>
                                            </button>
                                        </div>
                                    ) : (
                                        tree.map((node, rootIdx) => {
                                            const hasChildren = node.children && node.children.length > 0
                                            const isExpanded = expandedFolders[node._id] !== false
                                            const isSelected = selectedItemId === node._id

                                            return (
                                                <div key={node._id} className="space-y-1">
                                                    {/* Hàng mục gốc (Root node) */}
                                                    <div
                                                        onClick={() => {
                                                            if (hasChildren) {
                                                                toggleFolder(node._id)
                                                            }
                                                            selectItem(node)
                                                        }}
                                                        className={`group w-full p-2.5 rounded-xl cursor-pointer text-left transition-all border flex items-center justify-between gap-2 ${
                                                            isSelected
                                                                ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 dark:border-sky-400 shadow-xs'
                                                                : 'bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                            {hasChildren ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        toggleFolder(node._id)
                                                                    }}
                                                                    className="p-1 rounded text-slate-400 hover:text-sky-600 transition-colors"
                                                                >
                                                                    {isExpanded ? (
                                                                        <ChevronDown className="w-4 h-4 text-sky-600" />
                                                                    ) : (
                                                                        <ChevronRight className="w-4 h-4" />
                                                                    )}
                                                                </button>
                                                            ) : (
                                                                <div className="w-4 h-4 flex items-center justify-center text-slate-400">
                                                                    <FileText className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-500" />
                                                                </div>
                                                            )}

                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className={`text-xs sm:text-sm font-bold truncate ${
                                                                        isSelected ? 'text-sky-900 dark:text-sky-200' : 'text-slate-800 dark:text-slate-200'
                                                                    }`}>
                                                                        {node.title}
                                                                    </span>
                                                                    {hasChildren && (
                                                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300">
                                                                            {node.children.length} mục con
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Các nút thao tác nhanh trên hàng */}
                                                        <div className="flex items-center gap-1 opacity-90 sm:opacity-40 group-hover:opacity-100 transition-opacity">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleOpenCreateModal(node._id)
                                                                }}
                                                                className="p-1 rounded hover:bg-sky-100 dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400"
                                                                title="Thêm mục con vào mục này"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleOpenRename(node)
                                                                }}
                                                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800"
                                                                title="Đổi tên mục"
                                                            >
                                                                <Edit3 className="w-3.5 h-3.5" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={rootIdx === 0}
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleMoveItem(node, 'up')
                                                                }}
                                                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 disabled:opacity-20 hover:text-slate-700"
                                                                title="Di chuyển lên"
                                                            >
                                                                <ArrowUp className="w-3.5 h-3.5" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={rootIdx === tree.length - 1}
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleMoveItem(node, 'down')
                                                                }}
                                                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 disabled:opacity-20 hover:text-slate-700"
                                                                title="Di chuyển xuống"
                                                            >
                                                                <ArrowDown className="w-3.5 h-3.5" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleDeleteItem(node)
                                                                }}
                                                                className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                                                title="Xóa mục này"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Danh sách các mục con (Sub-items) */}
                                                    {hasChildren && isExpanded && (
                                                        <div className="ml-4 pl-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-1 pt-0.5 pb-1">
                                                            {node.children.map((child, childIdx) => {
                                                                const isChildSelected = selectedItemId === child._id
                                                                return (
                                                                    <div
                                                                        key={child._id}
                                                                        onClick={() => selectItem(child)}
                                                                        className={`group/child w-full p-2 rounded-xl cursor-pointer text-left transition-all border flex items-center justify-between gap-2 ${
                                                                            isChildSelected
                                                                                ? 'bg-sky-50/90 dark:bg-sky-950/60 border-sky-400 dark:border-sky-500 shadow-xs'
                                                                                : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200/80 dark:border-slate-800'
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                                            <CornerDownRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                                            <span className={`text-xs font-semibold truncate ${
                                                                                isChildSelected ? 'text-sky-900 dark:text-sky-200 font-bold' : 'text-slate-700 dark:text-slate-300'
                                                                            }`}>
                                                                                {child.title}
                                                                            </span>
                                                                        </div>

                                                                        <div className="flex items-center gap-1 opacity-90 sm:opacity-30 group-hover/child:opacity-100 transition-opacity">
                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    handleOpenRename(child)
                                                                                }}
                                                                                className="p-1 rounded text-slate-400 hover:text-slate-700"
                                                                                title="Đổi tên mục con"
                                                                            >
                                                                                <Edit3 className="w-3 h-3" />
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                disabled={childIdx === 0}
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    handleMoveItem(child, 'up')
                                                                                }}
                                                                                className="p-1 rounded text-slate-400 disabled:opacity-20 hover:text-slate-700"
                                                                                title="Di chuyển lên"
                                                                            >
                                                                                <ArrowUp className="w-3 h-3" />
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                disabled={childIdx === node.children.length - 1}
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    handleMoveItem(child, 'down')
                                                                                }}
                                                                                className="p-1 rounded text-slate-400 disabled:opacity-20 hover:text-slate-700"
                                                                                title="Di chuyển xuống"
                                                                            >
                                                                                <ArrowDown className="w-3 h-3" />
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    handleDeleteItem(child)
                                                                                }}
                                                                                className="p-1 rounded text-slate-400 hover:text-rose-600"
                                                                                title="Xóa mục con này"
                                                                            >
                                                                                <Trash2 className="w-3 h-3" />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                )
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ===================== CỘT PHẢI (TRÌNH CẤU HÌNH GIAO DIỆN & NỘI DUNG) ===================== */}
                        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                            {!formData ? (
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm space-y-4">
                                    <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 mx-auto flex items-center justify-center">
                                        <BookOpen className="w-7 h-7" />
                                    </div>
                                    <div className="space-y-1 max-w-md mx-auto">
                                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                                            Chưa chọn mục hướng dẫn nào
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Vui lòng chọn một mục ở menu bên trái hoặc bấm "Thêm mục mới" để bắt đầu soạn thảo nội dung hướng dẫn.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenCreateModal(null)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition-all"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>+ Thêm mục mới</span>
                                    </button>
                                </div>
                            ) : formData.hasChildren ? (
                                /* Trường hợp 1: Mục là Thư mục chứa các mục con */
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-6">
                                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 rounded-xl bg-sky-100 dark:bg-sky-900/60 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                                                <FolderOpen className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wide">
                                                    Thư mục / Nhóm menu điều hướng
                                                </span>
                                                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                                                    {formData.title}
                                                </h2>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleOpenCreateModal(formData._id)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-all active:scale-95"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>Thêm mục con vào đây</span>
                                        </button>
                                    </div>

                                    {/* Khối thông báo vai trò của thư mục */}
                                    <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/80 flex items-start gap-3">
                                        <Info className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
                                        <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1 leading-relaxed">
                                            <p className="font-bold text-sky-900 dark:text-sky-200">
                                                Mục này đang chứa {formData.childItems?.length || 0} mục con!
                                            </p>
                                            <p>
                                                Theo đúng nguyên tắc menu hệ thống (như Sidebar), tiêu mục lớn khi đã thêm các tiêu mục nhỏ sẽ đóng vai trò phân cụm, không cấu hình hiển thị nội dung trực tiếp tại đây. Khi người dùng bấm vào mục này trên trang xem <code>/guide</code>, menu sẽ mở rộng danh sách các mục con.
                                            </p>
                                            <p>
                                                Vui lòng nhấp vào từng mục con bên dưới để cấu hình giao diện & nội dung hiển thị cụ thể cho trang đó.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Danh sách các mục con */}
                                    <div className="space-y-3">
                                        <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                                            Danh sách các mục con trực thuộc ({formData.childItems?.length || 0})
                                        </h3>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {formData.childItems?.map(child => (
                                                <div
                                                    key={child._id}
                                                    onClick={() => selectItem(child)}
                                                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/60 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition-all space-y-2 group"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <FileText className="w-4 h-4 text-sky-600 flex-shrink-0" />
                                                            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-sky-600">
                                                                {child.title}
                                                            </span>
                                                        </div>
                                                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-transform group-hover:translate-x-0.5" />
                                                    </div>

                                                    <p className="text-[11px] text-slate-500 line-clamp-2">
                                                        {child.content?.summary || 'Chưa có mô tả tóm tắt... Nhấp để cấu hình.'}
                                                    </p>

                                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                                                        <span>{child.content?.steps?.length || 0} bước thực hiện</span>
                                                        <span className="text-sky-600 font-semibold">Cấu hình nội dung →</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* Trường hợp 2: Mục lá (Mục đơn lẻ hoặc mục con) -> Cấu hình nội dung hiển thị */
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-6">
                                    {/* Header của bài đang soạn thảo */}
                                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wide">
                                                    Cấu hình nội dung hiển thị
                                                </span>
                                                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                                                    {formData.title}
                                                </h2>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={handleSaveContent}
                                                disabled={saving}
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-all active:scale-95 disabled:opacity-50"
                                            >
                                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                                <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Form Cấu hình Chi tiết */}
                                    <div className="space-y-5">
                                        {/* Tiêu đề & Trạng thái */}
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div className="sm:col-span-2">
                                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                    Tiêu đề trang hiển thị <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.title || ''}
                                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                                    className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                    placeholder="Ví dụ: 1. Đăng nhập và Khởi tạo phiên làm việc"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                    Trạng thái
                                                </label>
                                                <select
                                                    value={formData.status || 'active'}
                                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                                    className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                >
                                                    <option value="active">● Đang hiển thị</option>
                                                    <option value="inactive">○ Tạm ẩn</option>
                                                </select>
                                            </div>
                                        </div>

                                        {/* Vai trò & Đường dẫn thực hiện */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                    Vai trò áp dụng (Role)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.content?.role || ''}
                                                    onChange={(e) => setFormData({
                                                        ...formData,
                                                        content: { ...formData.content, role: e.target.value }
                                                    })}
                                                    className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                    placeholder="Ví dụ: Tất cả người dùng / Quản trị viên / Đánh giá viên"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                    Đường dẫn thao tác trong hệ thống
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.content?.path || ''}
                                                    onChange={(e) => setFormData({
                                                        ...formData,
                                                        content: { ...formData.content, path: e.target.value }
                                                    })}
                                                    className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                    placeholder="Ví dụ: Trang chủ → Minh chứng → Đăng tải minh chứng"
                                                />
                                            </div>
                                        </div>

                                        {/* Mô tả tóm tắt */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                Mô tả tóm tắt hướng dẫn
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={formData.content?.summary || ''}
                                                onChange={(e) => setFormData({
                                                    ...formData,
                                                    content: { ...formData.content, summary: e.target.value }
                                                })}
                                                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                placeholder="Tóm tắt ngắn gọn mục tiêu của bài hướng dẫn này..."
                                            />
                                        </div>

                                        {/* Các bước thực hiện */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                                    <span>Các bước thực hiện</span>
                                                    <span className="text-[10px] text-slate-400">({formData.content?.steps?.length || 0} bước)</span>
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={handleAddStep}
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>Thêm bước</span>
                                                </button>
                                            </div>

                                            {(!formData.content?.steps || formData.content.steps.length === 0) ? (
                                                <p className="text-xs text-slate-400 italic py-2">Chưa có bước thực hiện nào. Nhấn "+ Thêm bước" để thêm.</p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {formData.content.steps.map((step, sIdx) => (
                                                        <div key={sIdx} className="flex items-center gap-2">
                                                            <div className="w-6 h-6 rounded-lg bg-sky-600 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                                                                {sIdx + 1}
                                                            </div>
                                                            <input
                                                                type="text"
                                                                value={step}
                                                                onChange={(e) => handleStepChange(sIdx, e.target.value)}
                                                                className="flex-1 px-3 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                                placeholder={`Nội dung bước ${sIdx + 1}...`}
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveStep(sIdx)}
                                                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                                                title="Xóa bước này"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Ảnh minh họa */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40 space-y-3">
                                            <div className="flex items-center gap-2">
                                                <ImageIcon className="w-4 h-4 text-sky-600" />
                                                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                    Ảnh minh họa (Screenshot)
                                                </h4>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Đường dẫn ảnh (URL hoặc đường dẫn nội bộ)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={formData.content?.image?.url || ''}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            content: {
                                                                ...formData.content,
                                                                image: { ...(formData.content?.image || {}), url: e.target.value }
                                                            }
                                                        })}
                                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                        placeholder="Ví dụ: /images/LoginVer3.png hoặc https://..."
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Tiêu đề ảnh
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={formData.content?.image?.title || ''}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            content: {
                                                                ...formData.content,
                                                                image: { ...(formData.content?.image || {}), title: e.target.value }
                                                            }
                                                        })}
                                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                        placeholder="Ví dụ: Giao diện màn hình thao tác..."
                                                    />
                                                </div>
                                            </div>

                                            {formData.content?.image?.url && (
                                                <div className="mt-2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                                    <p className="text-[10px] text-slate-400 font-bold mb-1">Xem trước ảnh:</p>
                                                    <img
                                                        src={formData.content.image.url}
                                                        alt="Preview"
                                                        className="max-h-44 rounded-lg object-contain mx-auto border border-slate-100 dark:border-slate-800"
                                                        onError={(e) => { e.target.style.display = 'none' }}
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        {/* Video hướng dẫn */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40 space-y-3">
                                            <div className="flex items-center gap-2">
                                                <Video className="w-4 h-4 text-sky-600" />
                                                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                    Video hướng dẫn (Tùy chọn)
                                                </h4>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div className="sm:col-span-2">
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Đường dẫn Video (YouTube / MP4)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={formData.content?.video?.url || ''}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            content: {
                                                                ...formData.content,
                                                                video: { ...(formData.content?.video || {}), url: e.target.value }
                                                            }
                                                        })}
                                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                        placeholder="Ví dụ: https://www.youtube.com/watch?v=..."
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Thời lượng video
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={formData.content?.video?.duration || ''}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            content: {
                                                                ...formData.content,
                                                                video: { ...(formData.content?.video || {}), duration: e.target.value }
                                                            }
                                                        })}
                                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                        placeholder="Ví dụ: 03:20"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Lưu ý quan trọng / Tip */}
                                        <div>
                                            <label className="block text-xs font-bold text-amber-700 dark:text-amber-400 mb-1.5 flex items-center gap-1.5">
                                                <Sparkles className="w-3.5 h-3.5" />
                                                <span>Lưu ý / Mẹo quan trọng (Tip callout)</span>
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={formData.content?.tip || ''}
                                                onChange={(e) => setFormData({
                                                    ...formData,
                                                    content: { ...formData.content, tip: e.target.value }
                                                })}
                                                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                                                placeholder="Lưu ý khi người dùng thực hiện thao tác nghiệp vụ này..."
                                            />
                                        </div>

                                        {/* Nút lưu cuối form */}
                                        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                                            <button
                                                type="button"
                                                onClick={handleSaveContent}
                                                disabled={saving}
                                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition-all active:scale-95 disabled:opacity-50"
                                            >
                                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                                <span>{saving ? 'Đang lưu vào CSDL...' : 'Lưu cấu hình nội dung'}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                )}
            </div>

            {/* Modal: Thêm mục mới (Mục gốc hoặc Mục con) */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <Plus className="w-5 h-5 text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    {createParentId ? 'Thêm mục con' : 'Thêm mục mới ở cấp gốc'}
                                </h3>
                            </div>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="text-slate-400 hover:text-slate-600 p-1"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            {createParentId && (
                                <div className="text-xs text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 p-2.5 rounded-xl">
                                    Mục cha: <b>{rawItems.find(it => it._id === createParentId)?.title}</b>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Tên mục hướng dẫn <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    autoFocus
                                    value={createTitle}
                                    onChange={(e) => setCreateTitle(e.target.value)}
                                    placeholder="Ví dụ: 1. Đăng nhập hệ thống hoặc 1.1 Khôi phục mật khẩu"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <p className="text-[11px] text-slate-500">
                                Sau khi tạo, bạn có thể bấm trực tiếp vào mục để soạn thảo chi tiết các bước, ảnh và video hiển thị.
                            </p>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm disabled:opacity-50"
                                >
                                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                    <span>Tạo mục</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Đổi tên mục */}
            {showRenameModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <Edit3 className="w-5 h-5 text-sky-600" />
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Đổi tên mục
                                </h3>
                            </div>
                            <button
                                onClick={() => setShowRenameModal(false)}
                                className="text-slate-400 hover:text-slate-600 p-1"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleRenameSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Tên mới của mục <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    autoFocus
                                    value={renameTitle}
                                    onChange={(e) => setRenameTitle(e.target.value)}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setShowRenameModal(false)}
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm disabled:opacity-50"
                                >
                                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                    <span>Lưu thay đổi</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    )
}
