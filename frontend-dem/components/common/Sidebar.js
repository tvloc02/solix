import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { useApp } from '../../contexts/AppContext'
import { apiMethods } from '../../services/api'

import {
    BookOpen, Calendar, ChevronDown, ChevronLeft,
    ChevronRight, FolderTree, Home, Lock, Mail, Search, Settings, Target, User,
    Users, Bot, Cpu, Bell,
    Layers, ClipboardList, Inbox, Send, BarChart3, ClipboardCheck, FileSpreadsheet,
    Book, MessageSquareText, UserCheck, UsersRound, BookOpenText, FileUp,
    History, Database, LayoutDashboard, ListChecks, Sliders, FileText
} from 'lucide-react'

const ROLE_PERMISSIONS = {
    admin: [
        'dashboard',
        'academic_years',
        'academic_years_list',
        'academic_years_create',
        'academic_years_copy',
        'evaluation_structure',
        'programs', 'standards', 'criteria',
        'evidence', 'evidence_overview', 'evidence_tree', 'evidence_management',
        'evidence_tree_create',
        'task',
        'reports', 'reports_list', 'reports_create', 'reports_request', 'reports_create_request', 'report_templates', 'reports_list_ver1',
        'assignments',
        'notifications', 'analytics', 'analytics_dashboard', 'analytics_comprehensive', 'analytics_logs',
        'analytics_view', 'system', 'system_settings', 'system_logs',
        'system_mail', 'users', 'users_list', 'users_create', 'users_evaluator',

        'user_groups', 'permissions', 'departments',
        'documents',
        'chat',
        'ai_config',
        'ai_config_models',
        'ai_config_chatbot_docs'
    ],

    manager: [
        'dashboard',
        'academic_years_list',
        'programs', 'standards', 'criteria',
        'evidence', 'evidence_overview', 'evidence_tree', 'evidence_management', 'evidence_create',
        'task',
        'reports', 'reports_list', 'reports_create', 'reports_request', 'reports_create_request', 'report_templates',
        'assignments',

        'notifications',
        'analytics', 'analytics_dashboard', 'analytics_comprehensive', 'analytics_logs',
        'users_list', 'users_evaluator',
        'departments',

        'documents',
        'chat',
        'ai_config',
        'ai_config_models',
        'ai_config_chatbot_docs'
    ],

    reporter: [
        'dashboard',
        'programs', 'standards', 'criteria',
        'task',
        'evidence', 'evidence_overview', 'evidence_tree', 'evidence_management', 'evidence_create',
        'reports_list_ver1',
        'notifications',

        'documents',
        'chat',
        'ai_config'
    ],

    evaluator: [
        'dashboard',
        'reports', 'reports_list',
        'evidence', 'evidence_tree', 'evidence_overview', 'evidence_management',
        'notifications',

        'documents',
        'chat',
        'ai_config'
    ]
}

const getEffectiveRole = (role) => {
    switch (role) {
        case 'admin':
        case 'manager':
        case 'reporter':
            return role;
        case 'expert':
        case 'evaluator':
        case 'tdg':
            return 'evaluator';
        default:
            return 'reporter';
    }
}

const getNormalizedRoles = (userRole, userRoles) => {
    const allRoles = []

    if (userRole) {
        allRoles.push(userRole)
    }

    if (Array.isArray(userRoles)) {
        allRoles.push(...userRoles)
    }

    const normalizedRoles = allRoles
        .filter(r => typeof r === 'string' && r.trim().length > 0)
        .map(r => getEffectiveRole(r.toLowerCase()))

    return Array.from(new Set(normalizedRoles))
}

