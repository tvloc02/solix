import { useEffect, Suspense } from 'react'
import { useRouter } from 'next/router'
import dynamic from 'next/dynamic'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { BookOpen } from 'lucide-react'

// ✅ Lazy load ProgramList - ssr: false để tránh compile ở server
const ProgramList = dynamic(() => import('../../components/structure/ProgramList'), {
    loading: () => <Loading fullScreen message="Đang tải chuyên đề" />,
    ssr: false
})

export default function ProgramsPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (isLoading) return
        if (!user) return

        const roles = Array.isArray(user?.roles) && user.roles.length
            ? user.roles
            : (user?.role ? [user.role] : [])

        if (roles.includes('evaluator')) {
            router.replace('/reports/reports')
        }
    }, [isLoading, user, router])

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    const breadcrumbItems = [
        { name: 'Quản lý Chuyên đề', icon: BookOpen }
    ]

    if (isLoading) {
        return <Loading fullScreen message="Đang tải chuyên đề" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <ProgramList />
        </Layout>
    )
}