import { useState, useEffect } from 'react'
import Header from './Header'
import Sidebar from './Sidebar'
import Footer from './Footer'
import Breadcrumb from './Breadcrumb'
import AIChatWidget from "./AIChatWidget";
import AiPageAssistant from "../ai/AiPageAssistant";
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'

export default function Layout({ children, title, breadcrumbItems, breadcrumbs }) {
    const { user } = useAuth();
    const { state: appState, actions: appActions } = useApp()

    const activeBreadcrumbItems = breadcrumbItems || breadcrumbs

    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [isDesktop, setIsDesktop] = useState(true)

    useEffect(() => {
        const handleResize = () => {
            setIsDesktop(window.innerWidth >= 1024)
        }

        handleResize()
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    const sidebarCollapsed = Boolean(appState?.sidebarCollapsed)
    const sidebarWidth = isDesktop ? (sidebarCollapsed ? 80 : 320) : 0

    return (
        <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-slate-900 dark:text-slate-100">
            <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} sidebarOpen={sidebarOpen} />

            <div className="flex flex-1" style={{ marginTop: '80px' }}>
                <Sidebar
                    open={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    collapsed={sidebarCollapsed}
                    onToggleCollapse={() => appActions?.setSidebarCollapsed?.(!sidebarCollapsed)}
                    userRole={user?.role}
                    userRoles={user?.roles || []}
                />

                <div
                    className="flex flex-col transition-all duration-300"
                    style={{
                        marginLeft: `${sidebarWidth}px`,
                        width: `calc(100% - ${sidebarWidth}px)`,
                        minHeight: 'calc(100vh - 80px)'
                    }}
                >
                    <main className="flex flex-col flex-grow p-6 w-full min-h-0">
                        <div className="w-full flex flex-col flex-1 min-h-0">
                            {activeBreadcrumbItems && <Breadcrumb items={activeBreadcrumbItems} />}

                            {title && (
                                <div className="mb-8">
                                    <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{title}</h1>
                                </div>
                            )}

                            {children}
                            <AIChatWidget />
                            <AiPageAssistant />

                        </div>
                    </main>

                    <Footer collapsed={sidebarCollapsed} isDesktop={isDesktop} />
                </div>
            </div>
        </div>
    )
}