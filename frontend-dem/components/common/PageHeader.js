import React from 'react'
import { useRouter } from 'next/router'
import { Lightbulb } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

// Danh sách các trang/route cần Trợ lý AI hỗ trợ thao tác và nhập liệu
export const AI_ASSISTANT_SUPPORTED_ROUTES = [
    '/evaluation-structure/programs',
    '/academic-years/academic-years',
    '/academic-years',
    '/evaluation-structure/standards',
    '/evaluation-structure/criteria',
    '/evidence/evidence-tree',
    '/evidence/evidence-management'
]

export const PAGE_HEADER_CONFIG = {
    // Kiểu dáng badge tiêu đề bên trái (Ảnh 1)
    badge: {
        bg: 'bg-gradient-to-r from-sky-500 to-sky-600 dark:from-sky-600 dark:to-sky-700',
        textColor: 'text-white',
        radius: 'rounded-2xl',
        shadow: 'shadow-md shadow-sky-500/15',
        padding: 'px-4 py-2 sm:py-2.5',
        fontSize: 'text-sm sm:text-base font-bold',
    },
    // Nút thao tác chính (Thêm mới, ...)
    primaryBtn: {
        bg: 'bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 active:from-sky-700 active:to-sky-800',
        border: 'border border-transparent',
        textColor: 'text-white',
        radius: 'rounded-2xl',
        padding: 'px-3.5 py-2 sm:px-4 sm:py-2.5',
        fontSize: 'text-xs sm:text-sm font-bold',
        shadow: 'shadow-sm shadow-sky-500/20 hover:shadow-md',
    },
    // Nút thao tác phụ (Copy, Xóa, In báo cáo, Export Excel, Hiển thị, ...)
    secondaryBtn: {
        bg: 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750',
        border: 'border border-slate-200/90 dark:border-white/40 hover:border-sky-300 dark:hover:border-sky-500',
        textColor: 'text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400',
        radius: 'rounded-2xl',
        padding: 'px-3.5 py-2 sm:px-4 sm:py-2.5',
        fontSize: 'text-xs sm:text-sm font-semibold',
        shadow: 'shadow-xs hover:shadow-sm',
    },
    // Nút cảnh báo / Xóa nguy hiểm
    dangerBtn: {
        bg: 'bg-white dark:bg-slate-800 hover:bg-rose-50/90 dark:hover:bg-rose-950/40',
        border: 'border border-rose-200 dark:border-rose-900/50 hover:border-rose-300 dark:hover:border-rose-700',
        textColor: 'text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300',
        radius: 'rounded-2xl',
        padding: 'px-3.5 py-2 sm:px-4 sm:py-2.5',
        fontSize: 'text-xs sm:text-sm font-semibold',
        shadow: 'shadow-xs hover:shadow-sm',
    }
}

/**
 * PageHeader - Component tiêu đề trang tinh gọn theo thiết kế mới (Ảnh 1)
 *
 * @param {Object} props
 * @param {string} props.title - Tiêu đề trang (ví dụ: 'Quản lý chu kỳ', 'Quản lý Tiêu chuẩn')
 * @param {React.ComponentType} props.icon - Icon đại diện từ lucide-react
 * @param {React.ReactNode} [props.actions] - Danh sách các nút thao tác bên phải
 * @param {string} [props.className] - Class tùy chỉnh bổ sung
 */
