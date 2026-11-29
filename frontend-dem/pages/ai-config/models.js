import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import PageHeader from '../../components/common/PageHeader'
import { 
    AtomIcon, CheckCircle2, Plus, Trash2, Cpu, 
    Server, Key, ShieldCheck, Zap, Pencil, Save, X, 
    Sparkles, ExternalLink, Loader2, Bot, Layers, Check
} from 'lucide-react'
import { ActionButton } from '../../components/ActionButtons'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import CustomSelect from '../../components/common/CustomSelect'
import { confirmModal } from '../../components/common/ConfirmModal'

const MODEL_PRESETS = {
    Google: [
        { id: 'gemini-3.6-flash', label: '3.6 Flash (Khuyên dùng - Nhanh, mới nhất)' },
        { id: 'gemini-flash-latest', label: 'Flash Latest (Tự động cập nhật)' },
        { id: 'gemini-3.7-flash', label: '3.7 Flash (Mạnh mẽ)' },
        { id: 'gemini-2.5-pro', label: '2.5 Pro (Phân tích sâu)' },
        { id: 'gemini-1.5-flash', label: '1.5 Flash (Legacy)' }
    ],
    OpenAI: [
        { id: 'gpt-4o-mini', label: 'GPT-4o Mini (Khuyên dùng - Nhanh, rẻ)' },
        { id: 'gpt-4o', label: 'GPT-4o (Thông minh nhất)' },
        { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Cơ bản)' }
    ]
}

