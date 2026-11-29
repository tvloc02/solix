import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import {
    BookOpen,
    Search,
    ChevronRight,
    ChevronDown,
    ExternalLink,
    Copy,
    Printer,
    Play,
    Pause,
    Volume2,
    Maximize2,
    CheckCircle2,
    Clock,
    User,
    Lock,
    MapPin,
    FileText,
    ArrowLeft,
    Check,
    HelpCircle,
    X,
    Sun,
    Moon,
    Sparkles,
    Eye,
    Layers,
    ListChecks,
    Video,
    Image as ImageIcon,
    Filter,
    Share2,
    ZoomIn,
    ArrowUp,
    Loader2
} from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import SignatureTableMockup from './SignatureTableMockup'
import { useApp } from '../../contexts/AppContext'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

export default function UserGuideView() {
    const router = useRouter()
    const { state: appState, actions: appActions } = useApp()

    // Dynamic guide sections loaded directly from Database
    const [guideSections, setGuideSections] = useState([])
    const [loading, setLoading] = useState(true)

    // Active Category & Item
    const [activeSectionId, setActiveSectionId] = useState('')
    const [activeItemId, setActiveItemId] = useState('')
    const [searchQuery, setSearchQuery] = useState('')
    const [filterMode, setFilterMode] = useState('all') // 'all' | 'guide' | 'image' | 'video'

    // Video playback simulation state
    const [playingVideos, setPlayingVideos] = useState({})

    // Lightbox modal state
    const [lightboxImage, setLightboxImage] = useState(null)

    // Active heading on scroll
    const [activeHeadingId, setActiveHeadingId] = useState('')

    // Mobile sidebar toggle
    const [mobileNavOpen, setMobileNavOpen] = useState(false)

    // Expand/collapse categories
    const [expandedCategories, setExpandedCategories] = useState({})

    // 1. TẢI DỮ LIỆU THỰC TẾ TRỰC TIẾP TỪ CSDL MONGODB (KHÔNG HARD-CODE, KHÔNG DỮ LIỆU ẢO)
    const fetchGuideData = async () => {
        try {
            setLoading(true)
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await axios.get(`${API_BASE}/api/user-guide`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })

            if (res.data?.success && res.data.sections) {
                const fetchedSections = res.data.sections || []
                setGuideSections(fetchedSections)

                // Khởi tạo mở rộng tất cả các danh mục
                const initExpanded = {}
                fetchedSections.forEach(sec => {
                    initExpanded[sec.id] = true
                })
                setExpandedCategories(initExpanded)

                // Chọn mục đầu tiên nếu chưa chọn
                if (fetchedSections.length > 0 && fetchedSections[0].items?.length > 0) {
                    setActiveSectionId(fetchedSections[0].id)
                    setActiveItemId(fetchedSections[0].items[0]._id || fetchedSections[0].items[0].id)
                }
            }
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu hướng dẫn từ CSDL:', error)
            toast.error('Không thể kết nối đến máy chủ CSDL hướng dẫn sử dụng')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchGuideData()
    }, [])

    // Find current active item from database data
    const currentSection = guideSections.find(sec =>
        sec.items?.some(it => (it._id === activeItemId || it.id === activeItemId))
    ) || guideSections[0]

    const currentItem = currentSection?.items?.find(it => (it._id === activeItemId || it.id === activeItemId)) || currentSection?.items?.[0]

    // Sync active category if item changes
    useEffect(() => {
        if (currentSection && currentSection.id !== activeSectionId) {
            setActiveSectionId(currentSection.id)
        }
    }, [activeItemId, currentSection])

    // Keyboard shortcut Ctrl+K for search
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault()
                const searchInput = document.getElementById('guide-search-input')
                if (searchInput) searchInput.focus()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Scrollspy for On This Page
    useEffect(() => {
        if (!currentItem?.subsections) return
        const handleScroll = () => {
            const headings = currentItem.subsections.map((sub, idx) => document.getElementById(`sub-${sub._id || idx}`))
            const scrollPosition = window.scrollY + 180

            for (let i = headings.length - 1; i >= 0; i--) {
                const heading = headings[i]
                if (heading && heading.offsetTop <= scrollPosition) {
                    setActiveHeadingId(`sub-${currentItem.subsections[i]._id || i}`)
                    return
                }
            }
            if (currentItem.subsections[0]) {
                setActiveHeadingId(`sub-${currentItem.subsections[0]._id || 0}`)
            }
        }

        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [currentItem])

    const toggleCategory = (catId) => {
        setExpandedCategories(prev => ({
            ...prev,
            [catId]: !prev[catId]
        }))
    }

    const scrollToSection = (subDomId) => {
        const el = document.getElementById(subDomId)
        if (el) {
            const offsetTop = el.getBoundingClientRect().top + window.pageYOffset - 90
            window.scrollTo({ top: offsetTop, behavior: 'smooth' })
            setActiveHeadingId(subDomId)
        }
    }

    const handleCopyLink = () => {
        if (typeof window !== 'undefined') {
            navigator.clipboard.writeText(window.location.href)
            toast.success('Đã sao chép liên kết hướng dẫn!')
        }
    }

    const handlePrint = () => {
        if (typeof window !== 'undefined') {
            window.print()
        }
    }

    const togglePlayVideo = (subId) => {
        setPlayingVideos(prev => ({
            ...prev,
            [subId]: !prev[subId]
        }))
    }

    // Filter items based on search query
    const searchFilteredSections = guideSections.map(section => {
        const matchingItems = (section.items || []).filter(item => {
            if (!searchQuery.trim()) return true
            const q = searchQuery.toLowerCase()
            const matchTitle = (item.title || '').toLowerCase().includes(q)
            const matchSummary = (item.summary || '').toLowerCase().includes(q)
            const matchSubsections = (item.subsections || []).some(sub =>
                (sub.title || '').toLowerCase().includes(q) ||
                (sub.operation || '').toLowerCase().includes(q) ||
                (sub.steps || []).some(st => (st || '').toLowerCase().includes(q))
            )
            return matchTitle || matchSummary || matchSubsections
        })
        return {
            ...section,
            items: matchingItems
        }
    }).filter(sec => (sec.items || []).length > 0)

    if (loading) {
        return (
            <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-10 h-10 animate-spin text-blue-600 dark:text-sky-400" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    Đang tải dữ liệu hướng dẫn sử dụng từ CSDL...
                </p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
            {/* ========================================================================= */}
            {/* TOPBAR / HEADER THEO CHUẨN GITBOOK & eDoc (HƯỚNG DẪN SỬ DỤNG) */}
            {/* ========================================================================= */}
            <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                    {/* Brand & Logo */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen(!mobileNavOpen)}
                            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="Mở menu"
                        >
                            <BookOpen className="w-5 h-5" />
                        </button>

                        <Link href="/dashboard" className="flex items-center gap-3 group">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                                <BookOpen className="w-5 h-5" />
                            </div>
                            <div className="hidden sm:block text-left">
                                <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-blue-700 via-sky-600 to-blue-800 dark:from-sky-400 dark:to-blue-300 bg-clip-text text-transparent">
                                    Hướng dẫn sử dụng DEM
                                </span>
                                <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                    Dữ liệu CSDL thời gian thực • CMC University
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Ô Tìm kiếm nhanh (Quick Search Ctrl + K) */}
                    <div className="flex-1 max-w-md hidden md:block">
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                id="guide-search-input"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm kiếm tài liệu, quy trình, minh chứng..."
                                className="w-full pl-10 pr-16 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-slate-400"
                            />
                            {searchQuery ? (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            ) : (
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded">
                                    Ctrl K
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Nút tác vụ phải: Quay về DEM & Theme Toggle */}
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <button
                            type="button"
                            onClick={() => appActions.toggleTheme()}
                            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                            title="Đổi giao diện Sáng / Tối"
                        >
                            {appState.theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
                        </button>

                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-sky-950/60 border border-blue-200 dark:border-sky-800 hover:bg-blue-100 dark:hover:bg-sky-900/60 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">Quay về</span> DEM
                        </Link>
                    </div>
                </div>
            </header>

            {/* ========================================================================= */}
            {/* MAIN CONTENT LAYOUT: SIDEBAR TRÁI + NỘI DUNG CHÍNH + MỤC LỤC PHẢI */}
            {/* ========================================================================= */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex gap-8 py-6">

                {/* ========================= 1. LEFT SIDEBAR ========================= */}
                <aside className={`
                    fixed inset-y-0 left-0 z-30 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:block lg:h-[calc(100vh-6rem)] lg:sticky lg:top-20 overflow-y-auto custom-scrollbar
                    ${mobileNavOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
                `}>
                    {/* Header menu mobile */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 lg:hidden">
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Mục lục tài liệu</span>
                        <button onClick={() => setMobileNavOpen(false)} className="p-1.5 text-slate-500">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Danh sách mục lớn mục nhỏ từ CSDL */}
                    <div className="space-y-6 pt-2">
                        {searchFilteredSections.map(section => (
                            <div key={section.id} className="space-y-1">
                                <button
                                    onClick={() => toggleCategory(section.id)}
                                    className="w-full flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-sky-400 py-1.5 transition-colors"
                                >
                                    <span>{section.title}</span>
                                    {expandedCategories[section.id] ? (
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    ) : (
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    )}
                                </button>

                                {expandedCategories[section.id] && (
                                    <div className="space-y-1 pl-1 border-l-2 border-slate-100 dark:border-slate-800">
                                        {(section.items || []).map(item => {
                                            const itemId = item._id || item.id
                                            const isActive = activeItemId === itemId
                                            return (
                                                <button
                                                    key={itemId}
                                                    onClick={() => {
                                                        setActiveItemId(itemId)
                                                        setMobileNavOpen(false)
                                                        window.scrollTo({ top: 0, behavior: 'smooth' })
                                                    }}
                                                    className={`w-full text-left flex items-center justify-between px-3 py-2 text-xs sm:text-sm rounded-xl font-medium transition-all ${
                                                        isActive
                                                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-sky-300 font-bold border-l-4 border-blue-600 dark:border-sky-400 shadow-sm'
                                                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                                                    }`}
                                                >
                                                    <span className="truncate">{item.title}</span>
                                                    {item.badge && (
                                                        <span className="ml-1.5 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Footer Powered by GitBook / DEM style */}
                    <div className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                            <span>Powered by DEM Docs</span>
                        </div>
                    </div>
                </aside>

                {/* ========================= 2. CENTER CONTENT PANE ========================= */}
                <main className="flex-1 min-w-0 pb-20">
                    {currentItem ? (
                        <>
                            {/* BREADCRUMB & ACTION BUTTONS */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
                                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                                    <span>NỘI DUNG HƯỚNG DẪN</span>
                                    <span>›</span>
                                    <span className="text-sky-600 dark:text-sky-400 font-semibold">{currentSection?.title}</span>
                                    <span>›</span>
                                    <span className="text-slate-800 dark:text-slate-200 font-bold truncate max-w-[200px]">{currentItem.title}</span>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <button
                                        onClick={handleCopyLink}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-300 font-semibold shadow-sm transition-all"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copy liên kết</span>
                                    </button>
                                    <button
                                        onClick={handlePrint}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-300 font-semibold shadow-sm transition-all"
                                    >
                                        <Printer className="w-3.5 h-3.5" />
                                        <span>In tài liệu</span>
                                    </button>
                                </div>
                            </div>

                            {/* BANNER COVER HÌNH ẢNH NGHỆ THUẬT (NHƯ ẢNH MẪU 3) */}
                            <div className="relative my-6 h-40 sm:h-52 rounded-3xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800">
                                <div
                                    className="absolute inset-0 bg-cover bg-center"
                                    style={{ backgroundImage: "url('/images/backgroundVer5.png')" }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-blue-900/80 via-sky-800/60 to-transparent flex items-end p-6 sm:p-8">
                                    <div className="text-white space-y-1">
                                        <span className="px-2.5 py-0.5 rounded-md bg-white/20 backdrop-blur text-[11px] font-bold tracking-wide uppercase">
                                            Tài liệu chính thức • DEM CSDL
                                        </span>
                                        <h2 className="text-xl sm:text-2xl font-black text-white drop-shadow">
                                            {currentItem.title}
                                        </h2>
                                    </div>
                                </div>
                            </div>

                            {/* TIÊU ĐỀ H1 CHÍNH & MÔ TẢ TỔNG QUAN */}
                            <div className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
                                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                    {currentItem.title}
                                </h1>
                                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {currentItem.summary}
                                </p>
                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 dark:text-slate-500 italic pt-1">
                                    <span>Nội dung cập nhật CSDL: <strong className="text-slate-600 dark:text-slate-400 not-italic">
                                        {currentItem.updatedAt ? new Date(currentItem.updatedAt).toLocaleDateString('vi-VN') : '14/09/2026'}
                                    </strong></span>
                                    <span>•</span>
                                    <span>Thời lượng ước tính: 5 - 10 phút đọc</span>
                                </div>
                            </div>

                            {/* THANH LỌC CHẾ ĐỘ XEM: TẤT CẢ | HƯỚNG DẪN | ẢNH MINH HỌA | VIDEO */}
                            <div className="my-6 p-2 rounded-2xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 px-2">
                                    <Filter className="w-3.5 h-3.5" />
                                    <span>Xem theo loại:</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {[
                                        { key: 'all', label: 'Tất cả (Đầy đủ 3 phần)', icon: Layers },
                                        { key: 'guide', label: 'Hướng dẫn văn bản', icon: FileText },
                                        { key: 'image', label: 'Ảnh minh họa', icon: ImageIcon },
                                        { key: 'video', label: 'Video hướng dẫn', icon: Video }
                                    ].map(tab => {
                                        const Icon = tab.icon
                                        const isActive = filterMode === tab.key
                                        return (
                                            <button
                                                key={tab.key}
                                                onClick={() => setFilterMode(tab.key)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                                    isActive
                                                        ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-sky-400 shadow-md border border-slate-200 dark:border-slate-700'
                                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                                }`}
                                            >
                                                <Icon className="w-3.5 h-3.5" />
                                                <span>{tab.label}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* BANNER VIDEO NHANH ĐẦU TRANG */}
                            {currentItem.subsections?.[0]?.video?.url && (
                                <div className="my-6 p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-900 dark:to-slate-800/80 border border-blue-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-md">
                                            <Play className="w-5 h-5 ml-0.5" />
                                        </div>
                                        <div>
                                            <span className="text-xs font-extrabold text-blue-900 dark:text-sky-300 uppercase tracking-wide">Video tổng quan nghiệp vụ</span>
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">Xem video hướng dẫn chi tiết quy trình</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => scrollToSection(`sub-${currentItem.subsections[0]._id || 0}`)}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline"
                                    >
                                        <span>Xem video hướng dẫn chi tiết: Tại đây ↗</span>
                                    </button>
                                </div>
                            )}

                            {/* ========================================================================= */}
                            {/* DANH SÁCH CÁC MỤC NHỎ: ĐỦ 3 THÀNH PHẦN (TIÊU ĐỀ, HƯỚNG DẪN, ẢNH, VIDEO) */}
                            {/* ========================================================================= */}
                            <div className="space-y-16 mt-8">
                                {currentItem.subsections?.map((sub, idx) => {
                                    const subDomId = `sub-${sub._id || idx}`
                                    return (
                                        <section
                                            key={sub._id || idx}
                                            id={subDomId}
                                            className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-100 dark:border-slate-850 first:border-t-0"
                                        >
                                            {/* 1. TIÊU ĐỀ MỤC NHỎ */}
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                                        {sub.title}
                                                    </h2>
                                                </div>
                                                {sub.operation && (
                                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                                        {sub.operation}
                                                    </p>
                                                )}
                                            </div>

                                            {/* 2. PHẦN HƯỚNG DẪN CHI TIẾT (THEO MẪU ẢNH 4) */}
                                            {(filterMode === 'all' || filterMode === 'guide') && (
                                                <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                                                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                                                        <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400 flex items-center gap-1.5">
                                                            <FileText className="w-4 h-4" />
                                                            <span>Thông tin hướng dẫn nghiệp vụ</span>
                                                        </span>
                                                        <span className="text-[11px] font-bold text-slate-400">Bước {idx + 1}/{currentItem.subsections.length}</span>
                                                    </div>

                                                    {/* CÁC DÒNG BULLET POINT ICON NHƯ ẢNH 4 */}
                                                    <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                                                        {sub.role && (
                                                            <li className="flex items-start gap-2.5">
                                                                <span className="text-base leading-none">👤</span>
                                                                <div>
                                                                    <span className="font-bold text-slate-900 dark:text-white">Người thực hiện: </span>
                                                                    <span>{sub.role}</span>
                                                                </div>
                                                            </li>
                                                        )}
                                                        {sub.account && (
                                                            <li className="flex items-start gap-2.5">
                                                                <span className="text-base leading-none">🔒</span>
                                                                <div>
                                                                    <span className="font-bold text-slate-900 dark:text-white">Tài khoản sử dụng: </span>
                                                                    <span>{sub.account}</span>
                                                                </div>
                                                            </li>
                                                        )}
                                                        {sub.path && (
                                                            <li className="flex items-start gap-2.5">
                                                                <span className="text-base leading-none">📍</span>
                                                                <div>
                                                                    <span className="font-bold text-slate-900 dark:text-white">Đường dẫn: </span>
                                                                    <code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-sky-400 font-mono text-xs">
                                                                        {sub.path}
                                                                    </code>
                                                                </div>
                                                            </li>
                                                        )}
                                                        <li className="flex items-start gap-2.5">
                                                            <span className="text-base leading-none">📥</span>
                                                            <div>
                                                                <span className="font-bold text-slate-900 dark:text-white">Thao tác thực hiện: </span>
                                                                <span>{sub.operation || 'Làm theo hướng dẫn minh họa (ảnh đính kèm bên dưới nếu có)'}</span>
                                                            </div>
                                                        </li>
                                                    </ul>

                                                    {/* BƯỚC THAO TÁC CỤ THỂ 1, 2, 3, 4... */}
                                                    {sub.steps && sub.steps.length > 0 && (
                                                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Các bước thao tác tuần tự:</span>
                                                            <div className="space-y-2">
                                                                {sub.steps.map((st, sIdx) => (
                                                                    <div key={sIdx} className="flex items-start gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-850 text-xs sm:text-sm">
                                                                        <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 shadow-sm">
                                                                            {sIdx + 1}
                                                                        </div>
                                                                        <div className="flex-1 text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                                                                            {st}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* MẸO / LƯU Ý */}
                                                    {sub.tip && (
                                                        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                                                            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                                                            <div>
                                                                <strong className="font-bold">Lưu ý quan trọng: </strong>
                                                                <span>{sub.tip}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* 3. PHẦN ẢNH MINH HỌA (NHƯ MẪU ẢNH 4) */}
                                            {(filterMode === 'all' || filterMode === 'image') && sub.image && (sub.image.url || sub.image.mockupType) && (
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                            <ImageIcon className="w-4 h-4 text-blue-600" />
                                                            <span>Ảnh minh họa giao diện thực tế:</span>
                                                        </span>
                                                        <span className="text-xs text-blue-600 dark:text-sky-400 font-medium">Bấm vào ảnh để phóng to</span>
                                                    </div>

                                                    {/* Nếu là bảng chữ ký số (Ảnh 4) thì hiển thị Interactive Signature Table */}
                                                    {sub.image.mockupType === 'signature_table' ? (
                                                        <SignatureTableMockup onOpenLightbox={() => setLightboxImage(sub.image)} />
                                                    ) : (
                                                        /* Khung ảnh bình thường có zoom lightbox */
                                                        <div
                                                            onClick={() => setLightboxImage(sub.image)}
                                                            className="group relative rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-md cursor-pointer transition-all hover:shadow-xl hover:border-blue-400"
                                                        >
                                                            <div className="relative h-64 sm:h-80 w-full overflow-hidden flex items-center justify-center bg-slate-900/5">
                                                                <img
                                                                    src={sub.image.url || '/images/backgroundVer5.png'}
                                                                    alt={sub.image.title || 'Ảnh minh họa'}
                                                                    className="w-full h-full object-cover object-top group-hover:scale-102 transition-transform duration-300"
                                                                />
                                                                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-colors flex items-center justify-center">
                                                                    <span className="opacity-0 group-hover:opacity-100 transition-opacity px-4 py-2 rounded-xl bg-white/90 dark:bg-slate-800/90 text-slate-900 dark:text-white text-xs font-bold shadow-lg flex items-center gap-2">
                                                                        <Maximize2 className="w-4 h-4" />
                                                                        <span>Xem ảnh kích thước lớn</span>
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {/* Caption dưới ảnh */}
                                                            {sub.image.caption && (
                                                                <div className="p-3.5 bg-slate-50 dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                                                                    <div className="text-slate-700 dark:text-slate-300 font-semibold truncate pr-2">
                                                                        {sub.image.caption}
                                                                    </div>
                                                                    <span className="text-[11px] text-blue-600 dark:text-sky-400 font-bold whitespace-nowrap">
                                                                        Ảnh chụp màn hình DEM
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* 4. PHẦN VIDEO HƯỚNG DẪN */}
                                            {(filterMode === 'all' || filterMode === 'video') && sub.video && (sub.video.url || sub.video.title) && (
                                                <div className="space-y-2">
                                                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                        <Video className="w-4 h-4 text-red-600" />
                                                        <span>Video bài giảng / Video thao tác thực tế:</span>
                                                    </span>

                                                    <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-900 text-white overflow-hidden shadow-xl">
                                                        {/* Header thanh video */}
                                                        <div className="p-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs">
                                                            <div className="flex items-center gap-2 truncate">
                                                                <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block animate-pulse"></span>
                                                                <span className="font-bold text-slate-200 truncate">{sub.video.title || 'Video hướng dẫn thao tác'}</span>
                                                            </div>
                                                            <span className="text-slate-400 font-mono text-[11px]">{sub.video.duration || '03:00'}</span>
                                                        </div>

                                                        {/* Video Canvas Player */}
                                                        <div className="relative h-56 sm:h-72 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-6 text-center">
                                                            <div
                                                                onClick={() => togglePlayVideo(subDomId)}
                                                                className="w-16 h-16 rounded-2xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-2xl shadow-red-600/50 cursor-pointer transform hover:scale-110 active:scale-95 transition-all mb-4"
                                                            >
                                                                {playingVideos[subDomId] ? (
                                                                    <Pause className="w-8 h-8" />
                                                                ) : (
                                                                    <Play className="w-8 h-8 ml-1" />
                                                                )}
                                                            </div>

                                                            <p className="text-xs sm:text-sm text-slate-300 max-w-md font-medium">
                                                                {sub.video.placeholderText || 'Nhấn nút Play để phát video hướng dẫn chi tiết'}
                                                            </p>

                                                            {playingVideos[subDomId] && (
                                                                <div className="mt-3 px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-1.5 animate-pulse">
                                                                    <span>Đang phát video hướng dẫn...</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Controls bar */}
                                                        <div className="p-3 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
                                                            <div className="flex items-center gap-3">
                                                                <button onClick={() => togglePlayVideo(subDomId)} className="text-white hover:text-red-400">
                                                                    {playingVideos[subDomId] ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                                                </button>
                                                                <Volume2 className="w-4 h-4 text-slate-400" />
                                                                <div className="w-24 sm:w-48 h-1 bg-slate-700 rounded-full overflow-hidden">
                                                                    <div className={`h-full bg-red-600 rounded-full ${playingVideos[subDomId] ? 'w-2/3 animate-pulse' : 'w-1/4'}`}></div>
                                                                </div>
                                                                <span className="font-mono text-[11px] text-slate-400">
                                                                    {playingVideos[subDomId] ? '01:15' : '00:00'} / {sub.video.duration || '03:00'}
                                                                </span>
                                                            </div>

                                                            {sub.video.url && (
                                                                <a
                                                                    href={sub.video.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline font-semibold"
                                                                >
                                                                    <span>Mở trên YouTube / Drive</span>
                                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                            <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                                Chưa có nội dung hướng dẫn trong CSDL
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Quản trị viên vui lòng truy cập menu "Cấu hình hướng dẫn sử dụng" ở Sidebar để thêm nội dung.
                            </p>
                        </div>
                    )}
                </main>

                {/* ========================= 3. RIGHT SIDEBAR (ON THIS PAGE) ========================= */}
                {currentItem?.subsections && currentItem.subsections.length > 0 && (
                    <aside className="hidden xl:block w-64 flex-shrink-0 sticky top-20 h-[calc(100vh-6rem)] overflow-y-auto pl-2">
                        <div className="space-y-4">
                            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                ON THIS PAGE
                            </div>

                            <nav className="space-y-1 text-xs">
                                {currentItem.subsections.map((sub, idx) => {
                                    const subDomId = `sub-${sub._id || idx}`
                                    const isActive = activeHeadingId === subDomId
                                    return (
                                        <button
                                            key={sub._id || idx}
                                            onClick={() => scrollToSection(subDomId)}
                                            className={`w-full text-left py-1.5 px-2.5 rounded-lg transition-all block leading-snug ${
                                                isActive
                                                    ? 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300 font-bold border-l-2 border-blue-600 dark:border-sky-400'
                                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                            }`}
                                        >
                                            <span className="line-clamp-2">{sub.title}</span>
                                        </button>
                                    )
                                })}
                            </nav>

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                                <button
                                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                    className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 dark:hover:text-sky-400 font-semibold"
                                >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                    <span>Lên đầu trang</span>
                                </button>
                            </div>
                        </div>
                    </aside>
                )}
            </div>

            {/* ========================================================================= */}
            {/* LIGHTBOX MODAL PHÓNG TO ẢNH MINH HỌA */}
            {/* ========================================================================= */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm p-4 sm:p-8 flex flex-col items-center justify-center animate-fadeIn"
                    onClick={() => setLightboxImage(null)}
                >
                    <div
                        className="relative max-w-5xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {lightboxImage.title || 'Ảnh minh họa giao diện'}
                            </h4>
                            <button
                                onClick={() => setLightboxImage(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-2 sm:p-4 max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-950">
                            <img
                                src={lightboxImage.url || '/images/backgroundVer5.png'}
                                alt={lightboxImage.title || 'Ảnh'}
                                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-md"
                            />
                        </div>
                        {lightboxImage.caption && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-600 dark:text-slate-300 text-center font-medium">
                                {lightboxImage.caption}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