export default function PageHeader({
    title,
    icon: Icon,
    subtitle,
    actions,
    className = '',
    children,
    hideAiAssistant = false,
    showAiAssistant
}) {
    const router = useRouter()
    const { badge } = PAGE_HEADER_CONFIG
    let user = null
    try {
        const auth = useAuth()
        user = auth?.user
    } catch (e) { }

    const userRoles = Array.isArray(user?.roles)
        ? user.roles
        : (user?.role ? [user.role] : [])
    const canCreate = userRoles.includes('admin') || userRoles.includes('manager')

    // Chỉ hiển thị nút Trợ lý AI ở những trang có tính năng thao tác & nhập liệu mẫu
    const currentPath = router?.pathname || ''
    const currentAsPath = (typeof router?.asPath === 'string' ? router.asPath.split('?')[0] : '')
    const isSupportedRoute = AI_ASSISTANT_SUPPORTED_ROUTES.some(route =>
        currentPath.startsWith(route) || currentAsPath.startsWith(route)
    )

    const shouldShowAiButton = !hideAiAssistant && (typeof showAiAssistant === 'boolean' ? showAiAssistant : isSupportedRoute)

    return (
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 ${className}`}>
            {/* Bên trái: Nút pill chứa icon và tiêu đề trang theo màu xanh da trời */}
            <div className="flex flex-wrap items-center gap-2.5">
                <div className={`inline-flex items-center gap-2.5 ${badge.padding} ${badge.radius} ${badge.bg} ${badge.textColor} ${badge.fontSize} ${badge.shadow} self-start sm:self-auto select-none transition-all`}>
                    {Icon && <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2.2} />}
                    <span className="truncate">{title}</span>
                </div>
                {subtitle && (
                    <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                        {subtitle}
                    </span>
                )}
                {children}
            </div>

            {/* Bên phải: Danh sách các nút thao tác & Nút Trợ lý AI bóng đèn */}
            {(actions || shouldShowAiButton) && (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                    {shouldShowAiButton && (
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined' && window.openDemAiAssistant) {
                                    window.openDemAiAssistant({ pageTitle: title, route: window.location.pathname })
                                }
                            }}
                            className="relative inline-flex items-center justify-center p-2.5 rounded-2xl border border-sky-300 dark:border-white/40 bg-white dark:bg-slate-800 hover:bg-sky-50/70 dark:hover:bg-slate-750 hover:border-sky-400 text-sky-600 dark:text-sky-400 shadow-xs hover:shadow-sm transition-all group order-last"
                            title={canCreate ? "Trợ lý AI hỗ trợ thao tác & tạo dữ liệu" : "Trợ lý hướng dẫn sử dụng & tra cứu"}
                        >
                            <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500 dark:text-sky-400 group-hover:scale-110 transition-transform flex-shrink-0" strokeWidth={2.2} />
                            <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                            </span>
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}

/**
 * PageHeaderButton - Nút thao tác chuẩn dùng trong PageHeader
 * Kiểu dáng: Viền đậm, trong trắng, chữ và icon màu xanh nước biển da trời
 *
 * @param {Object} props
 * @param {React.ComponentType} [props.icon] - Icon từ lucide-react
 * @param {string} [props.label] - Tên nút
 * @param {Function} props.onClick - Sự kiện click
 * @param {'primary' | 'secondary' | 'danger' | 'icon'} [props.variant='secondary'] - Kiểu dáng
 * @param {boolean} [props.disabled=false] - Trạng thái disable
 * @param {string} [props.title] - Tooltip
 * @param {string} [props.className] - Class bổ sung
 */
export function PageHeaderButton({
    icon: Icon,
    label,
    onClick,
    variant = 'secondary',
    disabled = false,
    title,
    className = '',
    children
}) {
    const buttonTitle = title || label
    const { primaryBtn, secondaryBtn, dangerBtn } = PAGE_HEADER_CONFIG

    if (variant === 'danger') {
        return (
            <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                title={buttonTitle}
                className={`inline-flex items-center justify-center gap-1.5 ${dangerBtn.padding} ${dangerBtn.radius} ${dangerBtn.bg} ${dangerBtn.border} ${dangerBtn.textColor} ${dangerBtn.fontSize} ${dangerBtn.shadow} transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group ${className}`}
            >
                {Icon && <Icon size={16} strokeWidth={2.2} className="flex-shrink-0 text-rose-500 group-hover:text-rose-600 transition-colors" />}
                {label && <span className="truncate">{label}</span>}
                {children}
            </button>
        )
    }

    if (variant === 'icon') {
        return (
            <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                title={buttonTitle}
                className={`h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center ${secondaryBtn.radius} ${secondaryBtn.bg} ${secondaryBtn.border} ${secondaryBtn.textColor} ${secondaryBtn.shadow} transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group ${className}`}
            >
                {Icon && <Icon size={16} strokeWidth={2.2} className="flex-shrink-0 text-sky-600 dark:text-sky-400 group-hover:text-sky-700 transition-colors" />}
                {children}
            </button>
        )
    }

    const isPrimary = variant === 'primary'
    const btnStyle = isPrimary ? primaryBtn : secondaryBtn
    const iconColor = isPrimary
        ? 'text-white'
        : 'text-sky-600 dark:text-sky-400 group-hover:text-sky-700 dark:group-hover:text-sky-300'
    const orderClass = isPrimary ? 'order-first' : ''

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            title={buttonTitle}
            className={`inline-flex items-center justify-center gap-1.5 ${btnStyle.padding} ${btnStyle.radius} ${btnStyle.bg} ${btnStyle.border} ${btnStyle.textColor} ${btnStyle.fontSize} ${btnStyle.shadow} ${orderClass} transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group ${className}`}
        >
            {Icon && <Icon size={16} strokeWidth={2.2} className={`flex-shrink-0 ${iconColor} transition-colors`} />}
            {label && <span className="truncate">{label}</span>}
            {children}
        </button>
    )
}
