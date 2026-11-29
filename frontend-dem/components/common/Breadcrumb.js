import { ChevronRight, Home } from 'lucide-react'
import { useRouter } from 'next/router'

export default function Breadcrumb({ items = [] }) {
    const router = useRouter()

    const defaultItems = [
        { name: 'Trang chủ', href: '/dashboard', icon: Home }
    ]

    const breadcrumbItems = [...defaultItems, ...items]

    return (
        <nav className="flex mb-6 overflow-x-auto" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-2 whitespace-nowrap">
                {breadcrumbItems.map((item, index) => (
                    <li key={index} className="flex items-center">
                        {index > 0 && (
                            <ChevronRight className="flex-shrink-0 h-4 w-4 mx-2 text-slate-400 dark:text-slate-500" />
                        )}
                        {index === breadcrumbItems.length - 1 ? (
                            <span className="flex items-center text-sm font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                                {item.icon && <item.icon className="flex-shrink-0 h-4 w-4 mr-1.5 text-sky-600 dark:text-sky-400" />}
                                {item.name}
                            </span>
                        ) : (
                            <button
                                onClick={() => {
                                    if (item.href) {
                                        router.push(item.href)
                                    } else {
                                        router.back()
                                    }
                                }}
                                className="flex items-center text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors rounded-lg px-2 py-1 hover:bg-sky-50 dark:hover:bg-sky-950/30 group"
                            >
                                {item.icon && <item.icon className="flex-shrink-0 h-4 w-4 mr-1.5 text-slate-500 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors" />}
                                {item.name}
                            </button>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    )
}