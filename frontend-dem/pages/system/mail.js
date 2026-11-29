import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'
import {
    Mail,
    Send,
    CheckCircle,
    AlertCircle,
    Save,
    RefreshCw,
    Eye,
    EyeOff,
    Server,
    Lock,
    User,
    AtSign,
    Sparkles,
    FileText,
    History,
    Settings,
    ChevronRight,
    ChevronLeft,
    ChevronsLeft,
    ChevronsRight,
    X,
    Info,
    Code,
    Trash2
} from 'lucide-react'

// Modal xem chi tiết lịch sử email
const EmailLogDetailModal = ({ log, onClose }) => {
    if (!log) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-transparent dark:border-white/40">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-blue-50 dark:bg-slate-800">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                        <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        Chi tiết Email đã gửi
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-white/50 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 dark:text-slate-400">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto space-y-4 text-sm bg-white dark:bg-slate-900">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Thời gian gửi</span>
                            <p className="font-medium text-gray-900 dark:text-slate-200 mt-1">
                                {log.sentAt ? new Date(log.sentAt).toLocaleString('vi-VN') : 'N/A'}
                            </p>
                        </div>
                        <div>
                            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Trạng thái</span>
                            <div className="mt-1">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                    log.status === 'success' 
                                        ? 'bg-green-100 text-green-700 border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20' 
                                        : 'bg-red-100 text-red-700 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
                                }`}>
                                    {log.status === 'success' ? 'Thành công' : 'Thất bại'}
                                </span>
                            </div>
                        </div>
                        <div className="col-span-2">
                            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Người nhận (To)</span>
                            <p className="font-medium text-gray-900 dark:text-slate-200 mt-1 font-mono bg-gray-50 dark:bg-slate-950 p-2 rounded border border-gray-200 dark:border-white/40 break-all">
                                {log.to}
                            </p>
                        </div>
                        <div className="col-span-2">
                            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Tiêu đề (Subject)</span>
                            <p className="font-medium text-gray-900 dark:text-slate-200 mt-1">{log.subject}</p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-white/40">
                        <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase block mb-2 flex items-center gap-2">
                            <Info className="w-4 h-4" /> Dữ liệu Metadata
                        </span>
                        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-gray-200 dark:border-white/40 text-gray-700 dark:text-slate-300 font-mono text-xs overflow-x-auto">
                            {log.meta ? (
                                <pre>{JSON.stringify(log.meta, null, 2)}</pre>
                            ) : (
                                <span className="text-gray-400 dark:text-slate-500 italic">Không có dữ liệu chi tiết</span>
                            )}
                        </div>
                        <p className="text-xs text-gray-400 dark:text-slate-500 mt-2 italic">
                            * Lưu ý: Vì lý do bảo mật và tối ưu lưu trữ, hệ thống chỉ lưu các thông tin quan trọng (metadata) thay vì toàn bộ nội dung HTML của email.
                        </p>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-white/40 bg-gray-50 dark:bg-slate-800 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

const initialConfig = {
    smtpHost: '',
    smtpPort: '587',
    smtpSecure: false,
    smtpUser: '',
    smtpPass: '',
    smtpFrom: '',
    emailProvider: 'custom',
    emailTemplates: {
        welcome: { subject: '', body: '' },
        resetPassword: { subject: '', body: '' }
    }
}

const MailPage = () => {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const normalizedRoles = (Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : []))
        .filter(Boolean)
        .map((r) => String(r).toLowerCase())
    const isAdmin = normalizedRoles.includes('admin')
    const [config, setConfig] = useState(initialConfig)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [testing, setTesting] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [testEmail, setTestEmail] = useState('')
    const [hasConfig, setHasConfig] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    
    // Tabs
    const [activeTab, setActiveTab] = useState('server')
    
    const [selectedTemplateKey, setSelectedTemplateKey] = useState('welcome')
    const [emailLogs, setEmailLogs] = useState([])
    const [logsLoading, setLogsLoading] = useState(false)
    const [logsPagination, setLogsPagination] = useState({ current: 1, pages: 0, total: 0, hasNext: false })
    const [logsLimit, setLogsLimit] = useState(10) // Pagination limit
    
    const [previewHtml, setPreviewHtml] = useState('')
    const [showPreview, setShowPreview] = useState(false)
    const [selectedLog, setSelectedLog] = useState(null)

    const breadcrumbItems = [
        { name: 'Hệ thống', icon: Settings },
        { name: 'Cấu hình Email', icon: Mail }
    ]

    const emailProviders = [
        { value: 'custom', label: 'Tùy chỉnh', host: '', port: '587' },
        { value: 'gmail', label: 'Gmail', host: 'smtp.gmail.com', port: '587' },
        { value: 'outlook', label: 'Outlook', host: 'smtp.live.com', port: '587' }
    ]

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        } else if (user && !isAdmin) {
            router.replace('/dashboard')
        }
    }, [user, isAdmin, isLoading, router])

    useEffect(() => {
        if (user && isAdmin) {
            fetchConfig()
        }
    }, [user, isAdmin])

    // Fetch logs when tab changes or pagination changes
    useEffect(() => {
        if (user && isAdmin && activeTab === 'logs') {
            fetchEmailLogs(1)
        }
    }, [activeTab, logsLimit, user, isAdmin])

    const fetchEmailLogs = async (page = 1) => {
        try {
            setLogsLoading(true)
            const response = await apiMethods.system.getMailLogs({ page, limit: logsLimit })
            const result = response.data
            if (result.success && result.data) {
                setEmailLogs(result.data.items || [])
                setLogsPagination(result.data.pagination || { current: page, pages: 0, total: 0, hasNext: false })
            }
        } catch (err) {
            console.error('Fetch email logs error:', err)
            toast.error(err?.response?.data?.message || 'Không thể tải lịch sử email')
        } finally {
            setLogsLoading(false)
        }
    }

    const fetchConfig = async () => {
        try {
            setLoading(true)
            const response = await apiMethods.system.getMailConfig()
            const result = response.data
            if (result.success && result.data) {
                setConfig(prev => ({
                    ...prev,
                    ...result.data,
                    emailTemplates: {
                        welcome: {
                            subject: result.data.emailTemplates?.welcome?.subject || prev.emailTemplates.welcome.subject,
                            body: result.data.emailTemplates?.welcome?.body || prev.emailTemplates.welcome.body,
                            heading: result.data.emailTemplates?.welcome?.heading || '',
                            intro: result.data.emailTemplates?.welcome?.intro || '',
                            footer: result.data.emailTemplates?.welcome?.footer || ''
                        },
                        resetPassword: {
                            subject: result.data.emailTemplates?.resetPassword?.subject || prev.emailTemplates.resetPassword.subject,
                            body: result.data.emailTemplates?.resetPassword?.body || prev.emailTemplates.resetPassword.body
                        },
                        // Preserve other templates
                        ...((result.data.emailTemplates && Object.keys(result.data.emailTemplates).length > 0) ? result.data.emailTemplates : {})
                    }
                }))

                const effectiveHasConfig = !!(result.data.smtpHost && result.data.smtpUser)
                setHasConfig(effectiveHasConfig)
                setIsEditing(false)
            }
        } catch (err) {
            console.error('Fetch mail config error:', err)
            toast.error(err?.response?.data?.message || 'Không thể tải cấu hình email')
        } finally {
            setLoading(false)
        }
    }

    const handleProviderChange = (provider) => {
        const selected = emailProviders.find(p => p.value === provider)
        if (selected) {
            setConfig({
                ...config,
                emailProvider: provider,
                smtpHost: selected.host,
                smtpPort: selected.port,
                smtpSecure: false
            })
        }
    }

    const handleSave = async () => {
        try {
            setSaving(true)
            const response = await apiMethods.system.updateMailConfig(config)
            const result = response.data

            if (result.data) {
                setConfig(result.data);
            }

            // Sau khi lưu xong, dùng luôn config hiện tại làm cấu hình đang dùng
            setHasConfig(true)
            setIsEditing(false)
            toast.success(result.message || 'Lưu cấu hình email thành công!')
        } catch (err) {
            console.error('Update mail config error:', err)
            toast.error(err?.response?.data?.message || err.message || 'Không thể lưu cấu hình')
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteConfig = async () => {
        const confirmed = await confirmModal({
            title: 'Xóa cấu hình email',
            message: 'Bạn có chắc chắn muốn xóa cấu hình email hiện tại không?',
            confirmText: 'Xóa cấu hình',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            setSaving(true)
            const response = await apiMethods.system.deleteMailConfig()
            const result = response.data

            setConfig(initialConfig)
            setHasConfig(false)
            setIsEditing(false)
            toast.success(result.message || 'Đã xóa cấu hình email hiện tại')
        } catch (err) {
            console.error('Delete mail config error:', err)
            toast.error(err?.response?.data?.message || err.message || 'Không thể xóa cấu hình email')
        } finally {
            setSaving(false)
        }
    }

    const handleTest = async () => {
        if (!testEmail) {
            toast.error('Vui lòng nhập địa chỉ email để gửi thử')
            return
        }

        try {
            setTesting(true)
            const response = await apiMethods.system.testEmail({
                ...config,
                testEmail
            })
            const result = response.data

            toast.success(result.message || `Email thử đã được gửi đến ${testEmail}. Vui lòng kiểm tra hộp thư!`)
        } catch (err) {
            console.error('Test email error:', err)
            toast.error(err?.response?.data?.message || err.message || 'Không thể gửi email thử')
        } finally {
            setTesting(false)
        }
    }

    const handlePreview = () => {
        const sample = {
            fullName: 'Nguyễn Văn A',
            email: 'user@example.com',
            defaultPassword: 'Demo@123',
            loginUrl: 'https://example.com/login',
            resetUrl: 'https://example.com/reset',
            total: 10,
            success: 8,
            failed: 2,
            skipped: 0,
            errorList: '<li>Lỗi dòng 5: Thiếu email</li><li>Lỗi dòng 9: Sai định dạng</li>',
            taskCode: 'T2025-001',
            description: 'Viết báo cáo tự đánh giá tiêu chuẩn 1',
            status: 'Chờ xử lý',
            deadlineText: 'Hạn chót: 30/12/2025',
            taskUrl: 'https://example.com/tasks/123'
        }

        let html = ''

        if (selectedTemplateKey === 'welcome') {
            const heading = config.emailTemplates.welcome?.heading || 'Chào mừng bạn đến với Hệ thống Quản lý Minh chứng'
            const intro = config.emailTemplates.welcome?.intro || 'Tài khoản của bạn đã được tạo thành công.'
            const footer = (config.emailTemplates.welcome?.footer || 'Trân trọng,\nĐội ngũ hỗ trợ').replace(/\n/g, '<br>')

            html = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #fff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    <h2 style="color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 15px;">${heading}</h2>
                    <p>Xin chào <strong>${sample.fullName}</strong>,</p>
                    <p>${intro}</p>
                    <div style="background: #f8fafc; padding: 15px; border-radius: 6px; border: 1px solid #e2e8f0;">
                        <p style="margin-top: 0; font-weight: bold;">Thông tin đăng nhập:</p>
                        <ul style="margin-bottom: 0;">
                            <li><strong>Tên đăng nhập:</strong> ${sample.email}</li>
                            <li><strong>Mật khẩu tạm:</strong> ${sample.defaultPassword}</li>
                        </ul>
                    </div>
                    <div style="text-align: center; margin: 25px 0;">
                        <a href="${sample.loginUrl}" style="background: #2563eb; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold;">Đăng nhập hệ thống</a>
                    </div>
                    <div style="font-size: 13px; color: #64748b; border-top: 1px solid #e5e7eb; padding-top: 15px;">
                        <p>${footer}</p>
                    </div>
                </div>
            `
        } else {
            let body = config.emailTemplates[selectedTemplateKey]?.body || ''
            const replacements = {
                '{{fullName}}': sample.fullName,
                '{{email}}': sample.email,
                '{{defaultPassword}}': sample.defaultPassword,
                '{{loginUrl}}': sample.loginUrl,
                '{{resetUrl}}': sample.resetUrl,
                '{{total}}': sample.total,
                '{{success}}': sample.success,
                '{{failed}}': sample.failed,
                '{{skipped}}': sample.skipped,
                '{{errorList}}': sample.errorList,
                '{{taskCode}}': sample.taskCode,
                '{{description}}': sample.description,
                '{{status}}': sample.status,
                '{{deadlineText}}': sample.deadlineText,
                '{{taskUrl}}': sample.taskUrl
            }

            Object.keys(replacements).forEach((key) => {
                body = body.replace(new RegExp(key, 'g'), String(replacements[key]))
            })

            html = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #fff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    ${body}
                </div>
            `
        }

        setPreviewHtml(html)
        setShowPreview(true)
    }

    const TabButton = ({ id, label, icon: Icon }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`
                flex items-center gap-2 px-5 py-3 border-b-2 font-medium transition-all text-sm
                ${activeTab === id 
                    ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10' 
                    : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5'}
            `}
        >
            <Icon className="w-4 h-4" />
            {label}
        </button>
    )

    // Pagination Component for Logs
    const Pagination = () => {
        const { current, pages, total, hasNext, hasPrev } = logsPagination
        
        return (
            <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <select
                            value={logsLimit}
                            onChange={(e) => {
                                setLogsLimit(Number(e.target.value))
                                fetchEmailLogs(1)
                            }}
                            className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                        >
                            <option value="10">10 dòng</option>
                            <option value="50">50 dòng</option>
                            <option value="100">100 dòng</option>
                            <option value="200">200 dòng</option>
                            <option value="500">500 dòng</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                            <ChevronRight className="h-3 w-3 rotate-90" />
                        </div>
                    </div>

                    <div className="text-sm text-gray-700 dark:text-slate-300">
                        Tổng số: <span className="font-bold">{total}</span>
                    </div>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => fetchEmailLogs(1)}
                        disabled={current === 1 || logsLoading}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-slate-400 transition-colors"
                        title="Trang đầu"
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => fetchEmailLogs(current - 1)}
                        disabled={!hasPrev || logsLoading}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-slate-400 transition-colors"
                        title="Trang trước"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    
                    <span className="px-4 py-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 rounded-lg border border-blue-100 dark:border-blue-500/20">
                        {current} / {pages || 1}
                    </span>

                    <button
                        onClick={() => fetchEmailLogs(current + 1)}
                        disabled={!hasNext || logsLoading}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-slate-400 transition-colors"
                        title="Trang sau"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => fetchEmailLogs(pages)}
                        disabled={current === pages || logsLoading}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-slate-400 transition-colors"
                        title="Trang cuối"
                    >
                        <ChevronsRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        )
    }

    if (isLoading) {
        return <Loading fullScreen message="Đang tải cấu hình email" />
    }

    if (!user || !isAdmin) return null

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Cấu hình Email"
                    icon={Mail}
                    actions={
                        <PageHeaderButton
                            variant="secondary"
                            icon={RefreshCw}
                            label="Tải lại"
                            disabled={loading}
                            onClick={fetchConfig}
                        />
                    }
                />

                {/* Tabs Navigation */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-white/40 overflow-hidden">
                    <div className="flex border-b border-gray-100 dark:border-white/40 overflow-x-auto">
                        <TabButton id="server" label="Cấu hình Máy chủ" icon={Server} />
                        <TabButton id="templates" label="Nội dung Email" icon={FileText} />
                        <TabButton id="logs" label="Lịch sử gửi Email" icon={History} />
                    </div>

                    <div className="p-6">
                        {/* TAB 1: SERVER CONFIG */}
                        {activeTab === 'server' && (
                            <div className="space-y-8 animate-in fade-in duration-300">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2 border-b border-gray-100 dark:border-white/40 pb-2">
                                            <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                            Thông tin kết nối SMTP
                                        </h3>

                                        {hasConfig && !isEditing ? (
                                            <div className="space-y-4">
                                                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-4 space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <p className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wide">Nhà cung cấp</p>
                                                            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 mt-0.5">
                                                                {emailProviders.find(p => p.value === config.emailProvider)?.label || 'Tùy chỉnh'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                                        <div>
                                                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">SMTP Host</p>
                                                            <p className="font-mono text-gray-900 dark:text-slate-100 mt-0.5">{config.smtpHost || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">SMTP Port</p>
                                                            <p className="font-mono text-gray-900 dark:text-slate-100 mt-0.5">{config.smtpPort || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Tên đăng nhập</p>
                                                            <p className="font-mono text-gray-900 dark:text-slate-100 mt-0.5">{config.smtpUser || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Email gửi (From)</p>
                                                            <p className="font-mono text-gray-900 dark:text-slate-100 mt-0.5">{config.smtpFrom || config.smtpUser || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Kết nối bảo mật</p>
                                                            <p className="text-gray-900 dark:text-slate-100 mt-0.5">{config.smtpSecure ? 'Bật (SSL/TLS)' : 'Tắt'}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 rounded-xl p-3 text-xs text-yellow-800 dark:text-yellow-300">
                                                    Cấu hình email hiện tại đang được sử dụng cho các chức năng gửi mail trong hệ thống. Nếu muốn chỉnh sửa, hãy bấm nút "Sửa cấu hình"; nếu muốn dùng mail khác hoàn toàn, hãy xóa cấu hình rồi tạo mới.
                                                </div>

                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <button
                                                        onClick={() => setIsEditing(true)}
                                                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-500 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 hover:border-blue-600 font-semibold text-sm transition-all"
                                                    >
                                                        <Settings className="w-4 h-4" />
                                                        <span>Sửa cấu hình</span>
                                                    </button>
                                                    <button
                                                        onClick={handleDeleteConfig}
                                                        disabled={saving}
                                                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-300 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 hover:border-red-400 font-semibold text-sm transition-all disabled:opacity-50"
                                                    >
                                                        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                        <span>Xóa cấu hình email hiện tại</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div>
                                                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">Nhà cung cấp</label>
                                                    <div className="grid grid-cols-3 gap-3">
                                                        {emailProviders.map(provider => (
                                                            <button
                                                                key={provider.value}
                                                                onClick={() => handleProviderChange(provider.value)}
                                                                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${
                                                                    config.emailProvider === provider.value
                                                                        ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-500 text-blue-700 dark:text-blue-300'
                                                                        : 'bg-white dark:bg-slate-950 border-gray-200 dark:border-white/40 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                                                                }`}
                                                            >
                                                                {provider.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">SMTP Host</label>
                                                        <input
                                                            type="text"
                                                            value={config.smtpHost}
                                                            onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })}
                                                            placeholder="smtp.example.com"
                                                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">SMTP Port</label>
                                                        <input
                                                            type="text"
                                                            value={config.smtpPort}
                                                            onChange={(e) => setConfig({ ...config, smtpPort: e.target.value })}
                                                            placeholder="587"
                                                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">Tên đăng nhập (Email)</label>
                                                    <div className="relative">
                                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                                        <input
                                                            type="text"
                                                            value={config.smtpUser}
                                                            onChange={(e) => setConfig({ ...config, smtpUser: e.target.value })}
                                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">Mật khẩu ứng dụng</label>
                                                    <div className="relative">
                                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                                        <input
                                                            type={showPassword ? 'text' : 'password'}
                                                            value={config.smtpPass}
                                                            onChange={(e) => setConfig({ ...config, smtpPass: e.target.value })}
                                                            className="w-full pl-10 pr-10 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                            placeholder="••••••••"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300"
                                                        >
                                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                        </button>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">Email người gửi (From)</label>
                                                    <div className="relative">
                                                        <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                                        <input
                                                            type="email"
                                                            value={config.smtpFrom}
                                                            onChange={(e) => setConfig({ ...config, smtpFrom: e.target.value })}
                                                            placeholder="noreply@domain.com"
                                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-500/10 p-3 rounded-lg border border-blue-100 dark:border-blue-500/20">
                                                    <input
                                                        type="checkbox"
                                                        id="secure"
                                                        checked={config.smtpSecure}
                                                        onChange={(e) => setConfig({ ...config, smtpSecure: e.target.checked })}
                                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                                    />
                                                    <label htmlFor="secure" className="text-sm text-blue-800 dark:text-blue-300 font-medium cursor-pointer">
                                                        Sử dụng kết nối bảo mật (SSL/TLS) - Thường dùng cho port 465
                                                    </label>
                                                </div>

                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <button
                                                        onClick={handleSave}
                                                        disabled={saving}
                                                        className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 hover:shadow-lg disabled:opacity-50 transition-all font-bold"
                                                    >
                                                        {saving ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                                        <span>Lưu Cấu Hình</span>
                                                    </button>
                                                    {hasConfig && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setIsEditing(false)
                                                            }}
                                                            className="flex-1 flex items-center justify-center space-x-2 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-300 px-6 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-all font-semibold text-sm"
                                                        >
                                                            <X className="w-4 h-4" />
                                                            <span>Hủy chỉnh sửa</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* Test Panel */}
                                    <div className="bg-gray-50 dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-white/40 h-fit">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2 mb-4">
                                            <Send className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                            Kiểm tra gửi thử
                                        </h3>
                                        <p className="text-sm text-gray-600 dark:text-slate-400 mb-4">
                                            Nhập địa chỉ email của bạn để kiểm tra xem hệ thống có gửi được email với cấu hình hiện tại không.
                                        </p>
                                        
                                        <div className="space-y-4">
                                            <input
                                                type="email"
                                                value={testEmail}
                                                onChange={(e) => setTestEmail(e.target.value)}
                                                placeholder="nhap-email-cua-ban@gmail.com"
                                                className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            />
                                            <button
                                                onClick={handleTest}
                                                disabled={testing || !testEmail}
                                                className="w-full flex items-center justify-center space-x-2 bg-green-600 text-white px-6 py-3 rounded-xl hover:bg-green-700 hover:shadow-lg disabled:opacity-50 transition-all font-bold"
                                            >
                                                {testing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                                                <span>Gửi Email Thử Nghiệm</span>
                                            </button>
                                        </div>

                                        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-white/40">
                                            <h4 className="font-semibold text-gray-800 dark:text-slate-300 mb-2 text-sm">Các kịch bản sử dụng email:</h4>
                                            <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-400">
                                                <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500"/> Gửi thông tin tài khoản mới</li>
                                                <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500"/> Khôi phục mật khẩu quên</li>
                                                <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500"/> Thông báo giao nhiệm vụ mới</li>
                                                <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500"/> Báo cáo kết quả import dữ liệu</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: TEMPLATES EDITOR */}
                        {activeTab === 'templates' && (
                            <div className="space-y-6 animate-in fade-in duration-300">
                                <div className="flex items-center justify-between">
                                    <div className="w-full max-w-md">
                                        <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-2">Chọn loại Email</label>
                                        <select
                                            value={selectedTemplateKey}
                                            onChange={(e) => setSelectedTemplateKey(e.target.value)}
                                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-950"
                                        >
                                            <option value="welcome">Email chào mừng (Tạo tài khoản)</option>
                                            <option value="resetPassword">Email đặt lại mật khẩu</option>
                                            <option value="taskAssignment">Email giao nhiệm vụ (Task)</option>
                                            <option value="importNotification">Email kết quả import</option>
                                            <option value="reportSubmittedForReview">Email công khai báo cáo (gửi cho người giao Task)</option>
                                        </select>
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={handlePreview}
                                            className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-all font-medium text-gray-700 dark:text-slate-300"
                                        >
                                            <Eye className="w-4 h-4" /> Xem trước
                                        </button>
                                        <button
                                            onClick={handleSave}
                                            disabled={saving}
                                            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 hover:shadow-lg disabled:opacity-50 transition-all font-bold"
                                        >
                                            <Save className="w-4 h-4" /> Lưu thay đổi
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-gray-50 dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-white/40">
                                    <div className="mb-6">
                                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Tiêu đề Email (Subject)</label>
                                        <input
                                            type="text"
                                            value={config.emailTemplates[selectedTemplateKey]?.subject || ''}
                                            onChange={(e) => setConfig({
                                                ...config,
                                                emailTemplates: {
                                                    ...config.emailTemplates,
                                                    [selectedTemplateKey]: {
                                                        ...config.emailTemplates[selectedTemplateKey],
                                                        subject: e.target.value
                                                    }
                                                }
                                            })}
                                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            placeholder="[Hệ thống] Tiêu đề email..."
                                        />
                                    </div>

                                    {selectedTemplateKey === 'welcome' ? (
                                        <div className="grid grid-cols-1 gap-6">
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Tiêu đề lớn (Heading)</label>
                                                <input
                                                    type="text"
                                                    value={config.emailTemplates.welcome?.heading || ''}
                                                    onChange={(e) => setConfig({
                                                        ...config,
                                                        emailTemplates: {
                                                            ...config.emailTemplates,
                                                            welcome: { ...config.emailTemplates.welcome, heading: e.target.value }
                                                        }
                                                    })}
                                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Lời mở đầu (Intro)</label>
                                                <textarea
                                                    rows={3}
                                                    value={config.emailTemplates.welcome?.intro || ''}
                                                    onChange={(e) => setConfig({
                                                        ...config,
                                                        emailTemplates: {
                                                            ...config.emailTemplates,
                                                            welcome: { ...config.emailTemplates.welcome, intro: e.target.value }
                                                        }
                                                    })}
                                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Lời kết (Footer)</label>
                                                <textarea
                                                    rows={3}
                                                    value={config.emailTemplates.welcome?.footer || ''}
                                                    onChange={(e) => setConfig({
                                                        ...config,
                                                        emailTemplates: {
                                                            ...config.emailTemplates,
                                                            welcome: { ...config.emailTemplates.welcome, footer: e.target.value }
                                                        }
                                                    })}
                                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Nội dung HTML (Body)</label>
                                            <textarea
                                                rows={12}
                                                value={config.emailTemplates[selectedTemplateKey]?.body || ''}
                                                onChange={(e) => setConfig({
                                                    ...config,
                                                    emailTemplates: {
                                                        ...config.emailTemplates,
                                                        [selectedTemplateKey]: {
                                                            ...config.emailTemplates[selectedTemplateKey],
                                                            body: e.target.value
                                                        }
                                                    }
                                                })}
                                                className="w-full px-4 py-3 border border-gray-300 dark:border-white/40 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm leading-relaxed bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                placeholder="Nhập mã HTML..."
                                            />
                                        </div>
                                    )}

                                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-500/20">
                                        <p className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-2">Các biến có thể sử dụng (Placeholders):</p>
                                        <div className="flex flex-wrap gap-2">
                                            {['{{fullName}}', '{{email}}'].map(tag => (
                                                <code key={tag} className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{tag}</code>
                                            ))}
                                            {selectedTemplateKey === 'welcome' && (
                                                <>
                                                    <code className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{`{{defaultPassword}}`}</code>
                                                    <code className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{`{{loginUrl}}`}</code>
                                                </>
                                            )}
                                            {selectedTemplateKey === 'resetPassword' && (
                                                <code className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{`{{resetUrl}}`}</code>
                                            )}
                                            {selectedTemplateKey === 'taskAssignment' && (
                                                ['{{taskCode}}', '{{description}}', '{{status}}', '{{deadlineText}}', '{{taskUrl}}'].map(tag => (
                                                    <code key={tag} className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{tag}</code>
                                                ))
                                            )}
                                            {selectedTemplateKey === 'reportSubmittedForReview' && (
                                                ['{{taskCode}}', '{{reportCode}}', '{{title}}', '{{reportType}}', '{{status}}', '{{reportUrl}}'].map(tag => (
                                                    <code key={tag} className="px-2 py-1 bg-white dark:bg-slate-950 border border-blue-200 dark:border-white/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-mono">{tag}</code>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: LOGS */}
                        {activeTab === 'logs' && (
                            <div className="space-y-4 animate-in fade-in duration-300">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
                                        <History className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                        Lịch sử gửi gần đây
                                    </h3>
                                    <button
                                        onClick={() => fetchEmailLogs(1)}
                                        disabled={logsLoading}
                                        className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-all text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                                        title="Làm mới"
                                    >
                                        <RefreshCw className={`w-5 h-5 ${logsLoading ? 'animate-spin' : ''}`} />
                                    </button>
                                </div>

                                <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-300 dark:border-slate-700 overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse">
                                            <thead className="bg-blue-50 dark:bg-slate-800 border-b border-blue-100 dark:border-white/40">
                                                <tr>
                                                    <th className="px-4 py-3 text-center text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider border-r border-blue-100 dark:border-white/40 w-16">STT</th>
                                                    <th className="px-4 py-3 text-left text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider border-r border-blue-100 dark:border-white/40 w-40">Thời gian</th>
                                                    <th className="px-4 py-3 text-left text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider border-r border-blue-100 dark:border-white/40 w-64">Người nhận</th>
                                                    <th className="px-4 py-3 text-left text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider border-r border-blue-100 dark:border-white/40 w-40">Loại Email</th>
                                                    <th className="px-4 py-3 text-left text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider border-r border-blue-100 dark:border-white/40">Tiêu đề</th>
                                                    <th className="px-4 py-3 text-center text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider w-32 border-r border-blue-100 dark:border-white/40">Trạng thái</th>
                                                    <th className="px-4 py-3 text-center text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider w-24">Chi tiết</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-white/5 bg-white dark:bg-slate-900">
                                                {logsLoading && emailLogs.length === 0 ? (
                                                    <tr><td colSpan="7" className="px-4 py-8 text-center text-gray-500 dark:text-slate-400">Đang tải dữ liệu...</td></tr>
                                                ) : emailLogs.length === 0 ? (
                                                    <tr><td colSpan="7" className="px-4 py-8 text-center text-gray-500 dark:text-slate-400">Chưa có lịch sử gửi email nào.</td></tr>
                                                ) : (
                                                    emailLogs.map((log, index) => (
                                                        <tr key={log._id} className="hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors border-b border-gray-100 dark:border-white/5">
                                                            <td className="px-4 py-3 text-center text-xs text-gray-500 dark:text-slate-400 font-medium border-r border-gray-100 dark:border-white/40">
                                                                {((logsPagination.current - 1) * logsLimit) + index + 1}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-300 border-r border-gray-100 dark:border-white/40">
                                                                {log.sentAt ? new Date(log.sentAt).toLocaleString('vi-VN') : '-'}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-slate-100 border-r border-gray-100 dark:border-white/40 truncate max-w-[200px]" title={log.to}>
                                                                {log.to}
                                                            </td>
                                                            <td className="px-4 py-3 text-xs text-gray-500 dark:text-slate-400 font-mono border-r border-gray-100 dark:border-white/40">
                                                                {log.templateKey}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-slate-200 border-r border-gray-100 dark:border-white/40 truncate max-w-xs" title={log.subject}>
                                                                {log.subject}
                                                            </td>
                                                            <td className="px-4 py-3 text-center border-r border-gray-100 dark:border-white/40">
                                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                                                    log.status === 'success' 
                                                                        ? 'bg-green-100 text-green-700 border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20' 
                                                                        : 'bg-red-100 text-red-700 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
                                                                }`}>
                                                                    {log.status === 'success' ? 'Thành công' : 'Thất bại'}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <button
                                                                    onClick={() => setSelectedLog(log)}
                                                                    className="p-1.5 text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                                                    title="Xem chi tiết"
                                                                >
                                                                    <Eye className="w-4 h-4" />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    
                                    {/* Pagination */}
                                    <Pagination />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Preview Modal */}
                {showPreview && (
                    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden border border-transparent dark:border-white/40">
                            <div className="px-6 py-4 border-b border-gray-100 dark:border-white/40 flex items-center justify-between bg-gray-50 dark:bg-slate-800">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">Xem trước Email</h3>
                                <button
                                    onClick={() => setShowPreview(false)}
                                    className="p-2 hover:bg-gray-200 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 dark:text-slate-400"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-auto p-6 bg-gray-100 dark:bg-slate-950">
                                <div className="bg-white shadow-sm border border-gray-200 rounded-lg overflow-hidden mx-auto max-w-[600px]">
                                    {/* Mock Header for Context */}
                                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-100 text-xs text-gray-500">
                                        <p><span className="font-bold">To:</span> Nguyen Van A &lt;user@example.com&gt;</p>
                                        <p><span className="font-bold">Subject:</span> {config.emailTemplates[selectedTemplateKey]?.subject || 'Tiêu đề email...'}</p>
                                    </div>
                                    {/* HTML Preview Content - Keep white bg as emails are usually white */}
                                    <div className="bg-white" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                                </div>
                            </div>
                            <div className="p-4 border-t border-gray-100 dark:border-white/40 bg-white dark:bg-slate-900 flex justify-end">
                                <button
                                    onClick={() => setShowPreview(false)}
                                    className="px-6 py-2 bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-200 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-all"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Detail Log Modal */}
                {selectedLog && (
                    <EmailLogDetailModal 
                        log={selectedLog} 
                        onClose={() => setSelectedLog(null)} 
                    />
                )}
            </div>
        </Layout>
    )
}

export default MailPage