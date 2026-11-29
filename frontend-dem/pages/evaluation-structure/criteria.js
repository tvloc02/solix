import { useEffect } from 'react'
import { useRouter } from 'next/router'
import dynamic from 'next/dynamic'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { FileText } from 'lucide-react'

// ✅ Lazy load CriteriaList - ssr: false để tránh compile ở server
const CriteriaList = dynamic(() => import('../../components/structure/CriteriaList'), {
    loading: () => <Loading fullScreen message="Đang tải tiêu chí" />,
    ssr: false
})

export default function CriteriaPage() {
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
        { name: 'Quản lý tiêu chí', icon: FileText }
    ]

    if (isLoading) {
        return <Loading fullScreen message="Đang tải tiêu chí" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <CriteriaList />
        </Layout>
    )
}