const getProgramSpecificMenuItems = (router, programId, programs) => {
    const activeProgram = Array.isArray(programs) ? (programs.find(p => p.status === 'active') || programs[0]) : null
    const effectiveProgramId = programId || (activeProgram ? String(activeProgram._id || activeProgram.id || '') : '')
    const pParam = effectiveProgramId ? `?programId=${effectiveProgramId}` : ''

    return [
        {
            name: 'Trang chủ',
            icon: LayoutDashboard,
            path: effectiveProgramId ? `/dashboard?programId=${effectiveProgramId}` : '/dashboard',
            permissionKey: 'dashboard',
            hasSubmenu: false,
            active: () => router.pathname === '/dashboard'
        },
        {
            name: 'Chuyên đề',
            icon: BookOpen,
            path: '/evaluation-structure/programs',
            permissionKey: 'programs',
            hasSubmenu: false,
            active: () => router.pathname === '/evaluation-structure/programs'
        },
        {
            name: 'Chu kỳ',
            icon: Calendar,
            path: `/academic-years/academic-years${pParam}`,
            permissionKey: 'academic_years_list',
            hasSubmenu: false,
            active: () => router.pathname === '/academic-years/academic-years'
        },
        {
            name: 'Tiêu chuẩn',
            icon: Target,
            path: `/evaluation-structure/standards${pParam}`,
            permissionKey: 'standards',
            hasSubmenu: false,
            active: () => router.pathname === '/evaluation-structure/standards'
        },
        {
            name: 'Tiêu chí',
            icon: ListChecks,
            path: `/evaluation-structure/criteria${pParam}`,
            permissionKey: 'criteria',
            hasSubmenu: false,
            active: () => router.pathname === '/evaluation-structure/criteria'
        },
        {
            name: 'Minh chứng',
            icon: FolderTree,
            path: `/evidence/evidence-management${pParam}`,
            permissionKey: 'evidence',
            hasSubmenu: true,
            active: () => router.pathname.startsWith('/evidence'),
            submenu: [
                {
                    name: 'Danh sách minh chứng',
                    icon: FileText,
                    path: `/evidence/evidence-management${pParam}`,
                    permissionKey: ['evidence_management', 'evidence'],
                    active: () => router.pathname === '/evidence/evidence-management' || router.pathname === '/evidence/files' || router.pathname === '/evidence/create' || router.pathname === '/evidence/evidence'
                },
                {
                    name: 'Cây minh chứng',
                    icon: Layers,
                    path: `/evidence/evidence-tree${pParam}`,
                    permissionKey: ['evidence_tree', 'evidence'],
                    active: () => router.pathname === '/evidence/evidence-tree'
                }
            ]
        },
        {
            name: 'Nhiệm vụ',
            icon: ClipboardList,
            path: `/task/Created${pParam}`,
            permissionKey: 'task',
            hasSubmenu: true,
            active: () => router.pathname.startsWith('/task'),
            submenu: [
                {
                    name: 'Nhiệm vụ đã giao',
                    icon: Send,
                    path: `/task/Created${pParam}`,
                    permissionKey: 'task',
                    active: () => router.pathname === '/task/Created'
                },
                {
                    name: 'Nhiệm vụ được giao',
                    icon: Inbox,
                    path: `/task/Task${pParam}`,
                    permissionKey: 'task',
                    active: () => router.pathname === '/task/Task'
                }
            ]
        },
        {
            name: 'Báo cáo',
            icon: BarChart3,
            path: `/reports/reports${pParam}`,
            permissionKey: ['reports', 'reports_list', 'reports_list_ver1'],
            hasSubmenu: true,
            active: () => router.pathname.startsWith('/reports'),
            submenu: [
                {
                    name: 'Báo cáo TĐG',
                    icon: ClipboardCheck,
                    path: `/reports/reports${effectiveProgramId ? `?programId=${effectiveProgramId}&type=overall_tdg` : '?type=overall_tdg'}`,
                    permissionKey: ['reports_list', 'reports_list_ver1'],
                    active: () => router.pathname === '/reports/reports' && (!router.query?.type || router.query?.type === 'overall_tdg')
                },
                {
                    name: 'Báo cáo tiêu chuẩn',
                    icon: Target,
                    path: `/reports/reports${effectiveProgramId ? `?programId=${effectiveProgramId}&type=standard` : '?type=standard'}`,
                    permissionKey: ['reports_list', 'reports_list_ver1'],
                    active: () => router.pathname === '/reports/reports' && router.query?.type === 'standard'
                },
                {
                    name: 'Báo cáo tiêu chí',
                    icon: Layers,
                    path: `/reports/reports${effectiveProgramId ? `?programId=${effectiveProgramId}&type=criteria` : '?type=criteria'}`,
                    permissionKey: ['reports_list', 'reports_list_ver1'],
                    active: () => router.pathname === '/reports/reports' && router.query?.type === 'criteria'
                },
                {
                    name: 'Khảo sát',
                    icon: FileSpreadsheet,
                    path: `/reports/reports${effectiveProgramId ? `?programId=${effectiveProgramId}&type=survey` : '?type=survey'}`,
                    permissionKey: ['reports_list', 'reports_list_ver1'],
                    active: () => router.pathname === '/reports/reports' && router.query?.type === 'survey'
                },
                {
                    name: 'Mẫu báo cáo',
                    icon: FileSpreadsheet,
                    path: '/reports/templates',
                    permissionKey: 'report_templates',
                    active: () => router.pathname === '/reports/templates'
                }
            ]
        },
        {
            name: 'Tài liệu',
            icon: Book,
            path: '/documents',
            permissionKey: 'documents',
            hasSubmenu: false,
            active: () => router.pathname.startsWith('/documents')
        },
        {
            name: 'Trợ lý AI',
            icon: MessageSquareText,
            path: '/chat',
            permissionKey: 'chat',
            hasSubmenu: false,
            active: () => router.pathname === '/chat'
        },
        {
            name: 'Thông báo',
            icon: Bell,
            path: '/notifications/notifications',
            permissionKey: 'notifications',
            hasSubmenu: false,
            active: () => router.pathname === '/notifications/notifications'
        },
        {
            name: 'Quản lý người dùng',
            icon: Users,
            path: '/users',
            permissionKey: 'users',
            hasSubmenu: true,
            active: () => router.pathname.includes('/users') || router.pathname.includes('/admin'),
            submenu: [
                {
                    name: 'Danh sách người dùng',
                    icon: UsersRound,
                    path: '/users/users',
                    permissionKey: 'users_list',
                    active: () => router.pathname === '/users/users'
                },
                {
                    name: 'Kiểm định viên',
                    icon: UserCheck,
                    path: '/users/evaluator',
                    permissionKey: 'users_evaluator',
                    active: () => router.pathname === '/users/evaluator'
                }
            ]
        },
        {
            name: 'Cấu hình AI',
            icon: Bot,
            path: '/ai-config',
            permissionKey: 'ai_config',
            hasSubmenu: true,
            active: () => router.pathname.includes('/ai-config'),
            submenu: [
                {
                    name: 'Cấu hình mô hình',
                    icon: Cpu,
                    path: '/ai-config/models',
                    permissionKey: 'ai_config_models',
                    active: () => router.pathname === '/ai-config/models'
                },
                {
                    name: 'Tài liệu Chatbot',
                    icon: BookOpenText,
                    path: '/ai-config/chatbot-docs',
                    permissionKey: 'ai_config_chatbot_docs',
                    active: () => router.pathname === '/ai-config/chatbot-docs'
                },
                {
                    name: 'Cấu hình File minh chứng',
                    icon: FileUp,
                    path: '/ai-config/evidence-config',
                    permissionKey: 'system_settings',
                    active: () => router.pathname === '/ai-config/evidence-config'
                }
            ]
        },
        {
            name: 'Cấu hình hệ thống',
            icon: Settings,
            path: '/system',
            permissionKey: 'system',
            hasSubmenu: true,
            active: () => router.pathname.includes('/system'),
            submenu: [
                {
                    name: 'Lịch sử hoạt động',
                    icon: History,
                    path: '/system/logs',
                    permissionKey: 'system_logs',
                    active: () => router.pathname === '/system/logs'
                },
                {
                    name: 'Cấu hình mail',
                    icon: Mail,
                    path: '/system/mail',
                    permissionKey: 'system_mail',
                    active: () => router.pathname === '/system/mail'
                },
                {
                    name: 'Cấu hình HDSD',
                    icon: BookOpen,
                    path: '/system/header-config',
                    permissionKey: 'system',
                    active: () => router.pathname === '/system/header-config'
                }
            ]
        }
    ]
}

