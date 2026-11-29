import { useEffect } from 'react'
import { useRouter } from 'next/router'
import dynamic from 'next/dynamic'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { BarChart3 } from 'lucide-react'

// ✅ Lazy load StandardList - ssr: false để tránh compile ở server
const StandardList = dynamic(() => import('../../components/structure/StandardList'), {
    loading: () => <Loading fullScreen message="Đang tải tiêu chuẩn" />,
    ssr: false
})

export default function StandardsPage() {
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
        { name: 'Quản lý tiêu chuẩn', icon: BarChart3 }
    ]

    if (isLoading) {
        return <Loading fullScreen message="Đang tải tiêu chuẩn" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <StandardList />
        </Layout>
    )
}