export default function AiModelsConfigPage() {
    const { user, isLoading } = useAuth()
    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])
    const isAdmin = normalizedRoles.includes('admin')

    const breadcrumbItems = [
        { name: 'Cấu hình AI', icon: AtomIcon },
        { name: 'Cấu hình mô hình', icon: Cpu }
    ]

    const [providers, setProviders] = useState([])
    const [loadingProviders, setLoadingProviders] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [testingId, setTestingId] = useState(null)

    // Form thêm mới
    const [newProvider, setNewProvider] = useState({
        name: '',
        publisher: 'Google',
        model: 'gemini-3.6-flash'
    })
    const [newApiKeys, setNewApiKeys] = useState([''])
    const [isDetectingNew, setIsDetectingNew] = useState(false)
    const [detectedModelsNew, setDetectedModelsNew] = useState([])

    // Form chỉnh sửa
    const [editingProvider, setEditingProvider] = useState(null)
    const [editForm, setEditForm] = useState({
        name: '',
        publisher: 'Google',
        model: 'gemini-3.6-flash'
    })
    const [editApiKeys, setEditApiKeys] = useState([''])
    const [isUpdating, setIsUpdating] = useState(false)
    const [isDetectingEdit, setIsDetectingEdit] = useState(false)
    const [detectedModelsEdit, setDetectedModelsEdit] = useState([])

    const providerOptions = useMemo(() => ([
        { value: 'Google', label: 'Google (Gemini)' },
        { value: 'OpenAI', label: 'OpenAI (ChatGPT)' }
    ]), [])

    const defaultModelByPublisher = (publisher) => {
        const p = String(publisher || '').trim().toLowerCase()
        if (p === 'openai' || p.includes('chatgpt')) return 'gpt-4o-mini'
        return 'gemini-3.6-flash'
    }

    const handleDetectModelsNew = async () => {
        const validKey = newApiKeys.map(k => String(k || '').trim()).find(Boolean)
        if (!validKey) {
            toast.error('Vui lòng dán ít nhất 1 API Key trước khi nhận diện mô hình')
            return
        }
        try {
            setIsDetectingNew(true)
            const res = await apiMethods.aiProviders.fetchModels({
                publisher: newProvider.publisher,
                apiKey: validKey
            })
            const { models, recommended } = res.data?.data || {}
            if (Array.isArray(models) && models.length > 0) {
                setDetectedModelsNew(models)
                if (recommended) {
                    setNewProvider(prev => ({ ...prev, model: recommended }))
                }
                toast.success(`Đã nhận diện ${models.length} mô hình khả dụng! Đã tự động chọn: ${recommended}`)
            } else {
                toast.error('Không tìm thấy mô hình tương thích cho key này')
            }
        } catch (err) {
            console.error('Detect models error:', err)
            const msg = err?.response?.data?.message || err?.message || 'Không thể lấy danh sách mô hình'
            toast.error(msg)
        } finally {
            setIsDetectingNew(false)
        }
    }

    const handleDetectModelsEdit = async () => {
        const validKey = editApiKeys.map(k => String(k || '').trim()).find(Boolean)
        if (!validKey) {
            toast.error('Vui lòng dán ít nhất 1 API Key trước khi nhận diện mô hình')
            return
        }
        try {
            setIsDetectingEdit(true)
            const res = await apiMethods.aiProviders.fetchModels({
                publisher: editForm.publisher,
                apiKey: validKey
            })
            const { models, recommended } = res.data?.data || {}
            if (Array.isArray(models) && models.length > 0) {
                setDetectedModelsEdit(models)
                if (recommended) {
                    setEditForm(prev => ({ ...prev, model: recommended }))
                }
                toast.success(`Đã nhận diện ${models.length} mô hình khả dụng! Đã tự động chọn: ${recommended}`)
            } else {
                toast.error('Không tìm thấy mô hình tương thích cho key này')
            }
        } catch (err) {
            console.error('Detect models error:', err)
            const msg = err?.response?.data?.message || err?.message || 'Không thể lấy danh sách mô hình'
            toast.error(msg)
        } finally {
            setIsDetectingEdit(false)
        }
    }

    // Quản lý API Key form Thêm mới
    const addNewApiKeyRow = () => setNewApiKeys(prev => [...prev, ''])
    const removeNewApiKeyRow = (idx) => {
        setNewApiKeys(prev => {
            if (prev.length <= 1) return ['']
            const next = [...prev]
            next.splice(idx, 1)
            return next.length ? next : ['']
        })
    }
    const changeNewApiKeyRow = (idx, val) => {
        setNewApiKeys(prev => {
            const next = [...prev]
            next[idx] = val
            return next
        })
    }

    // Quản lý API Key form Chỉnh sửa
    const addEditApiKeyRow = () => setEditApiKeys(prev => [...prev, ''])
    const removeEditApiKeyRow = (idx) => {
        setEditApiKeys(prev => {
            if (prev.length <= 1) return ['']
            const next = [...prev]
            next.splice(idx, 1)
            return next.length ? next : ['']
        })
    }
    const changeEditApiKeyRow = (idx, val) => {
        setEditApiKeys(prev => {
            const next = [...prev]
            next[idx] = val
            return next
        })
    }

    const openEdit = (p) => {
        if (!p) return
        setEditingProvider(p)

        const keysRaw = String(p.apiKey || '')
            .split(/[\n,;]+/g)
            .map(s => String(s || '').trim())
            .filter(Boolean)

        setEditApiKeys(keysRaw.length ? keysRaw : [''])
        setEditForm({
            name: p.name || '',
            publisher: p.publisher || 'Google',
            model: p.model || defaultModelByPublisher(p.publisher)
        })
    }

    const closeEdit = () => {
        setEditingProvider(null)
        setIsUpdating(false)
        setEditApiKeys([''])
    }

    // Tải danh sách cấu hình
    useEffect(() => {
        const load = async () => {
            if (!isAdmin) return
            setLoadingProviders(true)
            try {
                const res = await apiMethods.aiProviders.list()
                const list = res.data?.data?.providers || []
                setProviders(Array.isArray(list) ? list : [])
            } catch (e) {
                console.error('Load AI providers error:', e)
                toast.error('Không tải được cấu hình AI')
            } finally {
                setLoadingProviders(false)
            }
        }
        load()
    }, [isAdmin])

    const sortedProviders = useMemo(() => {
        const list = [...providers]
        list.sort((a, b) => {
            const ad = a.isDefault ? 0 : 1
            const bd = b.isDefault ? 0 : 1
            if (ad !== bd) return ad - bd
            return String(a.name || '').localeCompare(String(b.name || ''))
        })
        return list
    }, [providers])

    // Tạo cấu hình mới
    const createProvider = async () => {
        const name = (newProvider.name || '').trim()
        if (!name) {
            toast.error('Vui lòng nhập tên hiển thị cấu hình')
            return
        }

        const validKeys = newApiKeys.map(k => String(k || '').trim()).filter(Boolean)
        if (!validKeys.length) {
            toast.error('Vui lòng nhập ít nhất 1 API Key')
            return
        }

        try {
            setIsSubmitting(true)
            const payload = {
                name,
                publisher: (newProvider.publisher || 'Google').trim(),
                model: (newProvider.model || defaultModelByPublisher(newProvider.publisher)).trim(),
                baseUrl: '',
                apiKey: validKeys.join('\n')
            }

            const res = await apiMethods.aiProviders.create(payload)
            const created = res.data?.data?.provider
            if (created) {
                setProviders(prev => [created, ...prev])
            }

            setNewProvider({
                name: '',
                publisher: 'Google',
                model: 'gemini-1.5-flash'
            })
            setNewApiKeys([''])

            toast.success(`Đã thêm cấu hình thành công với ${validKeys.length} API Key!`)
        } catch (e) {
            console.error('Create provider error:', e)
            toast.error(e.response?.data?.message || 'Lỗi khi tạo cấu hình')
        } finally {
            setIsSubmitting(false)
        }
    }

    // Cập nhật cấu hình
    const updateProvider = async () => {
        const id = editingProvider?._id || editingProvider?.id
        if (!id) return

        const name = (editForm.name || '').trim()
        if (!name) {
            toast.error('Vui lòng nhập tên cấu hình')
            return
        }

        const validKeys = (Array.isArray(editApiKeys) ? editApiKeys : [])
            .map(k => String(k || '').trim())
            .filter(Boolean)

        if (!validKeys.length) {
            toast.error('Vui lòng nhập ít nhất 1 API Key')
            return
        }

        try {
            setIsUpdating(true)
            const payload = {
                name,
                publisher: (editForm.publisher || 'Google').trim(),
                model: (editForm.model || defaultModelByPublisher(editForm.publisher)).trim(),
                baseUrl: '',
                apiKey: validKeys.join('\n')
            }
            const res = await apiMethods.aiProviders.update(id, payload)
            const updated = res.data?.data?.provider
            if (updated) {
                setProviders(prev => prev.map(p => ((p._id || p.id) === id ? updated : p)))
            }
            toast.success(`Đã cập nhật cấu hình (${validKeys.length} API Key)`)
            closeEdit()
        } catch (e) {
            console.error('Update provider error:', e)
            toast.error(e.response?.data?.message || 'Lỗi khi cập nhật')
        } finally {
            setIsUpdating(false)
        }
    }

    // Xóa cấu hình
    const deleteProvider = async (id) => {
        const item = providers.find(p => (p._id || p.id) === id)
        const nameText = item?.name ? ` "${item.name}"` : ''
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa cấu hình AI',
            message: `Bạn chắc chắn muốn xóa cấu hình${nameText}? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa cấu hình',
            type: 'danger'
        })
        if (!confirmed) return

        try {
            await apiMethods.aiProviders.remove(id)
            setProviders(prev => prev.filter(p => (p._id || p.id) !== id))
            toast.success('Đã xóa cấu hình')
        } catch (e) {
            console.error('Delete provider error:', e)
            toast.error(e.response?.data?.message || 'Lỗi khi xóa')
        }
    }

    // Đặt mặc định
    const setDefault = async (id) => {
        try {
            await apiMethods.aiProviders.setDefault(id)
            setProviders(prev => prev.map(p => ({
                ...p,
                isDefault: (p._id || p.id) === id
            })))
            toast.success('Đã đặt làm cấu hình mặc định')
        } catch (e) {
            console.error('Set default provider error:', e)
            toast.error(e.response?.data?.message || 'Lỗi khi đặt mặc định')
        }
    }

    // Kiểm tra kết nối
    const testConnection = async (id) => {
        try {
            setTestingId(id)
            const res = await apiMethods.aiProviders.test(id)
            toast.success(res.data?.message || 'Kết nối thành công!', { duration: 5000 })
        } catch (e) {
            console.error('Test connection error:', e)
            toast.error(e.response?.data?.message || 'Kết nối thất bại. Vui lòng kiểm tra lại API Key.', { duration: 5000 })
        } finally {
            setTestingId(null)
        }
    }

    if (isLoading) return null

    if (!isAdmin) {
        return (
            <Layout title="" breadcrumbItems={breadcrumbItems}>
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 text-center border border-gray-100 dark:border-white/40">
                    <ShieldCheck className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">Truy cập bị từ chối</h3>
                    <p className="text-gray-500 dark:text-slate-400 mt-2">Bạn không có quyền truy cập trang cấu hình này.</p>
                </div>
            </Layout>
        )
    }

    const isGoogle = (pub) => String(pub || '').toLowerCase().includes('google')
    const currentPresets = detectedModelsNew.length > 0
        ? detectedModelsNew.slice(0, 10).map(m => ({ id: m.id, label: m.name || m.id }))
        : (MODEL_PRESETS[newProvider.publisher] || [])
    const editPresets = detectedModelsEdit.length > 0
        ? detectedModelsEdit.slice(0, 10).map(m => ({ id: m.id, label: m.name || m.id }))
        : (MODEL_PRESETS[editForm.publisher] || [])

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6">
                {/* Header trang tinh gọn */}
                <PageHeader
                    title="Cấu hình Mô hình AI"
                    icon={Cpu}
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* CỘT TRÁI: FORM THÊM MỚI (5 Cột) */}
                    <div className="lg:col-span-5">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 overflow-hidden sticky top-6">
                            <div className="p-5 bg-gradient-to-r from-sky-50 to-blue-50/50 dark:from-slate-850 dark:to-slate-800 border-b border-slate-200/80 dark:border-slate-800">
                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                                    <span className="flex items-center gap-2">
                                        <Plus className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                                        Thêm cấu hình AI mới
                                    </span>
                                    <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-950 px-2.5 py-0.5 rounded-full">
                                        Hỗ trợ Gemini & ChatGPT
                                    </span>
                                </h3>
                            </div>

                            <div className="p-5 space-y-4">
                                {/* Tên hiển thị */}
                                <div>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                                        Tên hiển thị <span className="text-rose-500">*</span>
                                    </label>
                                    <input 
                                        type="text"
                                        autoComplete="off"
                                        value={newProvider.name} 
                                        onChange={(e) => setNewProvider(p => ({ ...p, name: e.target.value }))} 
                                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-sm font-medium text-slate-900 dark:text-slate-100" 
                                        placeholder={isGoogle(newProvider.publisher) ? "VD: Google Gemini 1.5 Flash" : "VD: OpenAI ChatGPT 4o Mini"} 
                                    />
                                </div>

                                {/* Nhà phát hành */}
                                <div>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                                        Nhà phát hành <span className="text-rose-500">*</span>
                                    </label>
                                    <CustomSelect
                                        value={newProvider.publisher}
                                        onChange={(nextValue) => {
                                            const nextPublisher = String(nextValue || 'Google')
                                            setNewProvider((p) => ({
                                                ...p,
                                                publisher: nextPublisher,
                                                model: defaultModelByPublisher(nextPublisher)
                                            }))
                                        }}
                                        placeholder="Chọn nhà phát hành"
                                        options={providerOptions}
                                    />

                                    {/* Hướng dẫn lấy key */}
                                    <div className="mt-2 p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300 space-y-1">
                                        {isGoogle(newProvider.publisher) ? (
                                            <div className="flex items-start gap-1.5">
                                                <Sparkles className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                                                <div>
                                                    <span className="font-bold">Google Gemini:</span> Miễn phí hạn mức cao từ Google AI Studio.{' '}
                                                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold inline-flex items-center gap-0.5 text-sky-700 dark:text-sky-200 hover:text-sky-900">
                                                        Lấy API Key <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-start gap-1.5">
                                                <Bot className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                                <div>
                                                    <span className="font-bold">OpenAI ChatGPT:</span> Yêu cầu credit tại OpenAI Platform.{' '}
                                                    <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="underline font-bold inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900">
                                                        Lấy API Key <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Model ID & Gợi ý nhanh */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                            Mã mô hình (Model ID) <span className="text-rose-500">*</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleDetectModelsNew}
                                            disabled={isDetectingNew}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors disabled:opacity-50"
                                            title="Đọc từ API Key để tự động lấy toàn bộ model đang khả dụng"
                                        >
                                            {isDetectingNew ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    <span>Đang đọc...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                                    <span>Tự nhận diện mô hình từ Key</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    <input 
                                        type="text"
                                        autoComplete="off"
                                        value={newProvider.model} 
                                        onChange={(e) => setNewProvider(p => ({ ...p, model: e.target.value }))} 
                                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-sm font-mono text-slate-900 dark:text-slate-100" 
                                        placeholder={defaultModelByPublisher(newProvider.publisher)}
                                    />

                                    {/* Chips gợi ý mô hình */}
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {currentPresets.map(preset => (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() => setNewProvider(p => ({ ...p, model: preset.id }))}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                                    newProvider.model === preset.id
                                                        ? 'bg-sky-600 text-white shadow-xs font-bold'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {preset.id}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* DANH SÁCH API KEY (Hỗ trợ nhiều key trong 1 cấu hình) */}
                                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <Key className="w-3.5 h-3.5 text-sky-600" />
                                            Danh sách API Key ({newApiKeys.filter(k => k.trim()).length})
                                        </label>
                                        <button
                                            type="button"
                                            onClick={addNewApiKeyRow}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900 transition-colors"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            Thêm API Key
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        {newApiKeys.map((k, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <span className="text-[11px] font-bold text-slate-400 w-10 flex-shrink-0 text-center">
                                                    #{idx + 1}
                                                </span>
                                                <input
                                                    type="text"
                                                    autoComplete="new-password"
                                                    value={k}
                                                    onChange={(e) => changeNewApiKeyRow(idx, e.target.value)}
                                                    placeholder={isGoogle(newProvider.publisher) ? "AIzaSy..." : "sk-proj-..."}
                                                    className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-xs font-mono text-slate-900 dark:text-slate-100"
                                                />
                                                {newApiKeys.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeNewApiKeyRow(idx)}
                                                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex-shrink-0"
                                                        title="Xóa key này"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Nút tạo cấu hình */}
                                <button 
                                    type="button"
                                    onClick={createProvider} 
                                    disabled={isSubmitting}
                                    className="w-full py-3 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl shadow-sm hover:shadow-md transition-all font-bold flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>Đang tạo cấu hình...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="w-5 h-5 stroke-[2.5]" />
                                            <span>Thêm cấu hình AI</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* CỘT PHẢI: DANH SÁCH CẤU HÌNH ĐANG CÓ (7 Cột) */}
                    <div className="lg:col-span-7">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col h-full">
                            <div className="p-5 bg-slate-50/50 dark:bg-slate-850 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center">
                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                    <Server className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                                    <span>Danh sách cấu hình đã kết nối</span>
                                </h3>
                                <span className="bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-xs font-bold px-3 py-1 rounded-full border border-sky-200 dark:border-sky-800">
                                    {sortedProviders.length} Cấu hình
                                </span>
                            </div>
                            
                            <div className="p-5 flex-1 overflow-y-auto">
                                {loadingProviders ? (
                                    <div className="flex flex-col items-center justify-center h-52">
                                        <Loader2 className="w-8 h-8 text-sky-600 animate-spin mb-3" />
                                        <p className="text-slate-400 text-sm font-medium">Đang tải danh sách kết nối...</p>
                                    </div>
                                ) : sortedProviders.length === 0 ? (
                                    <div className="text-center py-16 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/40">
                                        <Cpu className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                        <p className="text-slate-700 dark:text-slate-300 font-bold text-base">Chưa có cấu hình AI nào</p>
                                        <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">Vui lòng thêm cấu hình Google Gemini hoặc OpenAI ở cột bên trái.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3.5">
                                        {sortedProviders.map((p) => {
                                            const isGooglePub = isGoogle(p.publisher)
                                            const keysCount = String(p.apiKey || '').split(/[\n,;]+/).filter(Boolean).length
                                            const isThisTesting = testingId === (p._id || p.id)

                                            return (
                                                <div 
                                                    key={p._id || p.id} 
                                                    className={`p-4 rounded-2xl border transition-all duration-200 ${
                                                        p.isDefault 
                                                            ? 'bg-sky-50/40 dark:bg-sky-950/20 border-sky-300 dark:border-sky-800 shadow-xs ring-1 ring-sky-200 dark:ring-sky-900/50' 
                                                            : 'bg-white dark:bg-slate-950 border-slate-200/80 dark:border-slate-800 hover:border-sky-200 hover:shadow-sm'
                                                    }`}
                                                >
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div className="flex items-start gap-3.5 min-w-0">
                                                            {/* Logo Nhà phát hành */}
                                                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs ${
                                                                isGooglePub
                                                                    ? 'bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-300'
                                                                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300'
                                                            }`}>
                                                                {isGooglePub ? <Sparkles className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                                                            </div>

                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                                                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                        {p.name}
                                                                    </h4>
                                                                    {p.isDefault && (
                                                                        <span className="inline-flex items-center text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                                                                            <CheckCircle2 className="w-3 h-3 mr-1" /> Mặc định
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Badges thông tin */}
                                                                <div className="flex items-center gap-2 flex-wrap text-xs">
                                                                    <span className={`px-2 py-0.5 rounded-md font-semibold ${
                                                                        isGooglePub
                                                                            ? 'bg-sky-100/70 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                                                                            : 'bg-emerald-100/70 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                                    }`}>
                                                                        {isGooglePub ? 'Google (Gemini)' : 'OpenAI (ChatGPT)'}
                                                                    </span>

                                                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                                                                        {p.model || 'gemini-1.5-flash'}
                                                                    </span>

                                                                    <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-medium">
                                                                        🔑 {keysCount} API Key{keysCount > 1 ? 's (Xoay vòng)' : ''}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        
                                                        {/* Các nút hành động */}
                                                        <div className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 w-full sm:w-auto justify-end">
                                                            {/* Nút Kiểm tra kết nối dạng ActionButton đồng bộ */}
                                                            <ActionButton
                                                                icon={isThisTesting ? Loader2 : Zap}
                                                                onClick={() => testConnection(p._id || p.id)}
                                                                title={isThisTesting ? "Đang kiểm tra kết nối..." : "Kiểm tra kết nối AI"}
                                                                variant="primary"
                                                                size="sm"
                                                                disabled={isThisTesting}
                                                                className={isThisTesting ? "animate-spin cursor-wait" : ""}
                                                            />

                                                            {/* Nút đặt mặc định */}
                                                            {!p.isDefault && (
                                                                <ActionButton
                                                                    icon={CheckCircle2}
                                                                    onClick={() => setDefault(p._id || p.id)}
                                                                    title="Đặt làm cấu hình mặc định"
                                                                    variant="success"
                                                                    size="sm"
                                                                />
                                                            )}

                                                            {/* Nút sửa */}
                                                            <ActionButton
                                                                icon={Pencil}
                                                                onClick={() => openEdit(p)}
                                                                title="Chỉnh sửa cấu hình"
                                                                variant="edit"
                                                                size="sm"
                                                            />

                                                            {/* Nút xóa */}
                                                            <ActionButton
                                                                icon={Trash2}
                                                                onClick={() => deleteProvider(p._id || p.id)}
                                                                title="Xóa cấu hình"
                                                                variant="delete"
                                                                size="sm"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL SỬA CẤU HÌNH */}
            {!!editingProvider && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
                        {/* Header Modal */}
                        <div className="px-6 py-4 bg-gradient-to-r from-sky-600 to-sky-700 text-white flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-base">
                                <Pencil className="w-5 h-5" />
                                <span>Chỉnh sửa cấu hình AI</span>
                            </div>
                            <button
                                onClick={closeEdit}
                                className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white"
                                title="Đóng"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Nội dung Form Sửa */}
                        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                                        Tên hiển thị <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        value={editForm.name}
                                        onChange={(e) => setEditForm((s) => ({ ...s, name: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-sm font-medium text-slate-900 dark:text-slate-100"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                                        Nhà phát hành <span className="text-rose-500">*</span>
                                    </label>
                                    <CustomSelect
                                        value={editForm.publisher}
                                        onChange={(nextValue) => {
                                            const nextPublisher = String(nextValue || 'Google')
                                            setEditForm((s) => ({
                                                ...s,
                                                publisher: nextPublisher,
                                                model: defaultModelByPublisher(nextPublisher)
                                            }))
                                        }}
                                        placeholder="Chọn nhà phát hành"
                                        options={providerOptions}
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                        Mã mô hình (Model ID) <span className="text-rose-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleDetectModelsEdit}
                                        disabled={isDetectingEdit}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors disabled:opacity-50"
                                        title="Đọc từ API Key để tự động lấy toàn bộ model đang khả dụng"
                                    >
                                        {isDetectingEdit ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                <span>Đang đọc...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                                <span>Tự nhận diện mô hình từ Key</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    value={editForm.model}
                                    onChange={(e) => setEditForm((s) => ({ ...s, model: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-sm font-mono text-slate-900 dark:text-slate-100"
                                />

                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {editPresets.map(preset => (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            onClick={() => setEditForm(s => ({ ...s, model: preset.id }))}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                                editForm.model === preset.id
                                                    ? 'bg-sky-600 text-white font-bold'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                                            }`}
                                        >
                                            {preset.id}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Danh sách API Key trong Modal */}
                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                        <Key className="w-3.5 h-3.5 text-sky-600" />
                                        Danh sách API Key ({editApiKeys.filter(k => k.trim()).length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addEditApiKeyRow}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900 transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Thêm API Key
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    {editApiKeys.map((k, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <span className="text-[11px] font-bold text-slate-400 w-10 flex-shrink-0 text-center">
                                                #{idx + 1}
                                            </span>
                                            <input
                                                type="text"
                                                autoComplete="new-password"
                                                value={k}
                                                onChange={(e) => changeEditApiKeyRow(idx, e.target.value)}
                                                className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all text-xs font-mono text-slate-900 dark:text-slate-100"
                                                placeholder={`Dán API key #${idx + 1}...`}
                                            />
                                            {editApiKeys.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeEditApiKeyRow(idx)}
                                                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex-shrink-0"
                                                    title="Xóa key này"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Footer Modal */}
                        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={closeEdit}
                                disabled={isUpdating}
                                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-all disabled:opacity-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={updateProvider}
                                disabled={isUpdating}
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50"
                            >
                                {isUpdating ? (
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
                    </div>
                </div>
            )}
        </Layout>
    )
}