const getSystemMenuItems = (router, appState, appActions) => [
    {
        name: 'Trang chủ',
        icon: LayoutDashboard,
        path: '/dashboard',
        permissionKey: 'dashboard',
        hasSubmenu: false,
        active: () => router.pathname === '/dashboard'
    },
    {
        name: 'Chuyên đề',
        icon: BookOpen,
        path: '/evaluation-structure/programs',
        permissionKey: 'programs',
        hasSubmenu: false,
        active: () => router.pathname === '/evaluation-structure/programs'
    },
    {
        name: 'Chu kỳ',
        icon: Calendar,
        path: '/academic-years/academic-years',
        permissionKey: 'academic_years_list',
        hasSubmenu: false,
        active: () => router.pathname === '/academic-years/academic-years'
    },
    {
        name: 'Tài liệu',
        icon: Book,
        path: '/documents',
        permissionKey: 'documents',
        hasSubmenu: false,
        active: () => router.pathname.startsWith('/documents')
    },
    {
        name: 'Trợ lý AI',
        icon: MessageSquareText,
        path: '/chat',
        permissionKey: 'chat',
        hasSubmenu: false,
        active: () => router.pathname === '/chat'
    },
    {
        name: 'Thông báo',
        icon: Bell,
        path: '/notifications/notifications',
        permissionKey: 'notifications',
        hasSubmenu: false,
        active: () => router.pathname === '/notifications/notifications'
    },
    {
        name: 'Quản lý người dùng',
        icon: Users,
        path: '/users',
        permissionKey: 'users',
        hasSubmenu: true,
        active: () => router.pathname.includes('/users') || router.pathname.includes('/admin'),
        submenu: [
            {
                name: 'Danh sách người dùng',
                icon: UsersRound,
                path: '/users/users',
                permissionKey: 'users_list',
                active: () => router.pathname === '/users/users'
            },
            {
                name: 'Kiểm định viên',
                icon: UserCheck,
                path: '/users/evaluator',
                permissionKey: 'users_evaluator',
                active: () => router.pathname === '/users/evaluator'
            }
        ]
    },
    {
        name: 'Cấu hình AI',
        icon: Bot,
        path: '/ai-config',
        permissionKey: 'ai_config',
        hasSubmenu: true,
        active: () => router.pathname.includes('/ai-config'),
        submenu: [
            {
                name: 'Cấu hình mô hình',
                icon: Cpu,
                path: '/ai-config/models',
                permissionKey: 'ai_config_models',
                active: () => router.pathname === '/ai-config/models'
            },
            {
                name: 'Tài liệu Chatbot',
                icon: BookOpenText,
                path: '/ai-config/chatbot-docs',
                permissionKey: 'ai_config_chatbot_docs',
                active: () => router.pathname === '/ai-config/chatbot-docs'
            },
            {
                name: 'Cấu hình File minh chứng',
                icon: FileUp,
                path: '/ai-config/evidence-config',
                permissionKey: 'system_settings',
                active: () => router.pathname === '/ai-config/evidence-config'
            }
        ]
    },
    {
        name: 'Cấu hình hệ thống',
        icon: Settings,
        path: '/system',
        permissionKey: 'system',
        hasSubmenu: true,
        active: () => router.pathname.includes('/system'),
        submenu: [
            {
                name: 'Lịch sử hoạt động',
                icon: History,
                path: '/system/logs',
                permissionKey: 'system_logs',
                active: () => router.pathname === '/system/logs'
            },
            {
                name: 'Cấu hình mail',
                icon: Mail,
                path: '/system/mail',
                permissionKey: 'system_mail',
                active: () => router.pathname === '/system/mail'
            },
            {
                name: 'Cấu hình HDSD',
                icon: BookOpen,
                path: '/system/header-config',
                permissionKey: 'system',
                active: () => router.pathname === '/system/header-config'
            }
        ]
    }
]

