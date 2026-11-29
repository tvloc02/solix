import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import {
    Lightbulb,
    X,
    Minus,
    Maximize2,
    Send,
    Sparkles,
    Check,
    Trash2,
    Edit3,
    RotateCcw,
    Loader2,
    BookOpen,
    AlertCircle,
    Calendar,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    GripHorizontal,
    FileText,
    Bot
} from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../common/ConfirmModal'
import { useAuth } from '../../contexts/AuthContext'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

export default function AiPageAssistant() {
    const router = useRouter()
    const { user: currentUser } = useAuth()
    const userRoles = Array.isArray(currentUser?.roles)
        ? currentUser.roles
        : (currentUser?.role ? [currentUser.role] : [])
    const isAdminOrManager = userRoles.includes('admin') || userRoles.includes('manager')

    const [isOpen, setIsOpen] = useState(false)
    const [isMinimized, setIsMinimized] = useState(false)
    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')
    const [isGenerating, setIsGenerating] = useState(false)
    const [savingMessageId, setSavingMessageId] = useState(null)
    const [pageContext, setPageContext] = useState({
        route: '',
        pageTitle: 'Quản lý Chuyên đề'
    })

    const messagesEndRef = useRef(null)
    const popupRef = useRef(null)
    const textareaRef = useRef(null)

    // Tự động co giãn chiều cao ô nhập (1 dòng cho văn bản ngắn, mở rộng tối đa ~5 dòng theo nội dung văn bản)
    const adjustTextareaHeight = () => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            const nextHeight = Math.min(Math.max(textareaRef.current.scrollHeight, 38), 135)
            textareaRef.current.style.height = `${nextHeight}px`
        }
    }

    useEffect(() => {
        adjustTextareaHeight()
    }, [input, isOpen])

    // Helper định dạng văn bản hiển thị: in đậm **text**, in nghiêng *text*, tự động loại bỏ các dấu ** thừa
    const renderFormattedText = (rawText, isUserMessage = false) => {
        if (!rawText) return null
        const lines = String(rawText).split('\n')
        return lines.map((line, lineIdx) => {
            const parts = []
            let lastIndex = 0
            const regex = /\*\*(.+?)\*\*|\*(.+?)\*/g
            let match

            while ((match = regex.exec(line)) !== null) {
                if (match.index > lastIndex) {
                    parts.push(line.substring(lastIndex, match.index).replace(/\*\*/g, ''))
                }
                if (match[1] !== undefined) {
                    // **in đậm**
                    parts.push(
                        <strong
                            key={`b-${lineIdx}-${match.index}`}
                            className={isUserMessage ? "font-bold text-white underline-offset-2" : "font-bold text-slate-900 dark:text-white"}
                        >
                            {match[1].replace(/\*\*/g, '')}
                        </strong>
                    )
                } else if (match[2] !== undefined) {
                    // *in nghiêng*
                    parts.push(
                        <em key={`i-${lineIdx}-${match.index}`} className={isUserMessage ? "italic text-white/90" : "italic text-slate-700 dark:text-slate-300"}>
                            {match[2]}
                        </em>
                    )
                }
                lastIndex = regex.lastIndex
            }

            if (lastIndex < line.length) {
                parts.push(line.substring(lastIndex).replace(/\*\*/g, ''))
            }

            return (
                <React.Fragment key={lineIdx}>
                    {parts}
                    {lineIdx < lines.length - 1 && <br />}
                </React.Fragment>
            )
        })
    }

    // Trạng thái vị trí kéo thả trên toàn màn hình
    const [position, setPosition] = useState({ x: 20, y: 150 })
    const [isDragging, setIsDragging] = useState(false)
    const isDraggingRef = useRef(false)
    const dragStartPosRef = useRef({ x: 0, y: 0 })
    const dragOffsetRef = useRef({ x: 0, y: 0 })
    const hasDraggedRef = useRef(false)

    // Helper giới hạn tọa độ để popup không bao giờ bị kéo khuất khỏi màn hình
    const clampPosition = (x, y, width = 460, height = 650) => {
        if (typeof window === 'undefined') return { x, y }
        const padding = 10
        const maxX = Math.max(padding, window.innerWidth - width - padding)
        const maxY = Math.max(padding, window.innerHeight - height - padding)
        return {
            x: Math.min(Math.max(padding, x), maxX),
            y: Math.min(Math.max(padding, y), maxY)
        }
    }

    // Đặt vị trí ban đầu ở góc dưới bên trái khi mở trang
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const initialY = Math.max(15, window.innerHeight - 670)
            setPosition({ x: 20, y: initialY })
        }
    }, [])

    // Giữ popup trong tầm nhìn nếu người dùng thay đổi kích thước cửa sổ
    useEffect(() => {
        const handleWindowResize = () => {
            if (typeof window === 'undefined') return
            setPosition(prev => {
                const width = popupRef.current?.offsetWidth || 460
                const height = popupRef.current?.offsetHeight || 650
                return clampPosition(prev.x, prev.y, width, height)
            })
        }
        window.addEventListener('resize', handleWindowResize)
        return () => window.removeEventListener('resize', handleWindowResize)
    }, [])

    // Đảm bảo không bị khuất khi chuyển đổi giữa thu nhỏ và mở rộng
    useEffect(() => {
        if (!isMinimized && popupRef.current && typeof window !== 'undefined') {
            setPosition(prev => {
                const width = popupRef.current?.offsetWidth || 460
                const height = 650
                return clampPosition(prev.x, prev.y, width, height)
            })
        }
    }, [isMinimized])

    // Xử lý kéo thả bằng chuột hoặc cảm ứng (Pointer Events)
    const handlePointerDown = (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        if (e.target.closest('button, input, textarea, a, select')) return

        const rect = popupRef.current?.getBoundingClientRect()
        if (!rect) return

        isDraggingRef.current = true
        hasDraggedRef.current = false
        setIsDragging(true)

        dragStartPosRef.current = { x: e.clientX, y: e.clientY }
        dragOffsetRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        }

        const handlePointerMove = (moveEvent) => {
            if (!isDraggingRef.current) return

            const dx = Math.abs(moveEvent.clientX - dragStartPosRef.current.x)
            const dy = Math.abs(moveEvent.clientY - dragStartPosRef.current.y)
            if (dx > 3 || dy > 3) {
                hasDraggedRef.current = true
            }

            const width = popupRef.current?.offsetWidth || 420
            const height = popupRef.current?.offsetHeight || 600
            const newX = moveEvent.clientX - dragOffsetRef.current.x
            const newY = moveEvent.clientY - dragOffsetRef.current.y

            setPosition(clampPosition(newX, newY, width, height))
        }

        const handlePointerUp = () => {
            isDraggingRef.current = false
            setIsDragging(false)
            window.removeEventListener('pointermove', handlePointerMove)
            window.removeEventListener('pointerup', handlePointerUp)
        }

        window.addEventListener('pointermove', handlePointerMove)
        window.addEventListener('pointerup', handlePointerUp)
    }

    // Nhấp đúp vào thanh tiêu đề để đưa popup về vị trí mặc định ở góc trái
    const handleResetPosition = (e) => {
        if (e.target.closest('button, input, textarea, a, select')) return
        if (typeof window === 'undefined') return
        const height = isMinimized ? 50 : 600
        const defaultY = Math.max(15, window.innerHeight - height - 20)
        setPosition({ x: 20, y: defaultY })
        toast.success('Đã đưa cửa sổ về vị trí góc trái', { id: 'ai-reset-pos', duration: 1500 })
    }

    // Scroll to bottom when messages update
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages, isGenerating])

    // Detect page context on route change
    useEffect(() => {
        const detectContext = () => {
            const currentPath = router.pathname || (typeof window !== 'undefined' ? window.location.pathname : '')
            let title = 'Hệ thống DEM'

            const isSupported = 
                currentPath.includes('/programs') ||
                currentPath.includes('/academic-years') ||
                currentPath.includes('/standards') ||
                currentPath.includes('/criteria') ||
                currentPath.includes('/evidence')

            if (!isSupported) {
                setIsOpen(false)
                setIsMinimized(false)
                return
            }

            if (currentPath.includes('/programs')) title = 'Quản lý Chuyên đề'
            else if (currentPath.includes('/academic-years')) title = 'Quản lý chu kỳ'
            else if (currentPath.includes('/standards')) title = 'Quản lý Tiêu chuẩn'
            else if (currentPath.includes('/criteria')) title = 'Quản lý Tiêu chí'
            else if (currentPath.includes('/evidence')) title = 'Cây minh chứng'

            setPageContext({
                route: currentPath,
                pageTitle: title
            })
        }

        detectContext()
    }, [router.pathname])

    // Global listener so PageHeader or any button can open this assistant
    useEffect(() => {
        if (typeof window === 'undefined') return

        const handleOpen = (e) => {
            const detail = e.detail || {}
            setIsOpen(true)
            setIsMinimized(false)
            if (detail.pageTitle || detail.route) {
                setPageContext(prev => ({
                    route: detail.route || prev.route,
                    pageTitle: detail.pageTitle || prev.pageTitle
                }))
            }
        }

        window.addEventListener('dem:open-ai-assistant', handleOpen)
        window.openDemAiAssistant = (ctx) => {
            window.dispatchEvent(new CustomEvent('dem:open-ai-assistant', { detail: ctx }))
        }

        return () => {
            window.removeEventListener('dem:open-ai-assistant', handleOpen)
            delete window.openDemAiAssistant
        }
    }, [])

    // Đồng bộ đề xuất ra toàn cục cho Trang chính (ProgramList)
    const syncProposalToGlobal = (proposal) => {
        if (typeof window === 'undefined') return
        if (proposal && proposal.items?.length > 0) {
            window.__demActiveAiProposal = proposal
            try {
                sessionStorage.setItem('dem_active_ai_proposal', JSON.stringify(proposal))
            } catch (e) {}
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-update', { detail: proposal }))
        } else {
            window.__demActiveAiProposal = null
            try {
                sessionStorage.removeItem('dem_active_ai_proposal')
            } catch (e) {}
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-update', { detail: { action: 'clear' } }))
        }
    }

    // Lắng nghe hành động Duyệt/Hủy từ Trang chính
    useEffect(() => {
        const handleProposalAction = (e) => {
            const { action, messageId, count, updatedItems } = e?.detail || {}
            if (action === 'approved') {
                setMessages(prev => prev.map(msg => {
                    if (msg.id === messageId || (!messageId && msg.proposedData?.length)) {
                        return {
                            ...msg,
                            isSaved: true,
                            savedCount: count || msg.proposedData?.length
                        }
                    }
                    return msg
                }))
                syncProposalToGlobal(null)
            } else if (action === 'discarded') {
                setMessages(prev => prev.map(msg => {
                    if (msg.id === messageId || (!messageId && msg.proposedData?.length)) {
                        return {
                            ...msg,
                            proposedData: [],
                            text: `${msg.text}\n\n*(Đã hủy bỏ đề xuất dữ liệu này)*`
                        }
                    }
                    return msg
                }))
                syncProposalToGlobal(null)
            } else if (action === 'update-items' && updatedItems) {
                setMessages(prev => prev.map(msg => {
                    if (msg.id === messageId) {
                        return { ...msg, proposedData: updatedItems }
                    }
                    return msg
                }))
            }
        }

        window.addEventListener('dem:ai-proposal-action', handleProposalAction)
        return () => window.removeEventListener('dem:ai-proposal-action', handleProposalAction)
    }, [])

    // Seed welcome message when first opened
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            const welcomeText = isAdminOrManager
                ? `Xin chào! Tôi là Trợ lý sử dụng hệ thống. Tôi có thể hỗ trợ bạn nhập liệu tự động, tạo nhanh các chuyên đề, tiêu chuẩn, chu kỳ hoặc giải đáp thắc mắc thao tác trên trang **${pageContext.pageTitle}**.\n\nBạn cần hỗ trợ gì hôm nay?`
                : `Xin chào! Tôi là Trợ lý hướng dẫn sử dụng hệ thống. Bạn đang xem trang **${pageContext.pageTitle}**.\n\n📌 *Lưu ý: Bạn đang đăng nhập với quyền tra cứu và thực hiện nhiệm vụ. Chức năng khởi tạo hoặc thêm mới dữ liệu (chuyên đề, tiêu chuẩn, tiêu chí, chu kỳ...) chỉ dành cho Cán bộ quản lý & Quản trị viên. Tôi có thể giải đáp thắc mắc, hướng dẫn các bước thao tác và quy trình kiểm định chất lượng theo đúng quyền hạn.*\n\nBạn cần tôi hướng dẫn điều gì hôm nay?`

            setMessages([
                {
                    id: 'welcome-msg',
                    sender: 'bot',
                    text: welcomeText,
                    timestamp: new Date().toISOString()
                }
            ])
        }
    }, [isOpen, pageContext.pageTitle, isAdminOrManager])

    // Handle send message
    const handleSend = async (userText = input) => {
        const query = (userText || '').trim()
        if (!query || isGenerating) return

        const userMsg = {
            id: `user-${Date.now()}`,
            sender: 'user',
            text: query,
            timestamp: new Date().toISOString()
        }

        setMessages(prev => [...prev, userMsg])
        setInput('')
        setIsGenerating(true)

        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const payload = {
                prompt: query,
                pageContext: {
                    route: pageContext.route || router.pathname,
                    pageTitle: pageContext.pageTitle,
                    programId: typeof window !== 'undefined' ? window.__demCurrentProgramId : undefined,
                    academicYearId: typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : undefined,
                    programSubCycleId: typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : undefined,
                    standardId: typeof window !== 'undefined' ? window.__demCurrentStandardId : undefined,
                    userRoles: userRoles,
                    isAdminOrManager: isAdminOrManager
                }
            }

            const res = await axios.post(`${API_BASE}/api/ai-assistant/generate`, payload, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success) {
                // Chỉ người có quyền quản lý mới nhận proposedData để duyệt lưu
                const canCreate = isAdminOrManager
                const actionType = canCreate ? res.data.actionType : 'guide'
                const proposedItems = canCreate ? (res.data.proposedData || []).map((item, idx) => ({
                    ...item,
                    _tempId: `item-${idx}-${Date.now()}`,
                    isEditing: false
                })) : []

                const botMsg = {
                    id: `bot-${Date.now()}`,
                    sender: 'bot',
                    text: res.data.reply || (canCreate ? 'Dưới đây là dữ liệu tôi đã chuẩn bị cho bạn:' : 'Dưới đây là hướng dẫn dành cho bạn:'),
                    actionType: actionType,
                    proposedData: proposedItems,
                    isSaved: false,
                    timestamp: new Date().toISOString()
                }
                setMessages(prev => [...prev, botMsg])

                // Đồng bộ đề xuất ra trang chính chỉ khi người dùng có quyền quản lý
                if (canCreate && proposedItems.length > 0) {
                    syncProposalToGlobal({
                        action: 'new',
                        actionType: actionType || 'create_programs',
                        messageId: botMsg.id,
                        items: proposedItems,
                        replyText: botMsg.text,
                        pageTitle: pageContext.pageTitle
                    })
                }
            } else {
                toast.error(res.data?.message || 'Không thể tạo dữ liệu từ AI')
            }
        } catch (error) {
            console.error('Lỗi khi gọi AI Assistant:', error)
            const fallbackBotMsg = {
                id: `bot-err-${Date.now()}`,
                sender: 'bot',
                text: 'Xin lỗi, tôi gặp chút trục trặc khi kết nối đến máy chủ AI. Vui lòng thử lại sau ít giây!',
                timestamp: new Date().toISOString()
            }
            setMessages(prev => [...prev, fallbackBotMsg])
        } finally {
            setIsGenerating(false)
        }
    }

    // Toggle edit mode on a specific item in a proposal
    const handleToggleItemEdit = (messageId, tempId) => {
        setMessages(prev => prev.map(msg => {
            if (msg.id !== messageId) return msg
            const updatedItems = (msg.proposedData || []).map(item => {
                if (item._tempId === tempId) {
                    return { ...item, isEditing: !item.isEditing }
                }
                return item
            })
            syncProposalToGlobal({
                action: 'update',
                actionType: msg.actionType || 'create_programs',
                messageId,
                items: updatedItems
            })
            return { ...msg, proposedData: updatedItems }
        }))
    }

    // Update item field value
    const handleUpdateItemField = (messageId, tempId, field, value) => {
        setMessages(prev => prev.map(msg => {
            if (msg.id !== messageId) return msg
            const updatedItems = (msg.proposedData || []).map(item => {
                if (item._tempId === tempId) {
                    return { ...item, [field]: value }
                }
                return item
            })
            syncProposalToGlobal({
                action: 'update',
                actionType: msg.actionType || 'create_programs',
                messageId,
                items: updatedItems
            })
            return { ...msg, proposedData: updatedItems }
        }))
    }

    // Remove single item from proposal
    const handleRemoveItem = (messageId, tempId) => {
        setMessages(prev => prev.map(msg => {
            if (msg.id !== messageId) return msg
            const updatedItems = (msg.proposedData || []).filter(item => item._tempId !== tempId)
            syncProposalToGlobal({
                action: 'update',
                actionType: msg.actionType || 'create_programs',
                messageId,
                items: updatedItems
            })
            return { ...msg, proposedData: updatedItems }
        }))
    }

    // Cancel / discard entire proposal
    const handleDiscardProposal = (messageId) => {
        setMessages(prev => prev.map(msg => {
            if (msg.id !== messageId) return msg
            return {
                ...msg,
                proposedData: [],
                text: `${msg.text}\n\n*(Đã hủy bỏ đề xuất dữ liệu này)*`
            }
        }))
        syncProposalToGlobal(null)
        toast('Đã hủy đề xuất dữ liệu')
    }

    // Confirm & Save proposed programs into MongoDB
    const handleSaveProgramsToDatabase = async (message) => {
        const itemsToSave = message.proposedData || []
        if (itemsToSave.length === 0) {
            toast.error('Không có mục nào để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            let successCount = 0
            let errorMsg = ''

            for (const item of itemsToSave) {
                const payload = {
                    name: (item.name || '').trim(),
                    code: (item.code || '').trim().toUpperCase(),
                    effectiveDate: item.effectiveDate || '2025-01-01',
                    expiryDate: item.expiryDate || '2026-12-31',
                    objectives: item.objectives || '',
                    status: item.status || 'active'
                }

                try {
                    await apiMethods.programs.create(payload)
                    successCount++
                } catch (err) {
                    console.error('Lỗi khi lưu chuyên đề:', item.name, err)
                    errorMsg = err.response?.data?.message || err.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${itemsToSave.length} chuyên đề!`)

                // Mark proposal as saved
                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true,
                        savedCount: successCount
                    }
                }))

                syncProposalToGlobal(null)

                // Dispatch global event to trigger page data reload without manual F5
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'programs', count: successCount }
                    }))
                }
            } else {
                toast.error(`Lỗi khi lưu: ${errorMsg || 'Không thể tạo dữ liệu'}`)
            }

        } catch (error) {
            console.error('Lỗi khi duyệt chuyên đề:', error)
            toast.error('Có lỗi xảy ra khi lưu dữ liệu')
        } finally {
            setSavingMessageId(null)
        }
    }

    // Confirm & Save proposed cycle into MongoDB
    const handleSaveCycleToDatabase = async (message) => {
        const cycle = message.proposedData?.[0]
        if (!cycle) {
            toast.error('Không có thông tin chu kỳ để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            const normalizedSubCycles = (Array.isArray(cycle.subCycles) ? cycle.subCycles : [])
                .map((sc, idx) => ({
                    name: String(sc?.name || '').trim(),
                    startDate: sc?.startDate || undefined,
                    endDate: sc?.endDate || undefined,
                    status: sc?.status || 'active',
                    isCurrent: !!sc?.isCurrent,
                    order: typeof sc?.order === 'number' ? sc.order : (idx + 1)
                }))
                .filter(sc => sc.name)

            const payload = {
                name: String(cycle.name).trim(),
                code: `${cycle.startYear}-${cycle.endYear}`,
                startYear: Number(cycle.startYear),
                endYear: Number(cycle.endYear),
                startDate: cycle.startDate || `${cycle.startYear}-01-01`,
                endDate: cycle.endDate || `${cycle.endYear}-12-31`,
                description: cycle.description || '',
                status: cycle.status || 'active',
                isCurrent: !!cycle.isCurrent,
                subCycles: normalizedSubCycles
            }

            const res = await apiMethods.academicYears.create(payload)
            const result = res?.data || {}

            if (result.success || result.data) {
                const createdYear = result.data || result
                const newYearId = String(createdYear?._id || createdYear?.id || '')
                const yearHeaders = newYearId ? { 'x-academic-year': newYearId } : undefined

                if (newYearId && normalizedSubCycles.length > 0) {
                    try {
                        for (const sc of normalizedSubCycles) {
                            await apiMethods.academicYearSubCycles.create({
                                name: sc.name,
                                startDate: sc.startDate || undefined,
                                endDate: sc.endDate || undefined,
                                order: sc.order,
                                status: sc.status || 'active',
                                isCurrent: sc.isCurrent
                            }, yearHeaders).catch(() => {})
                        }
                    } catch (scErr) {
                        console.warn('Cảnh báo khi lưu SubCycles trong popup:', scErr)
                    }
                }

                toast.success(`Đã duyệt thành công ${payload.name}!`)

                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true
                    }
                }))

                syncProposalToGlobal(null)

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'academic-years' }
                    }))
                }
            } else {
                toast.error(result?.message || 'Không thể tạo Chu kỳ Đánh giá')
            }
        } catch (error) {
            console.error('Lỗi khi duyệt chu kỳ:', error)
            toast.error(error?.response?.data?.message || 'Có lỗi xảy ra khi lưu dữ liệu')
        } finally {
            setSavingMessageId(null)
        }
    }

    // Confirm & Save proposed standards into MongoDB
    const handleSaveStandardsToDatabase = async (message) => {
        const itemsToSave = message.proposedData || []
        if (itemsToSave.length === 0) {
            toast.error('Không có tiêu chuẩn nào để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            let successCount = 0
            let errorMsg = ''

            // Lấy thông tin giai đoạn, chuyên đề, chu kỳ từ trang hiện tại
            let subCycleId = typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null
            let progId = typeof window !== 'undefined' ? window.__demCurrentProgramId : null
            let yearId = typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null

            if (!subCycleId) {
                try {
                    const subRes = await apiMethods.programSubCycles.getAll({ status: 'active' })
                    const subs = subRes?.data?.data || []
                    const activeSub = subs.find(s => s.isCurrent) || subs[0]
                    if (activeSub) {
                        subCycleId = activeSub._id || activeSub.id
                        progId = activeSub.programId?._id || activeSub.programId || progId
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm giai đoạn:', e)
                }
            }

            for (const item of itemsToSave) {
                const codeNum = String(item.code || '').replace(/\D/g, '') || String(item.order || '1')
                const payload = {
                    name: (item.name || '').trim(),
                    code: codeNum.padStart(2, '0').slice(-2),
                    order: Number(item.order) || parseInt(codeNum, 10) || 1,
                    programSubCycleId: item.programSubCycleId || subCycleId,
                    ...(progId ? { programId: progId } : {}),
                    ...(yearId ? { academicYearId: yearId } : {}),
                    objectives: item.objectives || '',
                    evaluationCriteria: item.evaluationCriteria || []
                }

                try {
                    await apiMethods.standards.create(payload)
                    successCount++
                } catch (err) {
                    console.error('Lỗi khi lưu tiêu chuẩn:', item.name, err)
                    errorMsg = err.response?.data?.message || err.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${itemsToSave.length} tiêu chuẩn!`)

                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true,
                        savedCount: successCount
                    }
                }))

                syncProposalToGlobal(null)

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'standards', count: successCount }
                    }))
                }
            } else {
                toast.error(`Lỗi khi lưu: ${errorMsg || 'Không thể tạo tiêu chuẩn'}`)
            }

        } catch (error) {
            console.error('Lỗi khi duyệt tiêu chuẩn:', error)
            toast.error('Có lỗi xảy ra khi lưu dữ liệu tiêu chuẩn')
        } finally {
            setSavingMessageId(null)
        }
    }

    // Confirm & Save proposed criteria into MongoDB
    const handleSaveCriteriaToDatabase = async (message) => {
        const itemsToSave = message.proposedData || []
        if (itemsToSave.length === 0) {
            toast.error('Không có tiêu chí nào để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            let successCount = 0
            let errorMsg = ''

            let subCycleId = typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null
            let progId = typeof window !== 'undefined' ? window.__demCurrentProgramId : null
            let yearId = typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null
            let currentStdId = typeof window !== 'undefined' ? window.__demCurrentStandardId : null

            if (!currentStdId) {
                try {
                    const stdRes = await apiMethods.standards.getAll({
                        limit: 50,
                        ...(subCycleId ? { programSubCycleId: subCycleId } : {})
                    })
                    const stds = stdRes?.data?.data?.standards || stdRes?.data?.data || []
                    if (stds.length > 0) {
                        currentStdId = stds[0]._id || stds[0].id
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm tiêu chuẩn:', e)
                }
            }

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const item of itemsToSave) {
                const codeNum = String(item.code || '').replace(/\D/g, '') || String(item.order || '1')
                const targetStdId = item.standardId || currentStdId

                const payload = {
                    name: (item.name || '').trim(),
                    code: codeNum.padStart(2, '0').slice(-2),
                    order: Number(item.order) || parseInt(codeNum, 10) || 1,
                    standardId: targetStdId,
                    programSubCycleId: item.programSubCycleId || subCycleId,
                    ...(progId ? { programId: progId } : {}),
                    academicYearId: item.academicYearId || yearId,
                    requirements: item.requirements || '',
                    guidelines: item.guidelines || '',
                    status: item.status || 'active'
                }

                try {
                    await apiMethods.criteria.create(payload, yearHeaders)
                    successCount++
                } catch (err) {
                    console.error('Lỗi khi lưu tiêu chí:', item.name, err)
                    errorMsg = err.response?.data?.message || err.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${itemsToSave.length} tiêu chí!`)

                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true,
                        savedCount: successCount
                    }
                }))

                syncProposalToGlobal(null)

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'criteria', count: successCount }
                    }))
                }
            } else {
                toast.error(`Lỗi khi lưu: ${errorMsg || 'Không thể tạo tiêu chí'}`)
            }

        } catch (error) {
            console.error('Lỗi khi duyệt tiêu chí:', error)
            toast.error('Có lỗi xảy ra khi lưu dữ liệu tiêu chí')
        } finally {
            setSavingMessageId(null)
        }
    }

    // Confirm & Save proposed tree (standards and criteria) into MongoDB
    const handleSaveTreeToDatabase = async (message) => {
        const itemsToSave = message.proposedData || []
        if (itemsToSave.length === 0) {
            toast.error('Không có Tiêu chuẩn/Tiêu chí nào để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            let createdStdCount = 0
            let createdCritCount = 0
            let lastErr = ''

            let subCycleId = typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null
            let progId = typeof window !== 'undefined' ? window.__demCurrentProgramId : null
            let yearId = typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null

            if (!subCycleId) {
                try {
                    const subRes = await apiMethods.programSubCycles.getAll({ status: 'active' })
                    const subs = subRes?.data?.data || []
                    const activeSub = subs.find(s => s.isCurrent) || subs[0]
                    if (activeSub) {
                        subCycleId = activeSub._id || activeSub.id
                        progId = activeSub.programId?._id || activeSub.programId || progId
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm giai đoạn:', e)
                }
            }

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const std of itemsToSave) {
                const stdCodeNum = String(std.code || '').replace(/\D/g, '') || String(std.order || '1')
                const stdCode = stdCodeNum.padStart(2, '0').slice(-2)

                let targetStdId = null

                try {
                    const stdPayload = {
                        name: String(std.name || `Tiêu chuẩn ${stdCode}`).trim(),
                        code: stdCode,
                        order: Number(std.order) || parseInt(stdCode, 10) || 1,
                        programSubCycleId: std.programSubCycleId || subCycleId,
                        ...(progId ? { programId: progId } : {}),
                        ...(yearId ? { academicYearId: yearId } : {}),
                        objectives: std.objectives || `Tiêu chuẩn ${stdCode}: ${std.name}`,
                        evaluationCriteria: []
                    }
                    const resStd = await apiMethods.standards.create(stdPayload, yearHeaders)
                    const createdStd = resStd?.data?.data || resStd?.data
                    targetStdId = createdStd?._id || createdStd?.id
                    createdStdCount++
                } catch (errStd) {
                    console.warn(`Tiêu chuẩn ${stdCode} không thể tạo mới, thử tìm tiêu chuẩn hiện có:`, errStd)
                    lastErr = errStd?.response?.data?.message || errStd.message

                    try {
                        const existingRes = await apiMethods.standards.getAll({
                            programSubCycleId: subCycleId,
                            ...(progId ? { programId: progId } : {})
                        }, yearHeaders)
                        const existingList = existingRes?.data?.data?.standards || existingRes?.data?.data || []
                        const found = existingList.find(s => String(s.code).padStart(2, '0') === stdCode)
                        if (found) {
                            targetStdId = found._id || found.id
                        }
                    } catch (findErr) {
                        console.error('Không thể tìm tiêu chuẩn hiện có:', findErr)
                    }
                }

                if (targetStdId && Array.isArray(std.criteria) && std.criteria.length > 0) {
                    for (const crit of std.criteria) {
                        try {
                            const critCodeNum = String(crit.code || '').replace(/\D/g, '') || String(crit.order || '1')
                            const critCode = critCodeNum.padStart(2, '0').slice(-2)
                            const critPayload = {
                                standardId: targetStdId,
                                name: String(crit.name || `Tiêu chí ${std.order || stdCode}.${critCode}`).trim(),
                                code: critCode,
                                order: Number(crit.order) || parseInt(critCode, 10) || 1,
                                requirements: crit.requirements || crit.name || `Yêu cầu đánh giá tiêu chí ${stdCode}.${critCode}`,
                                guidelines: crit.guidelines || ''
                            }
                            await apiMethods.criteria.create(critPayload, yearHeaders)
                            createdCritCount++
                        } catch (critErr) {
                            console.error('Lỗi khi tạo tiêu chí:', crit.name, critErr)
                            lastErr = critErr?.response?.data?.message || critErr.message
                        }
                    }
                }
            }

            if (createdStdCount > 0 || createdCritCount > 0) {
                toast.success(`Đã duyệt thành công ${createdStdCount} Tiêu chuẩn và ${createdCritCount} Tiêu chí vào Cây Minh Chứng!`)

                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true,
                        savedCount: createdStdCount + createdCritCount
                    }
                }))

                syncProposalToGlobal(null)

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'tree', count: createdStdCount }
                    }))
                }
            } else {
                toast.error(`Lỗi khi lưu: ${lastErr || 'Không thể tạo Tiêu chuẩn / Tiêu chí'}`)
            }
        } catch (error) {
            console.error('Lỗi khi duyệt Cây minh chứng:', error)
            toast.error('Có lỗi xảy ra khi lưu dữ liệu Cây minh chứng')
        } finally {
            setSavingMessageId(null)
        }
    }

    // Confirm & Save proposed evidences into MongoDB
    const handleSaveEvidencesToDatabase = async (message) => {
        const itemsToSave = message.proposedData || []
        if (itemsToSave.length === 0) {
            toast.error('Không có Minh chứng nào để lưu!')
            return
        }

        try {
            setSavingMessageId(message.id)
            let successCount = 0
            let lastErr = ''

            let subCycleId = typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null
            let progId = typeof window !== 'undefined' ? window.__demCurrentProgramId : null
            let yearId = typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null

            if (!subCycleId) {
                try {
                    const subRes = await apiMethods.programSubCycles.getAll({ status: 'active' })
                    const subs = subRes?.data?.data || []
                    const activeSub = subs.find(s => s.isCurrent) || subs[0]
                    if (activeSub) {
                        subCycleId = activeSub._id || activeSub.id
                        progId = activeSub.programId?._id || activeSub.programId || progId
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm giai đoạn:', e)
                }
            }

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const ev of itemsToSave) {
                const payload = {
                    name: String(ev.name || '').trim(),
                    code: String(ev.code || '').trim().toUpperCase(),
                    description: ev.description || '',
                    programId: ev.programId || progId,
                    programSubCycleId: ev.programSubCycleId || subCycleId,
                    academicYearId: ev.academicYearId || yearId,
                    standardId: ev.standardId,
                    criteriaId: ev.criteriaId,
                    documentNumber: ev.documentNumber || '',
                    issuingAgency: ev.issuingAgency || '',
                    issueDate: ev.issueDate || new Date().toISOString(),
                    effectiveDate: ev.effectiveDate || new Date().toISOString(),
                    status: 'new'
                }

                try {
                    await apiMethods.evidences.create(payload, yearHeaders)
                    successCount++
                } catch (err) {
                    console.error('Lỗi khi lưu minh chứng:', ev.name, err)
                    lastErr = err?.response?.data?.message || err.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${itemsToSave.length} Minh chứng vào Cây Minh Chứng!`)

                setMessages(prev => prev.map(msg => {
                    if (msg.id !== message.id) return msg
                    return {
                        ...msg,
                        isSaved: true,
                        savedCount: successCount
                    }
                }))

                syncProposalToGlobal(null)

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'tree', count: successCount }
                    }))
                }
            } else {
                toast.error(`Lỗi khi lưu: ${lastErr || 'Không thể tạo Minh chứng'}`)
            }

        } catch (error) {
            console.error('Lỗi khi duyệt minh chứng:', error)
            toast.error('Có lỗi xảy ra khi lưu dữ liệu minh chứng')
        } finally {
            setSavingMessageId(null)
        }
    }

    const isCyclePage = pageContext.route?.includes('academic-year') || pageContext.pageTitle?.toLowerCase().includes('chu kỳ')
    const isStandardsPage = pageContext.route?.includes('standard') || pageContext.pageTitle?.toLowerCase().includes('tiêu chuẩn')
    const isEvidencePage = pageContext.route?.includes('evidence') || pageContext.pageTitle?.toLowerCase().includes('minh chứng') || pageContext.pageTitle?.toLowerCase().includes('cây')

    const quickSuggestions = !isAdminOrManager ? (
        isEvidencePage ? [
            'Hướng dẫn sử dụng Cây Minh Chứng',
            'Quy trình thu thập và liên kết minh chứng',
            'Cách tra cứu tiêu chuẩn và tiêu chí',
            'Ý nghĩa các đầu mã minh chứng H1, H2...'
        ] : isCyclePage ? [
            'Hướng dẫn xem chu kỳ và giai đoạn',
            'Ý nghĩa của chu kỳ đánh giá chất lượng',
            'Giai đoạn chính là gì?',
            'Quy trình đánh giá theo các mốc thời gian'
        ] : isStandardsPage ? [
            'Hướng dẫn tra cứu danh mục tiêu chuẩn',
            'Quy định về bộ tiêu chuẩn kiểm định chất lượng',
            'Tiêu chuẩn bao gồm những nội dung gì?',
            'Hướng dẫn thao tác trang này'
        ] : [
            'Hướng dẫn tra cứu Chuyên đề đánh giá',
            'Thời hạn hiệu lực của chuyên đề là gì?',
            'Quy trình kiểm định chất lượng chương trình đào tạo',
            'Hướng dẫn thao tác trên trang này'
        ]
    ) : (
        isEvidencePage ? [
            'Tạo 5 minh chứng có đầu mã H cho tiêu chuẩn 1 và tiêu chí 1',
            'Tạo bộ tiêu chuẩn và tiêu chí mẫu cho chuyên đề này',
            'Tạo 2 tiêu chuẩn mỗi tiêu chuẩn 2 tiêu chí',
            'Tiêu chuẩn 1: Quản trị và Lãnh đạo',
            'Hướng dẫn sử dụng Cây Minh Chứng'
        ] : isCyclePage ? [
            'Tạo chu kỳ 2025 đến 2030 với 3 giai đoạn',
            'Tạo chu kỳ 2025 đến 2026 với 2 giai đoạn',
            'Chọn giai đoạn 1 là giai đoạn chính',
            'Hướng dẫn tạo chu kỳ và phân kỳ'
        ] : isStandardsPage ? [
            'Tiêu chuẩn 1. Tầm nhìn, sứ mạng và văn hóa',
            'Tạo 5 tiêu chuẩn mẫu kiểm định chất lượng',
            'Tiêu chuẩn 2. Quản trị, lãnh đạo và quản lý',
            'Hướng dẫn thao tác trang này'
        ] : [
            'Tạo 3 chuyên đề kiểm định chất lượng 2025',
            'Tạo chuyên đề CTĐT Công nghệ thông tin',
            'Tạo chuyên đề Đánh giá cơ sở giáo dục đại học',
            'Hướng dẫn thao tác trang này'
        ]
    )

    if (!isOpen) return null

    return (
        <div
            ref={popupRef}
            style={{
                position: 'fixed',
                left: `${position.x}px`,
                top: `${position.y}px`,
                zIndex: 9999,
                touchAction: 'none',
                transition: isDragging ? 'none' : 'box-shadow 0.2s, transform 0.15s ease-out'
            }}
            className="select-none"
        >
            {isMinimized ? (
                /* Thanh thu nhỏ dạng pill màu xanh CMC */
                <div
                    onPointerDown={handlePointerDown}
                    onClick={() => {
                        if (!hasDraggedRef.current) {
                            setIsMinimized(false)
                        }
                    }}
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#2f6fd6] text-white shadow-2xl border-2 border-white/20 cursor-grab active:cursor-grabbing hover:bg-[#2563eb] transition-all hover:scale-105"
                    title="Nhấn giữ và kéo để di chuyển (Nhấp để mở rộng)"
                >
                    <div className="w-6 h-6 rounded-lg bg-white/20 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                        <Lightbulb className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-xs font-bold truncate max-w-[240px] text-white">
                        {isAdminOrManager ? 'Trợ lý thao tác & nhập liệu' : 'Trợ lý hướng dẫn'} ({pageContext.pageTitle})
                    </span>
                    <div className="text-white/80 px-0.5 pointer-events-none">
                        <GripHorizontal className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            setIsOpen(false)
                        }}
                        className="p-1 rounded-md text-white/90 hover:text-white hover:bg-white/20 transition-colors"
                        title="Đóng"
                    >
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                </div>
            ) : (
                /* Cửa sổ Popup Chat trực tiếp có thể kéo thả toàn màn hình */
                <div className="w-[390px] sm:w-[460px] max-w-[calc(100vw-2.5rem)] h-[650px] max-h-[88vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 animate-in fade-in duration-200">
                    
                    {/* Header Popup màu xanh với icon bóng đèn */}
                    <div
                        onPointerDown={handlePointerDown}
                        onDoubleClick={handleResetPosition}
                        className="px-4 py-3 bg-[#2f6fd6] dark:bg-[#1e50a2] text-white flex items-center justify-between shadow-xs flex-shrink-0 cursor-grab active:cursor-grabbing select-none border-b border-[#255ebd] dark:border-blue-900 rounded-t-2xl"
                        title="Nhấn giữ và kéo để di chuyển (Nhấp đúp để về góc trái)"
                    >
                        <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
                            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center flex-shrink-0 border border-white/25 shadow-xs">
                                <Lightbulb className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-bold text-white tracking-wide truncate">
                                    {isAdminOrManager ? 'Trợ lý thao tác & nhập liệu' : 'Trợ lý hướng dẫn sử dụng'}
                                </h3>
                                <p className="text-xs text-blue-100 truncate font-semibold">
                                    {pageContext.pageTitle} {!isAdminOrManager && '• Chế độ hướng dẫn'}
                                </p>
                            </div>
                        </div>

                        {/* Cụm nút điều khiển */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                                type="button"
                                onClick={async () => {
                                    const confirmed = await confirmModal({
                                        title: 'Làm mới đoạn chat',
                                        message: 'Bạn có chắc chắn muốn xóa đoạn chat và bắt đầu lại?',
                                        confirmText: 'Làm mới',
                                        type: 'warning'
                                    })
                                    if (confirmed) {
                                        setMessages([])
                                    }
                                }}
                                className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
                                title="Làm mới đoạn chat"
                            >
                                <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsMinimized(true)}
                                className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
                                title="Thu nhỏ"
                            >
                                <Minus className="w-4 h-4 stroke-[2.5]" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
                                title="Đóng popup"
                            >
                                <X className="w-4 h-4 stroke-[2.5]" />
                            </button>
                        </div>
                    </div>

                    {/* Chat Messages Body */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950 text-xs">
                        {messages.map((msg) => {
                            const isUser = msg.sender === 'user'

                            if (isUser) {
                                return (
                                    <div key={msg.id} className="flex justify-end">
                                        <div className="max-w-[85%] rounded-2xl rounded-tr-xs px-4 py-2.5 leading-relaxed text-[13px] bg-blue-600 dark:bg-blue-600 text-white shadow-xs font-normal">
                                            <div className="whitespace-pre-wrap leading-relaxed">
                                                {renderFormattedText(msg.text, true)}
                                            </div>
                                        </div>
                                    </div>
                                )
                            }

                            return (
                                <div key={msg.id} className="flex items-start gap-2.5 max-w-[96%]">
                                    {/* Bot Avatar dùng icon bóng đèn */}
                                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800/60 flex items-center justify-center flex-shrink-0 text-[#2f6fd6] dark:text-blue-400 shadow-2xs mt-0.5">
                                        <Lightbulb className="w-4 h-4 text-[#2f6fd6] dark:text-blue-400" />
                                    </div>

                                    <div className="flex-1 space-y-2 min-w-0">
                                        {/* Bong bóng tin nhắn bot */}
                                        <div className="rounded-2xl rounded-tl-xs p-3.5 leading-relaxed text-[13px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 shadow-2xs">
                                            <div className="whitespace-pre-wrap leading-relaxed">
                                                {renderFormattedText(msg.text, false)}
                                            </div>
                                        </div>

                                        {/* THẺ ĐỀ XUẤT DỮ LIỆU (Proposal Card) - Chỉ hiển thị cho người có quyền quản trị/quản lý */}
                                        {isAdminOrManager && !isUser && msg.proposedData && msg.proposedData.length > 0 && (
                                            <div className="w-full mt-2 rounded-2xl border-2 border-[#8daff0]/60 dark:border-blue-500/40 bg-white dark:bg-slate-900 p-3.5 space-y-3 shadow-xs">
                                            <div className="flex items-center justify-between pb-2 border-b border-sky-200 dark:border-sky-800/60">
                                                <div className="flex items-center gap-1.5">
                                                    <BookOpen className="w-4 h-4 text-sky-600" />
                                                    <span className="text-xs font-black uppercase tracking-wide text-sky-900 dark:text-sky-200">
                                                        {msg.actionType === 'create_evidences'
                                                            ? `Đề xuất Minh chứng (${msg.proposedData.length} MC)`
                                                            : msg.actionType === 'create_standards_and_criteria'
                                                                ? `Đề xuất Cây Minh Chứng (${msg.proposedData.length} TC)`
                                                                : msg.actionType === 'create_cycle'
                                                                    ? `Đề xuất (${msg.proposedData[0]?.name || 'Chu kỳ mới'})`
                                                                    : msg.actionType === 'create_standards'
                                                                        ? `Đề xuất (${msg.proposedData.length} tiêu chuẩn)`
                                                                        : msg.actionType === 'create_criteria'
                                                                            ? `Đề xuất (${msg.proposedData.length} tiêu chí)`
                                                                            : `Đề xuất (${msg.proposedData.length} chuyên đề)`}
                                                    </span>
                                                </div>
                                                {msg.isSaved && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
                                                        <CheckCircle2 className="w-3 h-3" />
                                                        Đã duyệt
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                                {msg.isSaved
                                                    ? 'Dữ liệu đã được duyệt và cập nhật lên hệ thống.'
                                                    : 'Kiểm tra thông tin bên dưới và bấm "Duyệt" để hoàn tất.'}
                                            </p>

                                            {/* HIỂN THỊ ĐỀ XUẤT MINH CHỨNG (EVIDENCES) */}
                                            {msg.actionType === 'create_evidences' ? (
                                                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                                                    {msg.proposedData.map((ev, evIdx) => (
                                                        <div key={ev._tempId || evIdx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                                                    {ev.code}
                                                                </span>
                                                                {ev.criteriaCode && (
                                                                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 truncate max-w-[170px]" title={ev.criteriaName}>
                                                                        TC {ev.criteriaCode}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="font-bold text-xs text-slate-800 dark:text-slate-100 leading-snug">
                                                                {evIdx + 1}. {ev.name}
                                                            </p>
                                                            {ev.documentNumber && (
                                                                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                                                                    <span>Số VB: <strong className="text-slate-700 dark:text-slate-300">{ev.documentNumber}</strong></span>
                                                                    {ev.issuingAgency && <span>• CQ: {ev.issuingAgency}</span>}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : msg.actionType === 'create_standards_and_criteria' ? (
                                                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                                                    {msg.proposedData.map((std, sIdx) => (
                                                        <div key={std._tempId || sIdx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
                                                            <div className="flex items-center justify-between">
                                                                <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                                                                    {sIdx + 1}. {std.name}
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                                                                    TC {std.code}
                                                                </span>
                                                            </div>
                                                            <div className="pl-2 border-l-2 border-sky-300 dark:border-slate-700 space-y-1 mt-1">
                                                                {(std.criteria || []).map((crit, cIdx) => (
                                                                    <div key={crit._tempId || cIdx} className="text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-1">
                                                                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400 flex-shrink-0">
                                                                            {crit.fullCode || `${std.code}.${crit.code}`}:
                                                                        </span>
                                                                        <span className="line-clamp-1">{crit.name}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : msg.actionType === 'create_cycle' ? (
                                                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                                                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 space-y-2 shadow-2xs">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs font-black text-slate-800 dark:text-white">
                                                                {msg.proposedData[0]?.name}
                                                            </span>
                                                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                                                                {msg.proposedData[0]?.code}
                                                            </span>
                                                        </div>
                                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                                            <Calendar className="w-3 h-3 text-sky-500" />
                                                            <span>Hiệu lực: {msg.proposedData[0]?.startDate} → {msg.proposedData[0]?.endDate}</span>
                                                        </p>

                                                        {/* Danh sách các giai đoạn con */}
                                                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                                Giai đoạn ({msg.proposedData[0]?.subCycles?.length || 0})
                                                            </p>
                                                            {(msg.proposedData[0]?.subCycles || []).map((sc, scIdx) => (
                                                                <div
                                                                    key={scIdx}
                                                                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                                                                >
                                                                    <div className="min-w-0 pr-2">
                                                                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                                                                            {sc.name}
                                                                        </p>
                                                                        <p className="text-[10px] text-slate-500">
                                                                            {sc.startDate} → {sc.endDate}
                                                                        </p>
                                                                    </div>
                                                                    {sc.isCurrent && (
                                                                        <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300">
                                                                            ⭐ Chính
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : msg.actionType === 'create_criteria' ? (
                                                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                                                    {msg.proposedData.map((crit, cIdx) => (
                                                        <div key={crit._tempId || cIdx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 space-y-1.5 shadow-2xs">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                                                    {crit.fullCode || `TC ${crit.code}`}
                                                                </span>
                                                                {crit.standardName && (
                                                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[170px]" title={crit.standardName}>
                                                                        TC: {crit.standardName}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="font-bold text-xs text-slate-800 dark:text-slate-100 leading-snug">
                                                                {cIdx + 1}. {crit.name}
                                                            </p>
                                                            {crit.requirements && (
                                                                <p className="text-[10px] text-slate-600 dark:text-slate-400 line-clamp-2 italic whitespace-pre-line">
                                                                    {crit.requirements}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                /* HIỂN THỊ DANH SÁCH CHUYÊN ĐỀ */
                                                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                                                    {msg.proposedData.map((item, idx) => (
                                                        <div
                                                            key={item._tempId || idx}
                                                            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 space-y-1.5 shadow-2xs"
                                                        >
                                                            {item.isEditing ? (
                                                                <div className="space-y-2 pt-1">
                                                                    <div>
                                                                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                                            {msg.actionType === 'create_standards' ? 'Tên tiêu chuẩn' : msg.actionType === 'create_criteria' ? 'Tên tiêu chí' : 'Tên chuyên đề'}
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            value={item.name || ''}
                                                                            onChange={(e) => handleUpdateItemField(msg.id, item._tempId, 'name', e.target.value)}
                                                                            className="w-full px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                                                        />
                                                                    </div>

                                                                    <div className="grid grid-cols-2 gap-2">
                                                                        <div>
                                                                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                                                {msg.actionType === 'create_standards' ? 'Mã tiêu chuẩn (1-2 số)' : msg.actionType === 'create_criteria' ? 'Mã tiêu chí (1-2 số)' : 'Mã chuyên đề'}
                                                                            </label>
                                                                            <input
                                                                                type="text"
                                                                                value={item.code || ''}
                                                                                onChange={(e) => handleUpdateItemField(msg.id, item._tempId, 'code', e.target.value.toUpperCase())}
                                                                                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                                                                            />
                                                                        </div>
                                                                        {msg.actionType !== 'create_standards' && msg.actionType !== 'create_criteria' && (
                                                                            <div>
                                                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Ngày hiệu lực</label>
                                                                                <input
                                                                                    type="date"
                                                                                    value={item.effectiveDate || ''}
                                                                                    onChange={(e) => handleUpdateItemField(msg.id, item._tempId, 'effectiveDate', e.target.value)}
                                                                                    className="w-full px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <div>
                                                                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                                            {msg.actionType === 'create_criteria' ? 'Yêu cầu đánh giá' : 'Mục tiêu'}
                                                                        </label>
                                                                        <textarea
                                                                            rows={2}
                                                                            value={msg.actionType === 'create_criteria' ? (item.requirements || item.objectives || '') : (item.objectives || '')}
                                                                            onChange={(e) => handleUpdateItemField(msg.id, item._tempId, msg.actionType === 'create_criteria' ? 'requirements' : 'objectives', e.target.value)}
                                                                            className="w-full px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                                                        />
                                                                    </div>

                                                                    <div className="flex justify-end">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleToggleItemEdit(msg.id, item._tempId)}
                                                                            className="px-2 py-1 text-[11px] font-bold text-sky-600 bg-sky-50 rounded-lg"
                                                                        >
                                                                            Xong
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div>
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <div className="min-w-0">
                                                                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 mb-1">
                                                                                {msg.actionType === 'create_standards' ? `Tiêu chuẩn ${item.code}` : msg.actionType === 'create_criteria' ? `Tiêu chí ${item.fullCode || item.code}` : item.code}
                                                                            </span>
                                                                            <p className="font-bold text-slate-900 dark:text-white leading-snug">
                                                                                {idx + 1}. {item.name}
                                                                            </p>
                                                                        </div>

                                                                        {!msg.isSaved && (
                                                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleToggleItemEdit(msg.id, item._tempId)}
                                                                                    className="p-1 rounded text-slate-400 hover:text-sky-600"
                                                                                    title="Chỉnh sửa mục này"
                                                                                >
                                                                                    <Edit3 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleRemoveItem(msg.id, item._tempId)}
                                                                                    className="p-1 rounded text-slate-400 hover:text-rose-600"
                                                                                    title="Xóa mục này"
                                                                                >
                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {msg.actionType !== 'create_standards' && msg.actionType !== 'create_criteria' && (
                                                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                                                                            <Calendar className="w-3 h-3" />
                                                                            <span>Hiệu lực: {item.effectiveDate || '2025-01-01'} → {item.expiryDate || '2026-12-31'}</span>
                                                                        </p>
                                                                    )}

                                                                    {(item.objectives || item.requirements) && (
                                                                        <p className="text-[10px] text-slate-600 dark:text-slate-400 italic line-clamp-2 mt-0.5">
                                                                            {item.objectives || item.requirements}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Nút thao tác Duyệt / Hủy */}
                                            {!msg.isSaved ? (
                                                <div className="pt-2 border-t border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDiscardProposal(msg.id)}
                                                        className="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 dark:border-rose-900/60 transition-colors"
                                                    >
                                                        Hủy
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={savingMessageId === msg.id}
                                                        onClick={() => {
                                                            if (msg.actionType === 'create_evidences') {
                                                                handleSaveEvidencesToDatabase(msg)
                                                            } else if (msg.actionType === 'create_standards_and_criteria') {
                                                                handleSaveTreeToDatabase(msg)
                                                            } else if (msg.actionType === 'create_cycle') {
                                                                handleSaveCycleToDatabase(msg)
                                                            } else if (msg.actionType === 'create_standards') {
                                                                handleSaveStandardsToDatabase(msg)
                                                            } else if (msg.actionType === 'create_criteria') {
                                                                handleSaveCriteriaToDatabase(msg)
                                                            } else {
                                                                handleSaveProgramsToDatabase(msg)
                                                            }
                                                        }}
                                                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all active:scale-95 disabled:opacity-50"
                                                    >
                                                        {savingMessageId === msg.id ? (
                                                            <>
                                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                <span>Đang duyệt...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                                                <span>Duyệt</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="pt-2 border-t border-emerald-200 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                                    <span>Đã duyệt thành công. Dữ liệu đang hiển thị trên trang.</span>
                                                </div>
                                            )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}

                        {isGenerating && (
                            <div className="flex items-start gap-2.5 max-w-[96%]">
                                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800/60 flex items-center justify-center flex-shrink-0 text-[#2f6fd6] dark:text-blue-400 shadow-2xs mt-0.5">
                                    <Lightbulb className="w-4 h-4 text-[#2f6fd6] dark:text-blue-400" />
                                </div>
                                <div className="rounded-2xl rounded-tl-xs px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-2 text-xs shadow-2xs">
                                    <Loader2 className="w-4 h-4 animate-spin text-[#2f6fd6] dark:text-blue-400" />
                                    <span className="font-medium">Trợ lý ảo đang chuẩn bị câu trả lời...</span>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick suggestion chips */}
                    {messages.length <= 2 && (
                        <div
                            className="px-3 py-2 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-[11px] flex-shrink-0"
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        >
                            {quickSuggestions.map((sug, sIdx) => (
                                <button
                                    key={sIdx}
                                    type="button"
                                    onClick={() => handleSend(sug)}
                                    className="px-3 py-1.5 rounded-full whitespace-nowrap bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-500/40 hover:border-blue-500 dark:hover:border-blue-400 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-300 hover:bg-blue-50/50 dark:hover:bg-slate-700/60 transition-all shadow-2xs font-medium"
                                >
                                    + {sug}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Chat Input Bar với Nút Gửi nằm ngay bên phải thanh nhập thông tin */}
                    <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 flex-shrink-0">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault()
                                handleSend()
                            }}
                            className="flex items-center gap-2"
                        >
                            <div className="flex-1 rounded-xl border-2 border-blue-400/80 dark:border-blue-500/50 bg-white dark:bg-slate-950 focus-within:border-blue-600 focus-within:dark:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all px-3 py-1.5 shadow-2xs flex items-center">
                                <textarea
                                    ref={textareaRef}
                                    rows={1}
                                    value={input}
                                    onChange={(e) => {
                                        setInput(e.target.value)
                                        adjustTextareaHeight()
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault()
                                            handleSend()
                                        }
                                    }}
                                    placeholder="Nhập tin nhắn..."
                                    className="w-full text-xs sm:text-sm leading-relaxed bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none min-h-[38px] max-h-[120px] resize-none overflow-y-auto block"
                                    style={{
                                        scrollbarWidth: 'thin',
                                        scrollbarColor: '#475569 transparent'
                                    }}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={!input.trim() || isGenerating}
                                className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 active:scale-95 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs flex items-center justify-center flex-shrink-0"
                                title="Gửi tin nhắn"
                            >
                                <Send className="w-5 h-5 text-white fill-white" />
                            </button>
                        </form>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 text-right pr-2 pt-1.5 select-none">
                            Enter để gửi • Shift+Enter xuống dòng
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
