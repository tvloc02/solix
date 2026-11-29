import { useState, useEffect, useCallback } from 'react'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { useAuth } from '../../contexts/AuthContext'
import { apiMethods } from '../../services/api'
import TinyMCEEditor from '../../components/reports/TinyMCE'
import { FileText, Plus, RefreshCw, Save, X, Filter, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { confirmModal } from '../../components/common/ConfirmModal'

export default function ReportTemplatesPage() {
    const { user, isLoading } = useAuth()

    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])

    const [templates, setTemplates] = useState([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)

    const [filterType, setFilterType] = useState('')
    const [search, setSearch] = useState('')

    const emptyForm = {
        _id: null,
        name: '',
        description: '',
        type: 'criteria',
        content: ''
    }
    const [formData, setFormData] = useState(emptyForm)
    const [formErrors, setFormErrors] = useState({})
    const [selectedId, setSelectedId] = useState(null)

    const breadcrumbItems = [
        { name: 'Mẫu báo cáo', icon: FileText, path: '/reports/templates' }
    ]

    const canManage = user && (normalizedRoles.includes('manager') || normalizedRoles.includes('admin'))

    const fetchTemplates = useCallback(async () => {
        try {
            setLoading(true)
            const params = {}
            if (filterType) params.type = filterType
            if (search?.trim()) params.search = search.trim()
            const res = await apiMethods.reportTemplates.getAll(params)
            const data = res.data?.data || res.data
            setTemplates(Array.isArray(data) ? data : [])
        } catch (err) {
            console.error('Fetch templates error:', err)
            toast.error('Không thể tải danh sách mẫu báo cáo')
            setTemplates([])
        } finally {
            setLoading(false)
        }
    }, [filterType, search])

    useEffect(() => {
        if (!isLoading && user && canManage) {
            fetchTemplates()
        }
    }, [isLoading, user, canManage, fetchTemplates])

    const resetForm = () => {
        setFormData(emptyForm)
        setFormErrors({})
        setSelectedId(null)
    }

    const handleEdit = (tpl) => {
        setSelectedId(tpl._id)
        setFormData({
            _id: tpl._id,
            name: tpl.name || '',
            description: tpl.description || '',
            type: tpl.type || 'criteria',
            content: tpl.content || ''
        })
        setFormErrors({})
    }

    const handleDelete = async (id) => {
        const tmpl = templates.find(t => (t._id || t.id) === id)
        const tmplName = tmpl?.name ? ` "${tmpl.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa mẫu báo cáo',
            message: `Bạn có chắc chắn muốn xóa mẫu báo cáo${tmplName}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa mẫu báo cáo',
            type: 'danger'
        })
        if (!confirmed) return
        try {
            await apiMethods.reportTemplates.delete(id)
            toast.success('Đã xóa mẫu báo cáo')
            if (selectedId === id) resetForm()
            fetchTemplates()
        } catch (err) {
            console.error('Delete template error:', err)
            toast.error(err.response?.data?.message || 'Lỗi khi xóa mẫu báo cáo')
        }
    }

    const validateForm = () => {
        const errors = {}
        if (!formData.name.trim()) errors.name = 'Tên mẫu là bắt buộc'
        if (!formData.type) errors.type = 'Loại mẫu là bắt buộc'
        if (!formData.content || !formData.content.trim()) errors.content = 'Nội dung mẫu là bắt buộc'
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleSubmit = async (e) => {
        e?.preventDefault?.()
        if (!validateForm()) return
        try {
            setSaving(true)
            const payload = {
                name: formData.name.trim(),
                description: formData.description?.trim() || '',
                type: formData.type,
                content: formData.content || ''
            }
            if (formData._id) {
                await apiMethods.reportTemplates.update(formData._id, payload)
                toast.success('Cập nhật mẫu báo cáo thành công')
            } else {
                await apiMethods.reportTemplates.create(payload)
                toast.success('Tạo mẫu báo cáo thành công')
            }
            resetForm()
            fetchTemplates()
        } catch (err) {
            console.error('Save template error:', err)
            toast.error(err.response?.data?.message || 'Lỗi khi lưu mẫu báo cáo')
        } finally {
            setSaving(false)
        }
    }

    if (isLoading) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center py-20">
                    <Loading size="md" message="Đang tải mẫu báo cáo" />
                </div>
            </Layout>
        )
    }

    if (!user || !canManage) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="py-12 text-center text-gray-500 dark:text-slate-400">
                    Bạn không có quyền truy cập trang này.
                </div>
            </Layout>
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Mẫu báo cáo"
                    icon={FileText}
                    actions={
                        <PageHeaderButton
                            variant="primary"
                            icon={Plus}
                            label="Mẫu mới"
                            onClick={resetForm}
                        />
                    }
                />

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Danh sách mẫu */}
                    <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-6 space-y-4">
                        <div className="space-y-3">
                            {/* Dòng 1: Thanh tìm kiếm */}
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Tìm theo tên hoặc mô tả..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && fetchTemplates()}
                                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-white/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
                                />
                            </div>

                            {/* Dòng 2: Loại báo cáo + Làm mới */}
                            <div className="flex items-center gap-3">
                                <div className="flex-1">
                                    <select
                                        value={filterType}
                                        onChange={(e) => setFilterType(e.target.value)}
                                        className="w-full px-3 py-2.5 border border-gray-200 dark:border-white/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                    >
                                        <option value="">Tất cả loại</option>
                                        <option value="criteria">Báo cáo tiêu chí</option>
                                        <option value="standard">Báo cáo tiêu chuẩn</option>
                                        <option value="overall_tdg">Báo cáo tổng hợp TĐG</option>
                                        <option value="survey">Báo cáo khảo sát</option>
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={fetchTemplates}
                                    disabled={loading}
                                    className="inline-flex items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/40 text-sm text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-950 hover:bg-gray-50 dark:hover:bg-white/5 whitespace-nowrap"
                                >
                                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                    Làm mới
                                </button>
                            </div>
                        </div>

                        <div className="border-t border-gray-100 dark:border-white/40 pt-4 mt-2 space-y-2 max-h-[520px] overflow-y-auto custom-scrollbar">
                            {templates.length === 0 && !loading && (
                                <div className="text-gray-500 dark:text-slate-400 text-sm py-4 text-center">
                                    Chưa có mẫu báo cáo nào.
                                </div>
                            )}
                            {templates.map((tpl, index) => (
                                <button
                                    key={tpl._id}
                                    type="button"
                                    onClick={() => handleEdit(tpl)}
                                    className={`w-full text-left p-4 rounded-xl border transition-all flex justify-between items-start gap-3 ${
                                        selectedId === tpl._id
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 dark:border-blue-500/50 shadow-sm'
                                            : 'border-gray-100 dark:border-white/5 bg-white dark:bg-slate-950 hover:border-blue-200 dark:hover:border-white/20 hover:bg-blue-50/40 dark:hover:bg-white/5'
                                    }`}
                                >
                                    <div className="flex items-start gap-3 w-full">
                                        <div className="flex-shrink-0">
                                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold border ${
                                                selectedId === tpl._id 
                                                ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'
                                                : 'bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-slate-400 border-gray-100 dark:border-white/40'
                                            }`}>
                                                {index + 1}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0 space-y-1">
                                            {/* Dòng 1: Tên mẫu */}
                                            <p className="font-semibold text-gray-900 dark:text-slate-100 truncate">{tpl.name}</p>

                                            {/* Dòng 2: Loại, thời gian, Xóa */}
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 font-medium whitespace-nowrap border border-blue-200 dark:border-blue-500/20">
                                                        {tpl.type === 'criteria' && 'Tiêu chí'}
                                                        {tpl.type === 'standard' && 'Tiêu chuẩn'}
                                                        {tpl.type === 'overall_tdg' && 'Tổng hợp TĐG'}
                                                        {tpl.type === 'survey' && 'Khảo sát'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 flex-shrink-0">
                                                    <span className="text-[11px] text-gray-400 dark:text-slate-500 whitespace-nowrap">
                                                        {tpl.updatedAt && new Date(tpl.updatedAt).toLocaleTimeString('vi-VN', {
                                                            hour12: false,
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                            second: '2-digit'
                                                        })}
                                                        {tpl.updatedAt && ' '}
                                                        {tpl.updatedAt && new Date(tpl.updatedAt).toLocaleDateString('vi-VN')}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleDelete(tpl._id)
                                                        }}
                                                        className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Form chi tiết */}
                    <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-6 space-y-4">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            {formData._id ? 'Chỉnh sửa mẫu báo cáo' : 'Tạo mẫu báo cáo mới'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">
                                    Tên mẫu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => {
                                        setFormData((prev) => ({ ...prev, name: e.target.value }))
                                        if (formErrors.name) setFormErrors((f) => ({ ...f, name: '' }))
                                    }}
                                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                        formErrors.name ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                    placeholder="Nhập tên mẫu báo cáo"
                                    maxLength={255}
                                />
                                {formErrors.name && (
                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formErrors.name}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">
                                    Loại mẫu <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={formData.type}
                                    onChange={(e) => {
                                        setFormData((prev) => ({ ...prev, type: e.target.value }))
                                        if (formErrors.type) setFormErrors((f) => ({ ...f, type: '' }))
                                    }}
                                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white dark:bg-slate-950 dark:text-slate-100 ${
                                        formErrors.type ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30' : 'border-gray-200 dark:border-white/40'
                                    }`}
                                >
                                    <option value="criteria">Báo cáo tiêu chí</option>
                                    <option value="standard">Báo cáo tiêu chuẩn</option>
                                    <option value="overall_tdg">Báo cáo tổng hợp TĐG</option>
                                    <option value="survey">Báo cáo khảo sát</option>
                                </select>
                                {formErrors.type && (
                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formErrors.type}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Mô tả (tùy chọn)</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                                    rows={3}
                                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-white/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white dark:bg-slate-950 dark:text-slate-100 resize-none"
                                    placeholder="Mô tả ngắn về mục đích của mẫu báo cáo"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">
                                    Nội dung mẫu <span className="text-red-500">*</span>
                                </label>
                                <div className="border border-gray-200 dark:border-white/40 rounded-xl overflow-hidden">
                                    <TinyMCEEditor
                                        value={formData.content}
                                        onChange={(content) => {
                                            setFormData((prev) => ({ ...prev, content }))
                                            if (formErrors.content) setFormErrors((f) => ({ ...f, content: '' }))
                                        }}
                                        placeholder="Nhập nội dung mẫu báo cáo..."
                                        height={600}
                                    />
                                </div>
                                {formErrors.content && (
                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formErrors.content}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                {formData._id && (
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-white/40 text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2 transition-all"
                                    >
                                        <X className="w-4 h-4" />
                                        Hủy chỉnh sửa
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2.5 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-600 dark:to-indigo-500 text-white hover:shadow-lg disabled:opacity-50 flex items-center gap-2 transition-all"
                                >
                                    {saving ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4" />
                                            Lưu mẫu
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </Layout>
    )
}