const getAllMenuItems = (router, selectedProgramId, programs, appState, appActions) => {
    return getProgramSpecificMenuItems(router, selectedProgramId, programs)
}

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse, userRole = '', userRoles = [] }) {

    const router = useRouter()
    const { state: appState, actions: appActions } = useApp()

    const [mounted, setMounted] = useState(false)
    const [openMenuKey, setOpenMenuKey] = useState(null)
    const [openSubMenuKey, setOpenSubMenuKey] = useState(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [programs, setPrograms] = useState([])
    const [selectedProgramId, setSelectedProgramId] = useState('')

    const navRef = useRef(null)
    const lastPathRef = useRef('')
    const SIDEBAR_SCROLL_KEY = 'sidebarNavScrollTop'
    const isRestoringScrollRef = useRef(false)

    const isItemActive = (item) => {
        try {
            return typeof item?.active === 'function' ? Boolean(item.active()) : false
        } catch {
            return false
        }
    }

    const hasActiveDescendant = (item) => {
        const subs = Array.isArray(item?.submenu) ? item.submenu : []
        if (subs.length === 0) return false
        return subs.some((sub) => isItemActive(sub) || hasActiveDescendant(sub))
    }

    const findActiveParentKey = (items) => {
        const list = Array.isArray(items) ? items : []
        for (const it of list) {
            if (it?.hasSubmenu && (hasActiveDescendant(it) || isItemActive(it))) {
                return it.name
            }
        }
        return null
    }

    const findActiveSubKey = (items, parentName) => {
        const list = Array.isArray(items) ? items : []
        const parent = list.find(it => it.name === parentName)
        if (!parent || !Array.isArray(parent.submenu)) return null
        for (const sub of parent.submenu) {
            if (sub?.hasSubmenu && (hasActiveDescendant(sub) || isItemActive(sub))) {
                return `${parentName}__${sub.name}`
            }
        }
        return null
    }

    const saveScrollPosition = () => {
        try {
            if (typeof window === 'undefined' || !navRef.current) return
            window.sessionStorage.setItem(SIDEBAR_SCROLL_KEY, String(navRef.current.scrollTop || 0))
        } catch {
        }
    }

    const restoreScrollPosition = () => {
        if (typeof window === 'undefined') return
        try {
            const raw = window.sessionStorage.getItem(SIDEBAR_SCROLL_KEY)
            const stored = raw ? Number(raw) : 0
            if (!navRef.current || !Number.isFinite(stored)) return

            isRestoringScrollRef.current = true
            navRef.current.scrollTop = stored
            requestAnimationFrame(() => {
                isRestoringScrollRef.current = false
            })
        } catch {
        }
    }

    const hasResolvedUserRoles = Boolean(userRole) || (Array.isArray(userRoles) && userRoles.length > 0)
    const normalizedRoles = getNormalizedRoles(userRole, userRoles)
    const isEvaluatorOnly = normalizedRoles.length === 1 && normalizedRoles[0] === 'evaluator'

    const userPermissions = useMemo(() => {
        const permissions = normalizedRoles.flatMap(r => ROLE_PERMISSIONS[r] || [])
        return Array.from(new Set(permissions))
    }, [normalizedRoles])

    const hideAiConfig = normalizedRoles.includes('manager') && !normalizedRoles.includes('admin')
    const canUseSystemMode = normalizedRoles.includes('admin') || normalizedRoles.includes('manager')

    useEffect(() => {
        setMounted(true)
    }, [])

    useLayoutEffect(() => {
        if (!mounted) return
        restoreScrollPosition()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mounted, router.asPath, collapsed])

    useLayoutEffect(() => {
        if (!mounted) return
        // Menu có thể mở rộng/thu gọn theo route -> cần restore lại để không bị nhảy
        restoreScrollPosition()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mounted, collapsed, programs.length, selectedProgramId, searchQuery, openMenuKey])

    useEffect(() => {
        if (!hasResolvedUserRoles) return
        if (!canUseSystemMode && appState.appMode === 'system') {
            appActions?.setAppMode?.('personal')
            if (router.asPath !== '/dashboard') {
                router.push('/dashboard')
            }
        }
    }, [hasResolvedUserRoles, canUseSystemMode, appState.appMode])

    const effectiveProgramId = appState?.selectedProgramId || ''

    // Sync open accordion section on route change
    useEffect(() => {
        if (!mounted) return
        const currentPath = router.asPath

        if (lastPathRef.current !== currentPath) {
            lastPathRef.current = currentPath

            const menuItems = getAllMenuItems(router, effectiveProgramId, programs, appState, appActions)
            const activeParent = findActiveParentKey(menuItems)

            if (activeParent) {
                setOpenMenuKey(activeParent);
                const activeSub = findActiveSubKey(menuItems, activeParent);
                setOpenSubMenuKey(activeSub);
            } else {
                setOpenMenuKey(null);
                setOpenSubMenuKey(null);
            }

            try {
                if (typeof window !== 'undefined') {
                    if (activeParent) {
                        window.localStorage.setItem('sidebarActiveMenu', activeParent);
                    } else {
                        window.localStorage.removeItem('sidebarActiveMenu');
                    }
                }
            } catch (err) {
            }
        }
    }, [mounted, router.asPath, effectiveProgramId, programs, userRole, userRoles])

    // Clean up legacy multi-menu expanded storage
    useEffect(() => {
        if (typeof window === 'undefined') return
        try {
            window.localStorage.removeItem('sidebarExpandedMenus')
        } catch {
        }
    }, [])

    const getProgramIdFromPath = (path) => {
        const raw = typeof path === 'string' ? path : ''
        const queryString = raw.includes('?') ? raw.split('?')[1] : ''
        const params = new URLSearchParams(queryString)
        return params.get('programId') || ''
    }

    const persistSelectedProgramId = (programId) => {
        if (!programId) return
        if (typeof window !== 'undefined') {
            try {
                window.localStorage.setItem('selectedProgramId', String(programId))
            } catch {
            }
        }
        setSelectedProgramId(String(programId))
    }

    useEffect(() => {
        if (typeof window === 'undefined') return
        try {
            const stored = window.localStorage.getItem('selectedProgramId') || ''

            if (stored) {
                setSelectedProgramId(stored)
            }
        } catch {
        }
    }, [])

    useEffect(() => {
        const fromUrl = getProgramIdFromPath(router.asPath)
        if (fromUrl) {
            appActions?.setSelectedProgramId?.(fromUrl)
        }
    }, [router.asPath])

    useEffect(() => {
        const fetchPrograms = async () => {
            try {
                const res = await apiMethods.programs.getAll()
                const list = res.data?.data?.programs || res.data?.data || []
                const nextPrograms = Array.isArray(list) ? list : []
                setPrograms(nextPrograms)
            } catch {
                setPrograms([])
            }
        }

        fetchPrograms()
    }, [])

    const isMenuItemVisible = (permissionKey) => {
        if (!permissionKey) {
            return true
        }

        if (normalizedRoles.includes('admin')) {
            return true
        }

        if (Array.isArray(permissionKey)) {
            return permissionKey.some(k => userPermissions.includes(k))
        }

        return userPermissions.includes(permissionKey)
    }

    const isRestrictedEvaluatorOnlyReportItem = (item) => {
        if (!isEvaluatorOnly) return false

        const path = String(item?.path || '')
        if (!path.startsWith('/reports/reports?')) return false

        return (
            path.includes('type=standard') ||
            path.includes('type=criteria') ||
            path.includes('type=survey')
        )
    }

    const filterMenuItems = (items) => {
        const list = Array.isArray(items) ? items : []
        return list
            .filter(item => isMenuItemVisible(item.permissionKey) && !isRestrictedEvaluatorOnlyReportItem(item))
            .map(item => {
                if (item.submenu) {
                    return {
                        ...item,
                        submenu: filterMenuItems(item.submenu)
                    }
                }
                return item
            })
            .filter(item => {
                if (item.hasSubmenu && item.submenu) {
                    return item.submenu.length > 0
                }
                return true
            })
    }

    const allMenuItems = getAllMenuItems(router, effectiveProgramId, programs, appState, appActions)

    const adjustedMenuItems = allMenuItems.filter(item => {
        if (hideAiConfig) {
            return item.permissionKey !== 'ai_config'
        }
        return true
    })

    const matchesSearch = (item, query) => {
        if (!query) return true
        const name = String(item?.name || '').toLowerCase()
        if (name.includes(query)) return true
        const subs = Array.isArray(item?.submenu) ? item.submenu : []
        return subs.some((sub) => matchesSearch(sub, query))
    }

    const filteredItems = filterMenuItems(adjustedMenuItems).filter(item => {
        if (!searchQuery) return true
        const query = searchQuery.toLowerCase()
        return matchesSearch(item, query)
    })

    const hydratedFilteredItems = mounted ? filteredItems : []

    const handleNavigation = (path) => {
        saveScrollPosition()

        const programId = getProgramIdFromPath(path)
        if (programId) {
            appActions?.setSelectedProgramId?.(programId)
        }

        router.push(path)
        if (window.innerWidth < 1024) {
            onClose && onClose()
        }
    }

    const handleItemClick = (item) => {
        setOpenMenuKey(null);
        setOpenSubMenuKey(null);
        try {
            if (typeof window !== 'undefined') {
                window.localStorage.removeItem('sidebarActiveMenu');
            }
        } catch (err) {
        }

        if (typeof item.onClick === 'function') {
            item.onClick();
            if (window.innerWidth < 1024) {
                onClose && onClose();
            }
            return;
        }

        if (item.path) {
            handleNavigation(item.path);
        }
    };

    const toggleSubmenu = (menuName) => {
        setOpenMenuKey(prev => {
            const next = prev === menuName ? null : menuName
            try {
                if (typeof window !== 'undefined') {
                    if (next) {
                        window.localStorage.setItem('sidebarActiveMenu', next)
                    } else {
                        window.localStorage.removeItem('sidebarActiveMenu')
                    }
                }
            } catch {
            }
            return next
        })
        setOpenSubMenuKey(null)
    }

    const toggleSubSubmenu = (subKey) => {
        setOpenSubMenuKey(prev => (prev === subKey ? null : subKey))
    }

    const isSearchActive = Boolean(searchQuery && searchQuery.trim())

    return (
        <>
            {open && (
                <div
                    className="fixed inset-0 z-30 lg:hidden transition-all duration-300"
                    onClick={onClose}
                    style={{
                        background: appState.theme === 'dark'
                            ? 'rgba(2, 6, 23, 0.7)'
                            : 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)',
                        opacity: appState.theme === 'dark' ? 1 : 0.1,
                        backdropFilter: 'blur(8px)',
                        top: '80px'
                    }}
                />
            )}

            <aside
                id="sidebar"
                className={`${open ? 'translate-x-0' : '-translate-x-full'
                    } lg:translate-x-0 fixed lg:fixed z-40 ${collapsed ? 'w-20' : 'w-80'
                    } bg-white dark:bg-slate-950 transform transition-all duration-300 ease-in-out border-r border-slate-200/80 dark:border-white flex flex-col`}
                style={{
                    top: '80px',
                    height: 'calc(100vh - 80px)',
                    left: 0
                }}
            >
                {!collapsed && (
                    <div className="p-4 border-b border-slate-200/80 dark:border-white bg-white dark:bg-slate-950 flex-shrink-0">
                        <div className="relative">
                            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm ..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                autoComplete="off"
                                name="sidebar-search-no-fill"
                                data-lpignore="true"
                                className="w-full pl-10 pr-3 py-2 text-sm rounded-2xl border border-slate-200/90 dark:border-white bg-[#F1F3F6]/70 dark:bg-slate-900/80 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10 transition-all text-slate-800 dark:text-slate-100 font-medium placeholder:text-slate-400"
                            />
                        </div>
                    </div>
                )}

                {collapsed && (
                    <div className="p-4 border-b border-slate-200/80 dark:border-white bg-white dark:bg-slate-950 flex-shrink-0 flex justify-center">
                        <div className="p-2.5 rounded-2xl bg-[#F1F3F6] dark:bg-slate-900 border border-slate-200/80 dark:border-white text-slate-500">
                            <Search className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        </div>
                    </div>
                )}

                <nav
                    ref={navRef}
                    className="flex-1 px-3 py-4 space-y-2 overflow-y-auto"
                    style={{
                        maxHeight: 'calc(100vh - 240px)',
                        scrollbarWidth: 'thin',
                        scrollbarColor: appState.theme === 'dark' ? 'rgba(148,163,184,0.5) rgba(2,6,23,0.6)' : '#d5d8db #F1F5F9'
                    }}
                    onScroll={() => {
                        try {
                            if (typeof window === 'undefined' || !navRef.current) return
                            if (isRestoringScrollRef.current) return
                            window.sessionStorage.setItem(SIDEBAR_SCROLL_KEY, String(navRef.current.scrollTop || 0))
                        } catch {
                        }
                    }}
                >
                    {hydratedFilteredItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                            <div className="p-4 bg-gray-50 dark:bg-slate-900 rounded-full mb-4">
                                <Lock className="h-10 w-10 text-gray-400 dark:text-slate-600" />
                            </div>
                        </div>
                    ) : (
                        hydratedFilteredItems.map((item, index) => {
                            const isParentActive = isItemActive(item)
                            const isChildActive = hasActiveDescendant(item)
                            const isActive = isParentActive || isChildActive

                            const isSelfOrChildMatch = isSearchActive && item.hasSubmenu && matchesSearch(item, searchQuery.toLowerCase())
                            const shouldExpand = isSearchActive ? isSelfOrChildMatch : (openMenuKey === item.name)

                            return (
                                <div key={index}>
                                    <button
                                        onClick={() => {
                                            if (item.hasSubmenu) {
                                                if (item.programId) {
                                                    const nextProgramId = String(item.programId)
                                                    persistSelectedProgramId(nextProgramId)

                                                    const supportedPaths = new Set([
                                                        '/evaluation-structure/standards',
                                                        '/evaluation-structure/criteria',
                                                        '/evidence/evidence-management',
                                                        '/evidence/evidence-tree',
                                                        '/task/Created',
                                                        '/task/Task',
                                                        '/reports/reports',
                                                    ])

                                                    if (supportedPaths.has(router.pathname)) {
                                                        saveScrollPosition()
                                                        const nextQuery = { ...router.query, programId: nextProgramId }
                                                        router.push({ pathname: router.pathname, query: nextQuery })
                                                    }
                                                }

                                                toggleSubmenu(item.name)
                                            } else {
                                                handleItemClick(item)
                                            }
                                        }}

                                        className={`w-full flex items-center px-3.5 py-3 text-sm font-semibold rounded-2xl transition-all duration-200 group ${isActive
                                            ? 'bg-gradient-to-r from-sky-500 to-sky-600 text-white shadow-md shadow-sky-500/20 font-bold border border-transparent'
                                            : shouldExpand
                                                ? 'bg-sky-50/80 text-sky-700 dark:bg-slate-900 dark:text-sky-300 font-bold border border-sky-200/50 dark:border-white'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white border border-transparent'
                                            }`}
                                        title={collapsed ? item.name : ''}
                                    >
                                        <item.icon className={`h-5 w-5 ${collapsed ? '' : 'mr-3'} flex-shrink-0 transition-colors duration-200 ${isActive
                                            ? 'text-white'
                                            : shouldExpand
                                                ? 'text-sky-600 dark:text-sky-400'
                                                : 'text-slate-500 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400'
                                            }`} />
                                        {!collapsed && (
                                            <>
                                                <span className="flex-1 text-left truncate">{item.name}</span>
                                                {item.hasSubmenu && (
                                                    <ChevronDown className={`h-4 w-4 ml-2 flex-shrink-0 transform transition-transform duration-300 ease-in-out ${isActive
                                                        ? 'text-white'
                                                        : shouldExpand
                                                            ? 'text-sky-600 dark:text-sky-400'
                                                            : 'text-slate-400 group-hover:text-slate-600'
                                                        } ${shouldExpand ? 'rotate-180' : 'rotate-0'}`} />
                                                )}
                                            </>
                                        )}
                                    </button>

                                    {item.hasSubmenu && !collapsed && (
                                        <div
                                            className={`sidebar-submenu-wrapper ${shouldExpand ? 'expanded' : ''}`}
                                            style={{
                                                display: 'grid',
                                                gridTemplateRows: shouldExpand ? '1fr' : '0fr',
                                                opacity: shouldExpand ? 1 : 0,
                                                visibility: shouldExpand ? 'visible' : 'hidden',
                                                transition: 'grid-template-rows 320ms cubic-bezier(0.4, 0, 0.2, 1), opacity 260ms cubic-bezier(0.4, 0, 0.2, 1), visibility 320ms'
                                            }}
                                        >
                                            <div className="sidebar-submenu-inner" style={{ minHeight: 0, overflow: 'hidden' }}>
                                                <div
                                                    className="ml-4 mt-2 space-y-1 border-l border-slate-200 dark:border-white pl-3"
                                                >
                                                    {item.submenu && item.submenu.map((subItem, subIndex) => {
                                                        const subKey = `${item.name}__${subItem.name}`
                                                        const isSubActive = isItemActive(subItem) || hasActiveDescendant(subItem)
                                                        const isSubSelfOrChildMatch = isSearchActive && subItem.hasSubmenu && matchesSearch(subItem, searchQuery.toLowerCase())
                                                        const shouldExpandSub = isSearchActive ? isSubSelfOrChildMatch : (openSubMenuKey === subKey)
                                                        return (
                                                            <div key={subIndex}>
                                                                <button
                                                                    onClick={() => {
                                                                        if (subItem.hasSubmenu) {
                                                                            toggleSubSubmenu(subKey)
                                                                        } else {
                                                                            handleNavigation(subItem.path)
                                                                        }
                                                                    }}
                                                                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 group ${isSubActive
                                                                        ? 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-slate-800/90 shadow-xs font-semibold border border-sky-200/70 dark:border-sky-500/30'
                                                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/50'
                                                                        }`}
                                                                    title={subItem.name}
                                                                >
                                                                    <subItem.icon className={`h-4 w-4 mr-2.5 flex-shrink-0 transition-colors duration-200 ${isSubActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                                                                        }`} />

                                                                    <span className="truncate text-left flex-1">{subItem.name}</span>
                                                                    {subItem.hasSubmenu && (
                                                                        <ChevronDown className={`h-4 w-4 ml-2 transform transition-transform duration-300 ease-in-out ${shouldExpandSub ? 'rotate-180 text-sky-600' : 'rotate-0 text-slate-400'
                                                                            }`} />
                                                                    )}
                                                                </button>

                                                                {subItem.hasSubmenu && (
                                                                    <div
                                                                        className={`sidebar-submenu-wrapper ${shouldExpandSub ? 'expanded' : ''}`}
                                                                        style={{
                                                                            display: 'grid',
                                                                            gridTemplateRows: shouldExpandSub ? '1fr' : '0fr',
                                                                            opacity: shouldExpandSub ? 1 : 0,
                                                                            visibility: shouldExpandSub ? 'visible' : 'hidden',
                                                                            transition: 'grid-template-rows 280ms cubic-bezier(0.4, 0, 0.2, 1), opacity 240ms cubic-bezier(0.4, 0, 0.2, 1), visibility 280ms'
                                                                        }}
                                                                    >
                                                                        <div className="sidebar-submenu-inner" style={{ minHeight: 0, overflow: 'hidden' }}>
                                                                            <div
                                                                                className="ml-4 mt-1 space-y-1 border-l border-slate-200 dark:border-white pl-3"
                                                                            >
                                                                                {(Array.isArray(subItem.submenu) ? subItem.submenu : []).map((leaf, leafIndex) => {
                                                                                    const isLeafActive = isItemActive(leaf)
                                                                                    return (
                                                                                        <button
                                                                                            key={leafIndex}
                                                                                            onClick={() => handleNavigation(leaf.path)}
                                                                                            className={`w-full flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${isLeafActive
                                                                                                ? 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-slate-800 font-semibold'
                                                                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300'
                                                                                                }`}
                                                                                            title={leaf.name}
                                                                                        >
                                                                                            <leaf.icon className={`h-3.5 w-3.5 mr-2.5 flex-shrink-0 ${isLeafActive ? 'text-sky-600' : 'text-slate-400'
                                                                                                }`} />
                                                                                            <span className="truncate text-left flex-1">{leaf.name}</span>
                                                                                        </button>
                                                                                    )
                                                                                })}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </nav>

                <div className="p-4 border-t border-slate-200/80 dark:border-white bg-white dark:bg-slate-950 flex-shrink-0">
                    <button
                        onClick={onToggleCollapse}
                        className="w-full flex items-center justify-center px-4 py-2.5 rounded-2xl transition-all duration-200 font-semibold text-sm bg-[#F1F3F6] dark:bg-slate-900 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-white shadow-xs"
                        title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
                    >
                        {collapsed ? (
                            <ChevronRight className="h-5 w-5" />
                        ) : (
                            <>
                                <ChevronLeft className="h-4 w-4 mr-2 text-slate-500" />
                                Thu gọn
                            </>
                        )}
                    </button>
                </div>
            </aside>
        </>
    )
}

